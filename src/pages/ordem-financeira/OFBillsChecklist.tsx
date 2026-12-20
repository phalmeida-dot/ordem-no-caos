import { useMemo, useState } from "react";
import { format, isBefore, parseISO, startOfDay, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CheckSquare, Plus, Trash2, Pencil, CheckCircle2, Circle, AlertCircle,
  ArrowDownCircle, ArrowUpCircle, CalendarClock, RefreshCw,
} from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  useBillsChecklist, useCreateBill, useUpdateBill, useDeleteBill,
  useMarkBillPaid, useUnmarkBillPaid, type BillItem,
} from "@/hooks/useBillsChecklist";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import BillPaymentDialog, { type BillPaymentPayload } from "@/components/transactions/BillPaymentDialog";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const empty = {
  title: "",
  description: "",
  amount: "",
  type: "expense" as "income" | "expense",
  due_date: format(new Date(), "yyyy-MM-dd"),
  category: "",
  bank_account_id: "",
  recurring: false,
  notes: "",
  generate_tx: true,
};

const CATEGORIES_EXPENSE = ["Cartão", "Moradia", "Energia", "Água", "Internet", "Educação", "Saúde", "Transporte", "Streaming", "Outros"];
const CATEGORIES_INCOME = ["Salário", "Aluguel", "Investimentos", "Freelance", "Outros"];

type StatusKind = "pending" | "paid" | "overdue";

interface OFBillsChecklistProps {
  /** Modo compacto: tipografia menor + cards de resumo 2col, ideal para sidebar */
  compact?: boolean;
}

