import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, GitBranch, Clock, CheckCircle2, Loader2, History } from "lucide-react";

/**
 * Central de Decisões (Upgrade 02 — E2-1).
 * Registra decisões com alternativas, premissas, justificativa, transições
 * de estado validadas e linha do tempo de eventos verificáveis.
 */

const STATUSES = [
  { key: "rascunho", label: "Rascunho" },
  { key: "em_analise", label: "Em análise" },
  { key: "decidida", label: "Decidida" },
  { key: "em_execucao", label: "Em execução" },
  { key: "concluida", label: "Concluída" },
  { key: "cancelada", label: "Cancelada" },
  { key: "arquivada", label: "Arquivada" },
] as const;

type DecisionStatus = (typeof STATUSES)[number]["key"];

// Transições válidas (servidor valida via CHECK de status; aqui a UX guia o fluxo)
const TRANSITIONS: Record<DecisionStatus, DecisionStatus[]> = {
  rascunho: ["em_analise", "cancelada"],
  em_analise: ["decidida", "rascunho", "cancelada"],
  decidida: ["em_execucao", "arquivada", "cancelada"],
  em_execucao: ["concluida", "cancelada"],
  concluida: ["arquivada"],
  cancelada: ["arquivada", "rascunho"],
  arquivada: [],
};

const statusLabel = (s: string) => STATUSES.find((x) => x.key === s)?.label ?? s;

interface Decision {
  id: string;
  title: string;
  decision_type: string;
  objective: string | null;
  horizon: string | null;
  status: DecisionStatus;
  alternatives: { name: string; notes?: string }[];
  chosen_alternative: string | null;
  justification: string | null;
  version: number;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
  linked_demand_id: string | null;
  linked_transaction_id: string | null;
}

interface DecisionEvent {
  id: string;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export default function Decisoes() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Decision | null>(null);
  const [form, setForm] = useState({ title: "", decision_type: "geral", objective: "", horizon: "", alternatives: "" });

  const { data: decisions, isLoading } = useQuery({
    queryKey: ["decisions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("decisions")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Decision[];
    },
  });

  const { data: events } = useQuery({
    queryKey: ["decision_events", selected?.id],
    enabled: !!selected,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("decision_events")
        .select("*")
        .eq("decision_id", selected!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as DecisionEvent[];
    },
  });

