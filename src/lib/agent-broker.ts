import { supabase } from "@/integrations/supabase/client";

/**
 * Cliente do broker de agentes (Upgrade 02, E2-3).
 * Enfileira jobs para os cinco agentes com chave de idempotência: cliques
 * repetidos ou retries não criam trabalho duplicado. O processamento é feito
 * pela Edge Function `agent-broker`, que drena a fila do usuário.
 */

export type AgentKey = "financeiro" | "viagens" | "saude" | "consumidor" | "institucional";

export interface AgentJob {
  id: string;
  agent: AgentKey;
  kind: string;
  status: "pending" | "processing" | "done" | "failed";
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error: string | null;
  attempts: number;
  created_at: string;
  updated_at: string;
}

/** Enfileira um job. Idempotente: mesma chave = mesmo job (sem duplicar). */
export async function enqueueAgentJob(params: {
  agent: AgentKey;
  kind: string;
  payload?: Record<string, unknown>;
  idempotencyKey: string;
}): Promise<AgentJob> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Não autenticado");

  const { data, error } = await supabase
    .from("agent_jobs")
    .upsert(
      {
        user_id: userData.user.id,
        agent: params.agent,
        kind: params.kind,
        payload: params.payload ?? {},
        idempotency_key: params.idempotencyKey,
      } as any,
      { onConflict: "user_id,idempotency_key" },
    )
    .select()
    .single();
  if (error) throw error;

  // Dispara a drenagem da fila (fire-and-forget; falhas são refletidas no status do job)
  void supabase.functions.invoke("agent-broker", { body: {} }).catch(() => {});

  return data as unknown as AgentJob;
}

/** Consulta o estado atual de um job. */
export async function getAgentJob(id: string): Promise<AgentJob | null> {
  const { data, error } = await supabase
    .from("agent_jobs")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as AgentJob | null;
}

/** Lista jobs recentes do usuário (mais novos primeiro). */
export async function listAgentJobs(limit = 20): Promise<AgentJob[]> {
  const { data, error } = await supabase
    .from("agent_jobs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []) as unknown as AgentJob[];
}