export default function OFBillsChecklist({ compact = false }: OFBillsChecklistProps = {}) {
  const { data: bills, isLoading } = useBillsChecklist();
  const { data: accounts } = useBankAccounts();
  const createBill = useCreateBill();
  const updateBill = useUpdateBill();
  const deleteBill = useDeleteBill();
  const markPaid = useMarkBillPaid();
  const unmark = useUnmarkBillPaid();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BillItem | null>(null);
  const [form, setForm] = useState(empty);
  /**
   * Filtros de STATUS são opcionais e aditivos (multi-select). Quando vazios
   * mostramos tudo; quando o usuário seleciona "Pendentes", "Atrasados" ou
   * "Pagos" funcionam como facetas. Substitui o antigo filtro radio único.
   */
  const [statusFilters, setStatusFilters] = useState<Set<StatusKind>>(new Set());
  /**
   * View segmenta a lista em "Ativos" (pendentes + atrasados) e "Histórico"
   * (pagos). Evita poluição visual ao renovar despesas recorrentes — a
   * versão paga sai da lista principal automaticamente.
   */
  const [view, setView] = useState<"active" | "history">("active");
  const [paymentTarget, setPaymentTarget] = useState<BillItem | null>(null);
  /**
   * Estado do diálogo de renovação em massa quando existem pendências
   * não pagas. Mostramos a lista de pendências e oferecemos 3 caminhos:
   *  - skip: renova só os grupos cuja pendência atual já está paga
   *  - keep: renova todos, mantendo as pendências atuais não pagas intactas
   *  - replace: renova todos e exclui as pendências atuais não pagas
   */
  const [renewDialog, setRenewDialog] = useState<{
    open: boolean;
    groups: BillItem[][];
    unpaidGroups: BillItem[][];
    unpaidBills: BillItem[];
  }>({ open: false, groups: [], unpaidGroups: [], unpaidBills: [] });

  const today = startOfDay(new Date());

  const enriched = useMemo(() => {
    if (!bills) return [];
    return bills.map((b) => {
      const overdue =
        b.status === "pending" &&
        b.due_date &&
        isBefore(parseISO(b.due_date), today);
      return { ...b, _overdue: overdue };
    });
  }, [bills, today]);

  const filtered = useMemo(() => {
    // 1) segrega ativos vs histórico
    const base = enriched.filter((b) =>
      view === "history" ? b.status === "paid" : b.status !== "paid"
    );
    if (statusFilters.size === 0) return base;
    return base.filter((b) => {
      if (statusFilters.has("overdue") && b._overdue) return true;
      if (statusFilters.has("pending") && b.status === "pending" && !b._overdue) return true;
      if (statusFilters.has("paid") && b.status === "paid") return true;
      return false;
    });
  }, [enriched, statusFilters, view]);

  const activeCount = useMemo(
    () => enriched.filter((b) => b.status !== "paid").length,
    [enriched]
  );
  const historyCount = useMemo(
    () => enriched.filter((b) => b.status === "paid").length,
    [enriched]
  );

  const toggleStatusFilter = (s: StatusKind) => {
    setStatusFilters((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  };

  const totals = useMemo(() => {
    const pending = enriched.filter((b) => b.status === "pending");
    const overdue = pending.filter((b) => b._overdue);
    const sum = (arr: typeof pending) => arr.reduce((s, b) => s + Number(b.amount || 0), 0);
    const expenses = pending.filter((b) => b.type === "expense");
    const incomes = pending.filter((b) => b.type === "income");
    const expenseRecurring = sum(expenses.filter((b) => b.recurring));
    const expenseOneTime = sum(expenses.filter((b) => !b.recurring));
    const incomeRecurring = sum(incomes.filter((b) => b.recurring));
    const incomeOneTime = sum(incomes.filter((b) => !b.recurring));
    return {
      pendingCount: pending.length,
      overdueCount: overdue.length,
      expenseRecurring,
      expenseOneTime,
      incomeRecurring,
      incomeOneTime,
      expenseTotal: expenseRecurring + expenseOneTime,
      incomeTotal: incomeRecurring + incomeOneTime,
    };
  }, [enriched]);

  const startNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const startEdit = (b: BillItem) => {
    setEditing(b);
    setForm({
      title: b.title,
      description: b.description || "",
      amount: String(b.amount),
      type: b.type,
      due_date: b.due_date || format(new Date(), "yyyy-MM-dd"),
      category: b.category || "",
      bank_account_id: b.bank_account_id || "",
      recurring: b.recurring,
      notes: b.notes || "",
      generate_tx: true,
    });
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        title: form.title,
        description: form.description || null,
        amount: parseFloat(form.amount || "0"),
        type: form.type,
        due_date: form.due_date || null,
        category: form.category || null,
        bank_account_id: form.bank_account_id || null,
        recurring: form.recurring,
        notes: form.notes || null,
      };
      if (editing) {
        await updateBill.mutateAsync({ id: editing.id, ...payload });
        toast.success("Item atualizado");
      } else {
        await createBill.mutateAsync(payload);
        toast.success("Adicionado ao checklist");
      }
      setOpen(false);
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  /**
   * Ao marcar/desmarcar:
   *  - Se o item ainda está pendente, abrimos o BillPaymentDialog para o usuário
   *    confirmar conta, categoria, data e (opcional) atualizar o vencimento.
   *  - Se está pago, perguntamos se a transação gerada também deve ser removida.
   */
  const togglePaid = async (b: BillItem & { _overdue?: boolean }) => {
    try {
      if (b.status === "paid") {
        const removeTx = confirm(
          "Desmarcar como pago. Deseja TAMBÉM excluir a transação gerada (se houver)?",
        );
        await unmark.mutateAsync({ bill: b, deleteTransaction: removeTx });
        toast.success("Marcado como pendente");
      } else {
        setPaymentTarget(b);
      }
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const handleConfirmPayment = async (payload: BillPaymentPayload) => {
    if (!paymentTarget) return;
    try {
      await markPaid.mutateAsync({
        bill: paymentTarget,
        generateTransaction: payload.generateTransaction,
        paymentDate: payload.paymentDate,
        bankAccountId: payload.bankAccountId,
        categoryId: payload.categoryId,
        newDueDate: payload.newDueDate,
      });
      toast.success(paymentTarget.type === "income" ? "Recebimento confirmado" : "Pagamento confirmado");
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir este item do checklist?")) return;
    try {
      await deleteBill.mutateAsync(id);
      toast.success("Excluído");
    } catch {
      toast.error("Erro ao excluir");
    }
  };

  /**
   * Agrupa recorrentes por título+tipo. A renovação sempre toma como base
   * a OCORRÊNCIA MAIS RECENTE de cada grupo (paga ou pendente), evitando
   * duplicações ao basear-se em registros antigos.
   */
  const groupKey = (b: { title: string; type: string }) => `${b.title}__${b.type}`;

  const recurringGroups = useMemo(() => {
    const map = new Map<string, BillItem[]>();
    (bills || [])
      .filter((b) => b.recurring)
      .forEach((b) => {
        const k = groupKey(b);
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(b);
      });
    return map;
  }, [bills]);

  const latestOfGroup = (items: BillItem[]) =>
    items.reduce((latest, cur) => {
      const a = latest.due_date ? parseISO(latest.due_date).getTime() : 0;
      const c = cur.due_date ? parseISO(cur.due_date).getTime() : 0;
      return c > a ? cur : latest;
    }, items[0]);

  /**
   * Cria a próxima ocorrência de UM grupo recorrente.
   * - `mode='skip-if-pending'`: se já houver pendência em qualquer data futura
   *   (>= próximo mês), aborta — evita duplicar.
   * - `mode='keep-unpaid'`: cria a próxima sem mexer nas pendências atuais.
   * - `mode='replace-unpaid'`: exclui pendências não pagas do grupo e cria a
   *   próxima a partir da última ocorrência.
   */
  const renewGroup = async (
    items: BillItem[],
    mode: "skip-if-pending" | "keep-unpaid" | "replace-unpaid",
  ): Promise<boolean> => {
    if (items.length === 0) return false;
    const latest = latestOfGroup(items);
    const baseDate = latest.due_date ? parseISO(latest.due_date) : new Date();
    const nextDate = addMonths(baseDate, 1);
    const nextStr = format(nextDate, "yyyy-MM-dd");

    const pendings = items.filter((x) => x.status === "pending");

    if (mode === "skip-if-pending" && pendings.length > 0) {
      return false;
    }

    // já existe pendência exatamente no mês-alvo? não duplica nunca.
    if (items.some((x) => x.due_date === nextStr && x.status === "pending")) {
      return false;
    }

    if (mode === "replace-unpaid" && pendings.length > 0) {
      const ids = pendings.map((p) => p.id);
      const { error } = await supabase.from("bills_checklist").delete().in("id", ids);
      if (error) throw error;
    }

    await createBill.mutateAsync({
      title: latest.title,
      description: latest.description || undefined,
      amount: Number(latest.amount),
      type: latest.type,
      due_date: nextStr,
      category: latest.category || undefined,
      bank_account_id: latest.bank_account_id || undefined,
      recurring: true,
      notes: latest.notes || undefined,
    } as any);
    return true;
  };

  /** Renovação individual a partir do botão na linha do item. */
  const renewOne = async (b: BillItem) => {
    const group = recurringGroups.get(groupKey(b)) || [b];
    const pendings = group.filter((x) => x.status === "pending");
    try {
      if (pendings.length > 0) {
        // pendência ainda em aberto — pergunta o que fazer (igual ao em massa, mas só 1 grupo)
        setRenewDialog({
          open: true,
          groups: [group],
          unpaidGroups: [group],
          unpaidBills: pendings,
        });
        return;
      }
      const ok = await renewGroup(group, "skip-if-pending");
      if (ok) {
        const latest = latestOfGroup(group);
        const next = addMonths(parseISO(latest.due_date || format(new Date(), "yyyy-MM-dd")), 1);
        toast.success(`Renovada para ${format(next, "MM/yyyy")}`);
      } else {
        toast.info("Já existe pendência futura para este item");
      }
    } catch (e: any) {
      toast.error("Erro ao renovar: " + e.message);
    }
  };

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    message: string;
    onConfirm: () => void;
  }>({ open: false, message: "", onConfirm: () => {} });

  const renewAllRecurring = () => {
    const groups = Array.from(recurringGroups.values());
    if (groups.length === 0) {
      toast.info("Nenhuma despesa recorrente cadastrada");
      return;
    }
    const unpaidGroups = groups.filter((g) => g.some((b) => b.status === "pending"));
    const unpaidBills = unpaidGroups.flatMap((g) => g.filter((b) => b.status === "pending"));

    if (unpaidGroups.length === 0) {
      // caminho rápido — nenhuma pendência aberta → diálogo próprio com Cancelar
      setConfirmDialog({
        open: true,
        message: `Renovar ${groups.length} item(ns) recorrente(s) para o próximo mês?`,
        onConfirm: async () => {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
          let created = 0;
          for (const g of groups) {
            try {
              const ok = await renewGroup(g, "skip-if-pending");
              if (ok) created++;
            } catch (e: any) {
              toast.error("Erro ao renovar: " + e.message);
            }
          }
          toast.success(`${created} renovada(s). ${groups.length - created} já existiam.`);
        },
      });
      return;
    }

    // existem pendências em aberto → diálogo com 3 opções + Cancelar
    setRenewDialog({ open: true, groups, unpaidGroups, unpaidBills });
  };

  const executeRenew = async (mode: "skip-if-pending" | "keep-unpaid" | "replace-unpaid") => {
    const { groups, unpaidGroups } = renewDialog;
    setRenewDialog({ open: false, groups: [], unpaidGroups: [], unpaidBills: [] });
    const targetGroups =
      mode === "skip-if-pending"
        ? groups.filter((g) => !g.some((b) => b.status === "pending"))
        : groups;
    if (targetGroups.length === 0) {
      toast.info(
        `Todos os ${unpaidGroups.length} recorrentes ainda têm pendência aberta — nada a renovar.`,
      );
      return;
    }
    let created = 0;
    let replaced = 0;
    for (const g of targetGroups) {
      try {
        const hadPending = g.some((b) => b.status === "pending");
        const ok = await renewGroup(g, mode);
        if (ok) {
          created++;
          if (mode === "replace-unpaid" && hadPending) replaced++;
        }
      } catch (e: any) {
        toast.error("Erro ao renovar: " + e.message);
      }
    }
    if (mode === "replace-unpaid") {
      toast.success(`${created} renovada(s) — ${replaced} pendência(s) substituída(s).`);
    } else {
      toast.success(`${created} renovada(s).`);
    }
  };




  const cats = form.type === "income" ? CATEGORIES_INCOME : CATEGORIES_EXPENSE;

  const summaryGridCls = compact
    ? "grid grid-cols-3 gap-1"
    : "grid grid-cols-2 md:grid-cols-3 gap-2";
  const summaryGrid3Cls = compact
    ? "grid grid-cols-3 gap-1"
    : "grid grid-cols-1 md:grid-cols-3 gap-2";
  const cardPad = compact ? "p-1.5" : "p-3";
  const valTxt = compact ? "text-xs" : "text-xl";
  const subValTxt = compact ? "text-[11px]" : "text-lg";
  const labelTxt = compact ? "text-[9px] leading-tight" : "text-[10px]";

  const content = (
    <div className={compact ? "space-y-2" : "space-y-4"}>
        {compact ? (
          /* Resumo super-compacto: 1 linha de 3 cards (Pendentes / A pagar / A receber) */
          <div className="grid grid-cols-3 gap-1">
            <Card>
              <CardContent className="p-1.5">
                <p className="text-[9px] leading-tight text-muted-foreground">Pendentes</p>
                <p className="text-xs font-bold">{totals.pendingCount}</p>
                {totals.overdueCount > 0 && (
                  <p className="text-[9px] text-destructive font-semibold">{totals.overdueCount} atrasados</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-1.5">
                <p className="text-[9px] leading-tight text-muted-foreground">A pagar</p>
                <p className="text-[11px] font-bold text-red-400 leading-tight">{fmt(totals.expenseTotal)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-1.5">
                <p className="text-[9px] leading-tight text-muted-foreground">A receber</p>
                <p className="text-[11px] font-bold text-emerald-400 leading-tight">{fmt(totals.incomeTotal)}</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {/* Cards de resumo: status */}
            <div className={summaryGridCls}>
              <Card><CardContent className={cardPad}>
                <p className={`${labelTxt} text-muted-foreground`}>Pendentes</p>
                <p className={`${valTxt} font-bold`}>{totals.pendingCount}</p>
              </CardContent></Card>
              <Card className={totals.overdueCount > 0 ? "border-destructive/50" : ""}>
                <CardContent className={cardPad}>
                  <p className={`${labelTxt} text-muted-foreground`}>Atrasados</p>
                  <p className={`${valTxt} font-bold ${totals.overdueCount > 0 ? "text-destructive" : ""}`}>
                    {totals.overdueCount}
                  </p>
                </CardContent>
              </Card>
              <Card><CardContent className={cardPad}>
                <p className={`${labelTxt} text-muted-foreground`}>Saldo previsto</p>
                <p className={`${valTxt} font-bold ${totals.incomeTotal - totals.expenseTotal >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {fmt(totals.incomeTotal - totals.expenseTotal)}
                </p>
              </CardContent></Card>
            </div>

            {/* Cards de resumo: despesas (recorrentes vs avulsas) */}
            <div className={summaryGrid3Cls}>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A pagar — recorrentes</p>
                  <p className={`${subValTxt} font-bold text-red-400`}>{fmt(totals.expenseRecurring)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">mensais / contínuas</p>}
                </CardContent>
              </Card>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A pagar — avulsas</p>
                  <p className={`${subValTxt} font-bold text-red-400`}>{fmt(totals.expenseOneTime)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">uma vez (ex: anuais)</p>}
                </CardContent>
              </Card>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A pagar — total</p>
                  <p className={`${subValTxt} font-bold text-red-400`}>{fmt(totals.expenseTotal)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">soma de pendentes</p>}
                </CardContent>
              </Card>
            </div>

            {/* Cards de resumo: receitas (recorrentes vs avulsas) */}
            <div className={summaryGrid3Cls}>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A receber — recorrentes</p>
                  <p className={`${subValTxt} font-bold text-emerald-400`}>{fmt(totals.incomeRecurring)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">mensais / contínuas</p>}
                </CardContent>
              </Card>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A receber — avulsas</p>
                  <p className={`${subValTxt} font-bold text-emerald-400`}>{fmt(totals.incomeOneTime)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">uma vez (ex: bônus)</p>}
                </CardContent>
              </Card>
              <Card>
                <CardContent className={`${cardPad} space-y-0.5`}>
                  <p className={`${labelTxt} text-muted-foreground`}>A receber — total</p>
                  <p className={`${subValTxt} font-bold text-emerald-400`}>{fmt(totals.incomeTotal)}</p>
                  {!compact && <p className="text-[10px] text-muted-foreground">soma de pendentes</p>}
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* (toolbar de filtros declarada acima) */}
        <div className={compact ? "flex flex-col gap-1.5" : "flex flex-wrap gap-2 items-center justify-end"}>
          {/* Toggle Ativos / Histórico — pagos saem da lista principal */}
          <div className={`inline-flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-md border border-border/30 ${compact ? "w-full" : ""}`}>
            <button
              onClick={() => setView("active")}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${compact ? "flex-1" : ""} ${
                view === "active"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Pendentes e atrasados"
            >
              Ativos ({activeCount})
            </button>
            <button
              onClick={() => setView("history")}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${compact ? "flex-1" : ""} ${
                view === "history"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Itens já pagos/recebidos"
            >
              Histórico ({historyCount})
            </button>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={renewAllRecurring}
            className={compact ? "h-7 px-2 text-[11px] w-full gap-1" : "gap-1"}
            title="Cria novas pendências para o próximo mês a partir de todas as despesas/receitas marcadas como recorrentes"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Renovar recorrentes
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={startNew} className={compact ? "h-7 px-2 text-[11px] w-full" : ""}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Novo item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{editing ? "Editar item" : "Novo item do checklist"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={form.type === "income" ? "default" : "outline"}
                    onClick={() => setForm({ ...form, type: "income", category: "" })}
                    className="gap-1"
                  >
                    <ArrowUpCircle className="w-4 h-4" /> Receita
                  </Button>
                  <Button
                    type="button"
                    variant={form.type === "expense" ? "default" : "outline"}
                    onClick={() => setForm({ ...form, type: "expense", category: "" })}
                    className="gap-1"
                  >
                    <ArrowDownCircle className="w-4 h-4" /> Despesa
                  </Button>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Título *</Label>
                  <Input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Conta de luz, Aluguel, Salário..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Valor</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="opcional"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Vencimento</Label>
                    <Input
                      type="date"
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Categoria</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {cats.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setForm({ ...form, category: form.category === c ? "" : c })}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                          form.category === c
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Conta bancária (opcional)</Label>
                  <Select
                    value={form.bank_account_id || "none"}
                    onValueChange={(v) => setForm({ ...form, bank_account_id: v === "none" ? "" : v })}
                  >
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Nenhuma —</SelectItem>
                      {(accounts || []).map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name} {a.bank_name ? `· ${a.bank_name}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-muted-foreground">
                    Quando marcada como paga/recebida, a transação irá descontar/creditar nesta conta automaticamente.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={form.recurring}
                    onCheckedChange={(v) => setForm({ ...form, recurring: v })}
                  />
                  <Label className="text-xs">Recorrente (mensal)</Label>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Anotações</Label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    rows={2}
                  />
                </div>

                <DialogFooter>
                  <Button type="submit" className="w-full">
                    {editing ? "Salvar alterações" : "Adicionar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}

        {!isLoading && filtered.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center space-y-2">
              <CheckSquare className="w-10 h-10 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Nenhum item para esse filtro. Cadastre suas contas a pagar, faturas e receitas futuras.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-2">
          {filtered.map((b) => {
            const acc = accounts?.find((a) => a.id === b.bank_account_id);
            const isPaid = b.status === "paid";
            return (
              <Card
                key={b.id}
                className={`transition-all overflow-hidden border-l-4 ${
                  isPaid ? "opacity-60" : ""
                } ${
                  b._overdue && !isPaid
                    ? "border-l-red-500 border-red-500/60 bg-red-500/10 ring-1 ring-red-500/40 shadow-[0_0_0_1px_hsl(var(--destructive)/0.15)]"
                    : b.recurring
                    ? "border-l-indigo-500 bg-indigo-500/5"
                    : "border-l-amber-500 bg-amber-500/5"
                }`}
              >
                <CardContent className={compact ? "p-2" : "p-3"}>
                  <div className={compact ? "flex items-start gap-1.5" : "flex items-start gap-3"}>
                    <button
                      onClick={() => togglePaid(b)}
                      className="mt-0.5 shrink-0"
                      title={isPaid ? "Desmarcar" : b.type === "income" ? "Marcar como recebido" : "Marcar como pago"}
                    >
                      {isPaid ? (
                        <CheckCircle2 className={compact ? "w-4 h-4 text-emerald-500" : "w-5 h-5 text-emerald-500"} />
                      ) : b._overdue ? (
                        <AlertCircle className={`${compact ? "w-4 h-4" : "w-5 h-5"} text-red-500 animate-pulse`} />
                      ) : (
                        <Circle className={compact ? "w-4 h-4 text-muted-foreground" : "w-5 h-5 text-muted-foreground"} />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className={compact ? "flex items-center justify-between gap-1 flex-wrap" : "flex items-center justify-between gap-2 flex-wrap"}>
                        <div className="flex items-center gap-1 min-w-0">
                          <p className={`font-semibold truncate ${isPaid ? "line-through" : ""} ${b._overdue && !isPaid ? "text-red-400" : ""} ${compact ? "text-[12px]" : ""}`}>
                            {b.title}
                          </p>
                          {b.type === "income" ? (
                            <ArrowUpCircle className="w-3 h-3 text-emerald-500 shrink-0" />
                          ) : (
                            <ArrowDownCircle className="w-3 h-3 text-red-400 shrink-0" />
                          )}
                          {!compact && (b.recurring ? (
                            <Badge variant="outline" className="text-[9px] border-indigo-500/50 text-indigo-400 bg-indigo-500/10">
                              Recorrente
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[9px] border-amber-500/50 text-amber-400 bg-amber-500/10">
                              Avulso
                            </Badge>
                          ))}
                          {b._overdue && !isPaid && (
                            <Badge variant="destructive" className="text-[9px] gap-0.5 font-bold animate-pulse">
                              <AlertCircle className="w-2.5 h-2.5" />
                              {(() => {
                                const days = Math.floor((today.getTime() - parseISO(b.due_date!).getTime()) / 86400000);
                                return days <= 0 ? "Vence hoje" : `Vencido há ${days}d`;
                              })()}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5">
                          <span
                            className={`font-bold ${compact ? "text-[11px]" : "text-sm"} ${
                              b.type === "income" ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {fmt(Number(b.amount))}
                          </span>
                          <Button size="icon" variant="ghost" className={compact ? "h-5 w-5" : "h-7 w-7"} onClick={() => startEdit(b)}>
                            <Pencil className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
                          </Button>
                          {b.recurring && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className={`text-indigo-400 hover:text-indigo-300 ${compact ? "h-5 w-5" : "h-7 w-7"}`}
                              onClick={() => renewOne(b)}
                              title="Renovar para o próximo mês"
                            >
                              <RefreshCw className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className={`text-destructive ${compact ? "h-5 w-5" : "h-7 w-7"}`}
                            onClick={() => remove(b.id)}
                          >
                            <Trash2 className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
                          </Button>
                        </div>
                      </div>

                      <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground ${compact ? "text-[10px] mt-0" : "text-[11px] mt-0.5"}`}>
                        {compact && (
                          <span className={b.recurring ? "text-indigo-400" : "text-amber-400"}>
                            {b.recurring ? "↻ Recorrente" : "• Avulso"}
                          </span>
                        )}
                        {b.due_date && (
                          <span className="flex items-center gap-0.5">
                            <CalendarClock className="w-2.5 h-2.5" />
                            {format(parseISO(b.due_date), compact ? "dd/MM" : "dd/MM/yyyy", { locale: ptBR })}
                          </span>
                        )}
                        {b.category && <span>· {b.category}</span>}
                        {acc && !compact && (
                          <span className="flex items-center gap-1">
                            ·{" "}
                            <span
                              className="inline-block w-2 h-2 rounded-full"
                              style={{ backgroundColor: acc.color || "#888" }}
                            />
                            {acc.name}
                          </span>
                        )}
                        {isPaid && b.paid_at && (
                          <span className="text-emerald-500">
                            ✓ {format(parseISO(b.paid_at), compact ? "dd/MM" : "dd/MM HH:mm")}
                          </span>
                        )}
                      </div>

                      {b.notes && !compact && (
                        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{b.notes}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Mini-diálogo de confirmação checklist→transação */}
        <BillPaymentDialog
          open={!!paymentTarget}
          bill={paymentTarget}
          onClose={() => setPaymentTarget(null)}
          onConfirm={handleConfirmPayment}
        />

        {/* Diálogo de renovação inteligente — quando há pendências não pagas */}
        <AlertDialog
          open={renewDialog.open}
          onOpenChange={(o) =>
            !o && setRenewDialog({ open: false, groups: [], unpaidGroups: [], unpaidBills: [] })
          }
        >
          <AlertDialogContent className="max-w-xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                Existem pendências em aberto
              </AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2 text-sm">
                  <p>
                    {renewDialog.unpaidBills.length} item(ns) recorrente(s) ainda{" "}
                    <strong className="text-amber-400">não foram pagos</strong>. Renovar agora pode
                    gerar duplicações. Escolha como proceder:
                  </p>
                  <div className="max-h-44 overflow-auto rounded border border-border/40 bg-secondary/30 p-2 space-y-1">
                    {renewDialog.unpaidBills.map((b) => (
                      <div key={b.id} className="flex justify-between gap-2 text-xs">
                        <span className="truncate">
                          {b.type === "income" ? "↑" : "↓"} {b.title}
                          {b.due_date && (
                            <span className="text-muted-foreground ml-1">
                              · venc. {format(parseISO(b.due_date), "dd/MM/yyyy")}
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-semibold ${
                            b.type === "income" ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          {fmt(Number(b.amount))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="justify-start h-auto py-2 text-left"
                onClick={() => executeRenew("skip-if-pending")}
              >
                <div>
                  <div className="font-semibold text-xs">Renovar somente as demais</div>
                  <div className="text-[11px] text-muted-foreground font-normal">
                    Ignora os itens acima e renova apenas os recorrentes que já estão pagos.
                  </div>
                </div>
              </Button>
              <Button
                variant="outline"
                className="justify-start h-auto py-2 text-left"
                onClick={() => executeRenew("keep-unpaid")}
              >
                <div>
                  <div className="font-semibold text-xs">Renovar todas, mantendo as não pagas</div>
                  <div className="text-[11px] text-muted-foreground font-normal">
                    Cria as próximas ocorrências sem mexer nas pendências atuais (pode haver
                    duplicação visual).
                  </div>
                </div>
              </Button>
              <Button
                variant="destructive"
                className="justify-start h-auto py-2 text-left"
                onClick={() => executeRenew("replace-unpaid")}
              >
                <div>
                  <div className="font-semibold text-xs">
                    Renovar todas, substituindo as não pagas
                  </div>
                  <div className="text-[11px] text-primary-foreground/80 font-normal">
                    Exclui as pendências acima e cria as ocorrências do próximo mês no lugar.
                  </div>
                </div>
              </Button>
              <Button
                variant="ghost"
                className="justify-center h-auto py-2 text-muted-foreground"
                onClick={() => setRenewDialog({ open: false, groups: [], unpaidGroups: [], unpaidBills: [] })}
              >
                Cancelar — não renovar nada
              </Button>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        {/* Diálogo de confirmação simples (quando não há pendências) */}
        <Dialog open={confirmDialog.open} onOpenChange={(o) => !o && setConfirmDialog({ open: false, message: "", onConfirm: () => {} })}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Renovar recorrentes</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">{confirmDialog.message}</p>
            <DialogFooter className="flex gap-2 justify-end">
              <Button
                variant="ghost"
                onClick={() => setConfirmDialog({ open: false, message: "", onConfirm: () => {} })}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  confirmDialog.onConfirm();
                }}
              >
                Sim, renovar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  );

  if (compact) return content;

  return (
    <ModulePageLayout
      title="Checklist de Contas"
      subtitle="Pague, receba e acompanhe pendências"
      icon={CheckSquare}
      colorClass="module-finance"
    >
      {content}
    </ModulePageLayout>
  );
}
