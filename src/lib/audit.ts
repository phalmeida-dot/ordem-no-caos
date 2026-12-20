import { supabase } from "@/integrations/supabase/client";

/**
 * Trilha de auditoria global encadeada por hash (append-only).
 * O ator e o hash são SEMPRE definidos no servidor — nunca no cliente.
 * Falhas são silenciosas para não quebrar o fluxo do usuário.
 */
export async function logAudit(params: {
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { error } = await (supabase.rpc as any)("log_audit_event", {
      _action: params.action,
      _entity: params.entity,
      _entity_id: params.entityId ?? null,
      _before: (params.before ?? null) as any,
      _after: (params.after ?? null) as any,
      _metadata: (params.metadata ?? {}) as any,
    });
    if (error) console.warn("audit log failed", error.message);
  } catch (e) {
    console.warn("audit log failed", e);
  }
}

export interface AuditChainStatus {
  total: number;
  valid: boolean;
  broken_ids: number[];
  checked_at: string;
}

export async function verifyAuditChain(): Promise<AuditChainStatus | null> {
  const { data, error } = await (supabase.rpc as any)("verify_audit_chain");
  if (error) {
    console.error("verify_audit_chain", error.message);
    return null;
  }
  return data as AuditChainStatus;
}

export interface AuditEntry {
  id: number;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  prev_hash: string;
  hash: string;
  created_at: string;
}

export async function fetchAuditLog(limit = 100): Promise<AuditEntry[]> {
  const { data, error } = await (supabase.from as any)("audit_log")
    .select("*")
    .order("id", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("fetchAuditLog", error.message);
    return [];
  }
  return (data ?? []) as AuditEntry[];
}