  const logEvent = async (decisionId: string, eventType: string, payload: Record<string, unknown> = {}) => {
    await supabase.from("decision_events").insert({
      decision_id: decisionId,
      user_id: user!.id,
      event_type: eventType,
      payload,
    } as any);
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const alternatives = form.alternatives
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name }));
      const { data, error } = await supabase
        .from("decisions")
        .insert({
          user_id: user!.id,
          title: form.title.trim(),
          decision_type: form.decision_type,
          objective: form.objective || null,
          horizon: form.horizon || null,
          alternatives,
        } as any)
        .select()
        .single();
      if (error) throw error;
      await logEvent((data as any).id, "decision.recorded", { title: form.title.trim() });
    },
    onSuccess: () => {
      toast.success("Decisão registrada");
      setCreateOpen(false);
      setForm({ title: "", decision_type: "geral", objective: "", horizon: "", alternatives: "" });
      qc.invalidateQueries({ queryKey: ["decisions"] });
    },
    onError: (e: any) => toast.error(e.message || "Falha ao registrar decisão"),
  });

  const transitionMutation = useMutation({
    mutationFn: async ({ decision, to }: { decision: Decision; to: DecisionStatus }) => {
      const patch: Record<string, unknown> = { status: to, updated_at: new Date().toISOString() };
      if (to === "decidida") patch.decided_at = new Date().toISOString();
      const { error } = await supabase.from("decisions").update(patch as any).eq("id", decision.id);
      if (error) throw error;
      await logEvent(decision.id, to === "decidida" ? "decision.recorded" : "decision.revised", {
        from: decision.status,
        to,
      });
    },
    onSuccess: () => {
      toast.success("Estado atualizado");
      qc.invalidateQueries({ queryKey: ["decisions"] });
      qc.invalidateQueries({ queryKey: ["decision_events"] });
      setSelected(null);
    },
    onError: (e: any) => toast.error(e.message || "Falha ao atualizar"),
  });

  const decideMutation = useMutation({
    mutationFn: async ({ decision, chosen, justification }: { decision: Decision; chosen: string; justification: string }) => {
      const { error } = await supabase
        .from("decisions")
        .update({
          status: "decidida",
          chosen_alternative: chosen,
          justification: justification || null,
          decided_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", decision.id);
      if (error) throw error;
      await logEvent(decision.id, "decision.recorded", { chosen, justification });
    },
    onSuccess: () => {
      toast.success("Decisão tomada e registrada");
      qc.invalidateQueries({ queryKey: ["decisions"] });
      qc.invalidateQueries({ queryKey: ["decision_events"] });
      setSelected(null);
    },
    onError: (e: any) => toast.error(e.message || "Falha ao decidir"),
  });

  const [decideForm, setDecideForm] = useState({ chosen: "", justification: "" });
  const [realizedAmount, setRealizedAmount] = useState("");

  // E2-1: vínculo decisão → tarefa. Idempotente: só cria se ainda não houver
  // linked_demand_id; clique repetido não duplica.
  const linkTaskMutation = useMutation({
    mutationFn: async (decision: Decision) => {
      if (decision.linked_demand_id) return;
      const { data: task, error } = await supabase
        .from("demands")
        .insert({
          user_id: user!.id,
          category: "trabalho",
          title: `Execução — ${decision.title}`,
          description: `Tarefa gerada pela Central de Decisões.\nDecisão: ${decision.id}\nAlternativa escolhida: ${decision.chosen_alternative ?? "—"}`,
          process_number: null,
          status: "planejamento",
          priority: "media",
          priority_order: 0,
          scheduled_start: null,
          scheduled_end: null,
        } as any)
        .select()
        .single();
      if (error) throw error;
      await supabase.from("decisions").update({ linked_demand_id: (task as any).id } as any).eq("id", decision.id);
      await logEvent(decision.id, "task.linked", { demand_id: (task as any).id });
    },
    onSuccess: () => {
      toast.success("Tarefa vinculada criada no Organizador");
      qc.invalidateQueries({ queryKey: ["decisions"] });
      qc.invalidateQueries({ queryKey: ["decision_events"] });
      setSelected(null);
    },
    onError: (e: any) => toast.error(e.message || "Falha ao criar tarefa"),
  });

  // E2-1: vínculo decisão → realizado. Só com confirmação do usuário (a IA
  // nunca grava transações); idempotente via linked_transaction_id.
  const linkTransactionMutation = useMutation({
    mutationFn: async ({ decision, amount }: { decision: Decision; amount: number }) => {
      if (decision.linked_transaction_id) return;
      const { data: tx, error } = await supabase
        .from("transactions")
        .insert({
          user_id: user!.id,
          description: `Realizado — ${decision.title} [decisão ${decision.id.slice(0, 8)}]`,
          amount,
          type: "expense",
          date: new Date().toISOString().slice(0, 10),
        } as any)
        .select()
        .single();
      if (error) throw error;
      await supabase.from("decisions").update({ linked_transaction_id: (tx as any).id } as any).eq("id", decision.id);
      await logEvent(decision.id, "realized.linked", { transaction_id: (tx as any).id, amount });
    },
    onSuccess: () => {
      toast.success("Lançamento realizado vinculado na Ordem Financeira");
      setRealizedAmount("");
      qc.invalidateQueries({ queryKey: ["decisions"] });
      qc.invalidateQueries({ queryKey: ["decision_events"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      setSelected(null);
    },
    onError: (e: any) => toast.error(e.message || "Falha ao registrar realizado"),
  });

  return (
    <ModulePageLayout
      title="Central de Decisões"
      subtitle="Registre alternativas, premissas e justificativas — e acompanhe o ciclo de vida de cada decisão."
      icon={GitBranch}
      colorClass="text-primary"
    >
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-muted-foreground">
          {decisions?.length ?? 0} decisão(ões) registrada(s)
        </p>
        <Button onClick={() => setCreateOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-1" /> Nova decisão
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !decisions?.length ? (
        <div className="text-center py-16 text-muted-foreground space-y-2">
          <GitBranch className="h-10 w-10 mx-auto opacity-40" />
          <p className="text-sm">Nenhuma decisão registrada ainda.</p>
          <p className="text-xs">Comece registrando uma decisão com suas alternativas e premissas.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {decisions.map((d) => (
            <button
              key={d.id}
              onClick={() => { setSelected(d); setDecideForm({ chosen: d.chosen_alternative ?? "", justification: d.justification ?? "" }); }}
              className="w-full text-left border border-border rounded-lg p-4 hover:border-primary/50 transition-colors bg-card"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{d.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {d.decision_type} · v{d.version} · {new Date(d.updated_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <Badge variant={d.status === "decidida" || d.status === "concluida" ? "default" : "secondary"}>
                  {statusLabel(d.status)}
                </Badge>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Criar decisão */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova decisão</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Título (ex.: Trocar de carro em 2027?)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <Select value={form.decision_type} onValueChange={(v) => setForm({ ...form, decision_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="geral">Geral</SelectItem>
                <SelectItem value="aquisicao">Aquisição</SelectItem>
                <SelectItem value="investimento">Investimento</SelectItem>
                <SelectItem value="viagem">Viagem</SelectItem>
                <SelectItem value="saude">Saúde</SelectItem>
                <SelectItem value="institucional">Institucional</SelectItem>
              </SelectContent>
            </Select>
            <Textarea
              placeholder="Objetivo (opcional)"
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              rows={2}
            />
            <Input
              placeholder="Horizonte (ex.: 12 meses)"
              value={form.horizon}
              onChange={(e) => setForm({ ...form, horizon: e.target.value })}
            />
            <Textarea
              placeholder="Alternativas consideradas — uma por linha"
              value={form.alternatives}
              onChange={(e) => setForm({ ...form, alternatives: e.target.value })}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
            <Button
              disabled={!form.title.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detalhe / transições / linha do tempo */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-5">
                <div className="flex items-center gap-2">
                  <Badge>{statusLabel(selected.status)}</Badge>
                  <span className="text-xs text-muted-foreground">versão {selected.version}</span>
                </div>

                {selected.objective && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Objetivo</p>
                    <p className="text-sm mt-1">{selected.objective}</p>
                  </div>
                )}

                {selected.alternatives?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Alternativas</p>
                    <ul className="mt-1 space-y-1">
                      {selected.alternatives.map((a, i) => (
                        <li key={i} className="text-sm flex items-center gap-2">
                          {selected.chosen_alternative === a.name ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border border-border shrink-0" />
                          )}
                          {a.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.justification && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Justificativa</p>
                    <p className="text-sm mt-1">{selected.justification}</p>
                  </div>
                )}

                {/* Registrar a escolha */}
                {selected.status === "em_analise" && selected.alternatives?.length > 0 && (
                  <div className="border border-border rounded-lg p-3 space-y-2">
                    <p className="text-xs font-semibold">Registrar escolha</p>
                    <Select value={decideForm.chosen} onValueChange={(v) => setDecideForm({ ...decideForm, chosen: v })}>
                      <SelectTrigger><SelectValue placeholder="Alternativa escolhida" /></SelectTrigger>
                      <SelectContent>
                        {selected.alternatives.map((a, i) => (
                          <SelectItem key={i} value={a.name}>{a.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Textarea
                      placeholder="Justificativa da escolha"
                      rows={2}
                      value={decideForm.justification}
                      onChange={(e) => setDecideForm({ ...decideForm, justification: e.target.value })}
                    />
                    <Button
                      size="sm"
                      disabled={!decideForm.chosen || decideMutation.isPending}
                      onClick={() => decideMutation.mutate({ decision: selected, chosen: decideForm.chosen, justification: decideForm.justification })}
                    >
                      Confirmar decisão
                    </Button>
                  </div>
                )}

                {/* Transições de estado */}
                {TRANSITIONS[selected.status].length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Mover para</p>
                    <div className="flex flex-wrap gap-2">
                      {TRANSITIONS[selected.status].map((to) => (
                        <Button
                          key={to}
                          size="sm"
                          variant="outline"
                          disabled={transitionMutation.isPending}
                          onClick={() => transitionMutation.mutate({ decision: selected, to })}
                        >
                          {statusLabel(to)}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Execução vinculada (E2-1) */}
                {(selected.status === "decidida" || selected.status === "em_execucao" || selected.status === "concluida") && (
                  <div className="border border-border rounded-lg p-3 space-y-3">
                    <p className="text-xs font-semibold">Execução vinculada</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Tarefa no Organizador</span>
                      {selected.linked_demand_id ? (
                        <Badge variant="secondary">Vinculada</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={linkTaskMutation.isPending}
                          onClick={() => linkTaskMutation.mutate(selected)}
                        >
                          Criar tarefa
                        </Button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Lançamento realizado</span>
                      {selected.linked_transaction_id ? (
                        <Badge variant="secondary">Registrado</Badge>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="R$"
                            className="h-8 w-24"
                            value={realizedAmount}
                            onChange={(e) => setRealizedAmount(e.target.value)}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!Number(realizedAmount) || linkTransactionMutation.isPending}
                            onClick={() => linkTransactionMutation.mutate({ decision: selected, amount: Number(realizedAmount) })}
                          >
                            Registrar
                          </Button>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Concluir a tarefa não registra pagamento automaticamente — o realizado exige sua confirmação aqui.
                    </p>
                  </div>
                )}

                {/* Linha do tempo */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1">
                    <History className="h-3.5 w-3.5" /> Linha do tempo
                  </p>
                  {!events?.length ? (
                    <p className="text-xs text-muted-foreground">Sem eventos registrados.</p>
                  ) : (
                    <ul className="space-y-2">
                      {events.map((ev) => (
                        <li key={ev.id} className="text-xs flex gap-2 items-start">
                          <Clock className="h-3 w-3 mt-0.5 text-muted-foreground shrink-0" />
                          <div>
                            <span className="font-medium">{ev.event_type}</span>
                            {typeof ev.payload?.from === "string" && (
                              <span className="text-muted-foreground"> — {statusLabel(ev.payload.from)} → {statusLabel(String(ev.payload.to))}</span>
                            )}
                            <p className="text-muted-foreground">{new Date(ev.created_at).toLocaleString("pt-BR")}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </ModulePageLayout>
  );
}
