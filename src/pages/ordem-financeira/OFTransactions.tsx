import { useState, useMemo } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { ArrowUpCircle, ArrowDownCircle, Plus, Trash2, RefreshCw, CalendarClock, AlertTriangle, CalendarDays, List, Upload } from "lucide-react";
import { format, getDay, addMonths } from "date-fns";
import { TransactionCalendar } from "@/components/transactions/TransactionCalendar";
import { ptBR } from "date-fns/locale";
import ModulePageLayout from "@/components/ModulePageLayout";
import { useTransactions, useCreateTransaction, useDeleteTransaction, useUpdateTransaction } from "@/hooks/useTransactions";
import { useCategories } from "@/hooks/useCategories";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import { useFamilyMembers } from "@/hooks/useFamilyMembers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import BankStatementImport from "@/components/transactions/BankStatementImport";
import TransactionListGrouped from "@/components/transactions/TransactionListGrouped";
import TransactionEditDialog from "@/components/transactions/TransactionEditDialog";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const INCOME_CATEGORIES = ["Salário", "Freelance", "Investimentos", "Aluguel", "Outros"];
const EXPENSE_CATEGORIES = ["Cartão de Crédito", "Educação", "Alimentação", "Lazer", "Moradia", "Saúde", "Transporte", "Outros"];

function computeBusinessDay(refDay: number, month: number, year: number, type: "income" | "expense") {
  const maxDay = new Date(year, month, 0).getDate();
  const day = Math.min(refDay, maxDay);
  const date = new Date(year, month - 1, day);
  const dow = getDay(date);

  if (dow === 0 || dow === 6) {
    if (type === "income") {
      const offset = dow === 0 ? 2 : 1;
      const adjusted = new Date(date);
      adjusted.setDate(adjusted.getDate() - offset);
      return {
        adjustedDate: adjusted, wasAdjusted: true,
        adjustmentNote: `Receita antecipada de ${format(date, "dd/MM (EEEE)", { locale: ptBR })} para ${format(adjusted, "dd/MM (EEEE)", { locale: ptBR })}`,
      };
    } else {
      const offset = dow === 0 ? 1 : 2;
      const adjusted = new Date(date);
      adjusted.setDate(adjusted.getDate() + offset);
      return {
        adjustedDate: adjusted, wasAdjusted: true,
        adjustmentNote: `Despesa adiada de ${format(date, "dd/MM (EEEE)", { locale: ptBR })} para ${format(adjusted, "dd/MM (EEEE)", { locale: ptBR })}`,
      };
    }
  }
  return { adjustedDate: date, wasAdjusted: false, adjustmentNote: null };
}

/** Parse recurring_type: "monthly_15_indef" | "monthly_15_6m" | "monthly_15_2y" | "monthly_15" */
function parseRecurringType(recurringType: string | null) {
  if (!recurringType) return { refDay: null, duration: null, durationLabel: null };
  const match = recurringType.match(/^monthly_(\d+)(?:_(.+))?$/);
  if (!match) return { refDay: null, duration: null, durationLabel: null };
  const refDay = parseInt(match[1]);
  const dur = match[2] || "indef";

  let durationLabel = "Indefinido";
  if (dur !== "indef") {
    const mMatch = dur.match(/^(\d+)m$/);
    const yMatch = dur.match(/^(\d+)y$/);
    if (mMatch) durationLabel = `${mMatch[1]} ${parseInt(mMatch[1]) === 1 ? "mês" : "meses"}`;
    else if (yMatch) durationLabel = `${yMatch[1]} ${parseInt(yMatch[1]) === 1 ? "ano" : "anos"}`;
  }

  return { refDay, duration: dur, durationLabel };
}

function buildRecurringType(refDay: string, durationType: string, durationValue: string) {
  if (!refDay) return null;
  let suffix = "indef";
  if (durationType === "months" && durationValue) suffix = `${durationValue}m`;
  else if (durationType === "years" && durationValue) suffix = `${durationValue}y`;
  return `monthly_${refDay}_${suffix}`;
}

const OFTransactions = () => {
  const { t } = useLanguage();
  const { data: transactions, isLoading } = useTransactions();
  const { data: categories } = useCategories();
  const { data: members } = useFamilyMembers();
  const { data: accounts } = useBankAccounts();
  const createTx = useCreateTransaction();
  const deleteTx = useDeleteTransaction();
  const updateTx = useUpdateTransaction();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [viewMode, setViewMode] = useState<"calendar" | "list">("list");
  const [editTx, setEditTx] = useState<any | null>(null);
  const [form, setForm] = useState({
    description: "", amount: "", type: "expense" as "income" | "expense",
    category_id: "", member_id: "", bank_account_id: "", date: format(new Date(), "yyyy-MM-dd"),
    due_date: "",
    notes: "", quick_category: "", is_recurring: false, ref_day: "",
    duration_type: "indefinite" as "indefinite" | "months" | "years",
    duration_value: "",
  });

  // Dialog state for removing recurrence
  const [removeRecurringDialog, setRemoveRecurringDialog] = useState<{ open: boolean; tx: any | null; mode: "now" | "from_date"; fromDate: string }>({
    open: false, tx: null, mode: "now", fromDate: format(new Date(), "yyyy-MM-dd"),
  });

  // Dialog state for adding recurrence to existing tx
  const [addRecurringDialog, setAddRecurringDialog] = useState<{ open: boolean; tx: any | null; refDay: string; durationType: "indefinite" | "months" | "years"; durationValue: string }>({
    open: false, tx: null, refDay: "", durationType: "indefinite", durationValue: "",
  });

  const filtered = transactions?.filter((t: any) => filter === "all" || t.type === filter);

  const monthlyGroups = useMemo(() => {
    if (!filtered) return [];
    const groups: Record<string, { label: string; transactions: any[]; income: number; expense: number }> = {};
    filtered.forEach((t: any) => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
      if (!groups[key]) groups[key] = { label, transactions: [], income: 0, expense: 0 };
      groups[key].transactions.push(t);
      if (t.type === "income") groups[key].income += Number(t.amount);
      else groups[key].expense += Number(t.amount);
    });
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a)).map(([k, v]) => ({ key: k, ...v }));
  }, [filtered]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const recurringType = form.is_recurring && form.ref_day
        ? buildRecurringType(form.ref_day, form.duration_type === "indefinite" ? "indef" : form.duration_type, form.duration_value)
        : null;

      await createTx.mutateAsync({
        description: form.description,
        amount: parseFloat(form.amount),
        type: form.type,
        category_id: form.category_id || null,
        member_id: form.member_id || null,
        bank_account_id: form.bank_account_id || null,
        date: form.date,
        due_date: form.type === "expense" && form.due_date ? form.due_date : null,
        is_recurring: form.is_recurring,
        recurring_type: recurringType,
        notes: form.quick_category ? `[${form.quick_category}] ${form.notes || ""}`.trim() : (form.notes || null),
      });
      toast.success("Transação adicionada!");
      setIsOpen(false);
      setForm({ description: "", amount: "", type: "expense", category_id: "", member_id: "", bank_account_id: "", date: format(new Date(), "yyyy-MM-dd"), due_date: "", notes: "", quick_category: "", is_recurring: false, ref_day: "", duration_type: "indefinite", duration_value: "" });
    } catch { toast.error("Erro ao adicionar"); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir transação?")) return;
    try { await deleteTx.mutateAsync(id); toast.success("Excluída"); } catch { toast.error("Erro"); }
  };

  const handleToggleRecurring = (tx: any) => {
    if (tx.is_recurring) {
      // Removing: ask from when
      setRemoveRecurringDialog({ open: true, tx, mode: "now", fromDate: format(new Date(), "yyyy-MM-dd") });
    } else {
      // Adding: ask duration
      const refDay = String(new Date(tx.date).getDate());
      setAddRecurringDialog({ open: true, tx, refDay, durationType: "indefinite", durationValue: "" });
    }
  };

  const confirmRemoveRecurring = async () => {
    const { tx, mode, fromDate } = removeRecurringDialog;
    if (!tx) return;
    try {
      if (mode === "now") {
        await updateTx.mutateAsync({ id: tx.id, is_recurring: false, recurring_type: null });
        toast.success("Recorrência removida a partir de agora");
      } else {
        // Store end date in recurring_type: append _end:YYYY-MM-DD
        const currentType = tx.recurring_type || "";
        const baseType = currentType.replace(/_end:\d{4}-\d{2}-\d{2}/, "");
        await updateTx.mutateAsync({ id: tx.id, recurring_type: `${baseType}_end:${fromDate}` });
        toast.success(`Recorrência encerra em ${format(new Date(fromDate + "T12:00:00"), "dd/MM/yyyy")}`);
      }
      setRemoveRecurringDialog({ open: false, tx: null, mode: "now", fromDate: format(new Date(), "yyyy-MM-dd") });
    } catch { toast.error("Erro ao atualizar"); }
  };

  const confirmAddRecurring = async () => {
    const { tx, refDay, durationType, durationValue } = addRecurringDialog;
    if (!tx) return;
    try {
      const recurringType = buildRecurringType(refDay, durationType === "indefinite" ? "indef" : durationType, durationValue);
      await updateTx.mutateAsync({ id: tx.id, is_recurring: true, recurring_type: recurringType });

      let msg = "Marcada como recorrente";
      if (durationType === "months" && durationValue) msg += ` por ${durationValue} ${parseInt(durationValue) === 1 ? "mês" : "meses"}`;
      else if (durationType === "years" && durationValue) msg += ` por ${durationValue} ${parseInt(durationValue) === 1 ? "ano" : "anos"}`;
      else msg += " (indefinido)";
      toast.success(msg);
      setAddRecurringDialog({ open: false, tx: null, refDay: "", durationType: "indefinite", durationValue: "" });
    } catch { toast.error("Erro ao atualizar"); }
  };

  const quickCategories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  /** Duration selector shared between form and dialog */
  const DurationSelector = ({ durationType, durationValue, onTypeChange, onValueChange }: {
    durationType: "indefinite" | "months" | "years"; durationValue: string;
    onTypeChange: (v: "indefinite" | "months" | "years") => void; onValueChange: (v: string) => void;
  }) => (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Duração da recorrência</Label>
      <div className="flex gap-1.5">
        {([
          { key: "indefinite" as const, label: "Indefinido" },
          { key: "months" as const, label: "Meses" },
          { key: "years" as const, label: "Anos" },
        ]).map(opt => (
          <button key={opt.key} type="button" onClick={() => onTypeChange(opt.key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${durationType === opt.key ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>
            {opt.label}
          </button>
        ))}
      </div>
      {durationType !== "indefinite" && (
        <div className="flex items-center gap-2">
          <Input type="number" min={1} max={durationType === "months" ? 120 : 30} value={durationValue}
            onChange={e => onValueChange(e.target.value)}
            className="bg-secondary border-border w-20" placeholder={durationType === "months" ? "Ex: 12" : "Ex: 2"} />
          <span className="text-xs text-muted-foreground">{durationType === "months" ? "meses" : "anos"}</span>
        </div>
      )}
    </div>
  );

  return (
    <ModulePageLayout title="3. Transações" subtitle="Receitas & Despesas" icon={ArrowUpCircle} colorClass="module-finance">
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-1.5">
          <div className="flex flex-wrap gap-1">
            {(["all", "income", "expense"] as const).map(f => (
              <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => setFilter(f)} className="h-7 px-2.5 text-[11px]">
                {f === "all" ? "Todas" : f === "income" ? "Receitas" : "Despesas"}
              </Button>
            ))}
          </div>
          <div className="flex gap-0.5 border border-border rounded-lg p-0.5">
            <Button variant={viewMode === "calendar" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("calendar")} className="gap-1 h-6 px-2 text-[11px]">
              <CalendarDays className="w-3 h-3" /> {t('view.calendar')}
            </Button>
            <Button variant={viewMode === "list" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("list")} className="gap-1 h-6 px-2 text-[11px]">
              <List className="w-3 h-3" /> {t('view.list')}
            </Button>
          </div>
          <div className="flex gap-1">
            <BankStatementImport />
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild><Button size="sm" className="h-7 px-2.5 text-[11px]"><Plus className="w-3.5 h-3.5 mr-1" />Nova</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova Transação</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant={form.type === "income" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "income", quick_category: "" })} className="w-full gap-1"><ArrowUpCircle className="w-4 h-4" />Receita</Button>
                  <Button type="button" variant={form.type === "expense" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "expense", quick_category: "" })} className="w-full gap-1"><ArrowDownCircle className="w-4 h-4" />Despesa</Button>
                </div>
                <div className="space-y-1"><Label className="text-xs">Descrição</Label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required className="bg-secondary border-border" /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1"><Label className="text-xs">Valor</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required className="bg-secondary border-border" /></div>
                  <div className="space-y-1"><Label className="text-xs">{form.type === "expense" ? "Data de pagamento" : "Data"}</Label><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required className="bg-secondary border-border" /></div>
                </div>
                {form.type === "expense" && (
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1.5">
                      <CalendarClock className="w-3 h-3 text-amber-500" />
                      Data de vencimento <span className="text-muted-foreground font-normal">(opcional)</span>
                    </Label>
                    <Input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className="bg-secondary border-border" />
                    <p className="text-[10px] text-muted-foreground">Se a data de pagamento for posterior ao vencimento, a despesa será marcada como vencida em vermelho.</p>
                  </div>
                )}

                {/* Recurring toggle */}
                <div className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-primary" />
                      <Label className="text-xs font-medium">Recorrente (mensal)</Label>
                    </div>
                    <Switch checked={form.is_recurring} onCheckedChange={v => setForm({ ...form, is_recurring: v, ref_day: v ? String(new Date(form.date).getDate()) : "", duration_type: "indefinite", duration_value: "" })} />
                  </div>
                  {form.is_recurring && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Dia de referência no mês</Label>
                        <Input type="number" min={1} max={31} value={form.ref_day} onChange={e => setForm({ ...form, ref_day: e.target.value })} className="bg-secondary border-border w-24" placeholder="Ex: 5" />
                      </div>

                      <DurationSelector
                        durationType={form.duration_type}
                        durationValue={form.duration_value}
                        onTypeChange={v => setForm({ ...form, duration_type: v, duration_value: "" })}
                        onValueChange={v => setForm({ ...form, duration_value: v })}
                      />

                      {form.ref_day && (() => {
                        const now = new Date();
                        const result = computeBusinessDay(parseInt(form.ref_day), now.getMonth() + 1, now.getFullYear(), form.type);
                        if (result.wasAdjusted) {
                          return (
                            <div className="flex items-start gap-2 text-xs rounded-md p-2 bg-amber-500/10 border border-amber-500/20">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                              <span className="text-amber-200/80">{result.adjustmentNote}</span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  )}
                </div>

                {/* Quick category */}
                <div className="space-y-1">
                  <Label className="text-xs">Categoria rápida</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {quickCategories.map(cat => (
                      <button key={cat} type="button" onClick={() => setForm({ ...form, quick_category: form.quick_category === cat ? "" : cat })}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${form.quick_category === cat ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {categories && categories.length > 0 && (
                  <div className="space-y-1"><Label className="text-xs">Categoria personalizada</Label>
                    <Select value={form.category_id} onValueChange={v => setForm({ ...form, category_id: v })}>
                      <SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>{categories.filter((c: any) => c.type === form.type).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}

                {accounts && accounts.length > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs">Conta bancária</Label>
                    <Select value={form.bank_account_id || "none"} onValueChange={v => setForm({ ...form, bank_account_id: v === "none" ? "" : v })}>
                      <SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Selecione (atualiza saldo)" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— Nenhuma (não afeta saldo) —</SelectItem>
                        {accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}{a.bank_name ? ` · ${a.bank_name}` : ""}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">Vincular a uma conta atualiza o saldo automaticamente.</p>
                  </div>
                )}

                {members && members.length > 0 && (
                  <div className="space-y-1"><Label className="text-xs">Membro da família</Label>
                    <Select value={form.member_id} onValueChange={v => setForm({ ...form, member_id: v })}>
                      <SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Quem?" /></SelectTrigger>
                      <SelectContent>{members.map((m: any) => <SelectItem key={m.id} value={m.id}>{m.name} {m.relationship && `(${m.relationship})`}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={createTx.isPending}>{createTx.isPending ? "Salvando..." : "Salvar"}</Button>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
        ) : viewMode === "calendar" ? (
          <TransactionCalendar
            transactions={transactions || []}
            onDelete={handleDelete}
            onToggleRecurring={handleToggleRecurring}
          />
        ) : (
          <TransactionListGrouped
            transactions={filtered ?? []}
            accounts={accounts}
            onEdit={(t) => setEditTx(t)}
            onDelete={handleDelete}
            onToggleRecurring={handleToggleRecurring}
          />
        )}
        {false && monthlyGroups.length === 0 ? null : null}
        {false && (
          <div className="space-y-4">
            {monthlyGroups.map(group => (
              <div key={group.key} className="space-y-2">
                <Card className="bg-secondary/30 border-border">
                  <CardContent className="p-3">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-semibold text-foreground capitalize">{group.label}</p>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-green-500 font-medium">+{fmt(group.income)}</span>
                        <span className="text-red-500 font-medium">-{fmt(group.expense)}</span>
                        <span className={`font-bold ${group.income - group.expense >= 0 ? "text-green-500" : "text-red-500"}`}>
                          = {fmt(group.income - group.expense)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {group.transactions.map((t: any) => {
                  const parsed = parseRecurringType(t.recurring_type);
                  const txDate = new Date(t.date);
                  const adjustment = t.is_recurring && parsed.refDay
                    ? computeBusinessDay(parsed.refDay, txDate.getMonth() + 1, txDate.getFullYear(), t.type as "income" | "expense")
                    : null;

                  return (
                    <div key={t.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${t.type === "income" ? "bg-green-500/10" : "bg-red-500/10"}`}>
                        {t.type === "income" ? <ArrowUpCircle className="w-4 h-4 text-green-500" /> : <ArrowDownCircle className="w-4 h-4 text-red-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{t.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                          <span>{format(txDate, "dd/MM/yy", { locale: ptBR })}</span>
                          {t.is_recurring && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge variant="outline" className="text-xs py-0 border-primary/40 text-primary gap-1 cursor-help">
                                    <RefreshCw className="w-2.5 h-2.5" />
                                    Dia {parsed.refDay || txDate.getDate()} · {parsed.durationLabel}
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent className="text-xs">
                                  Recorrência: todo dia {parsed.refDay || txDate.getDate()}, {parsed.durationLabel?.toLowerCase()}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          {adjustment?.wasAdjusted && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge variant="outline" className="text-xs py-0 border-amber-500/40 text-amber-500 gap-1 cursor-help">
                                    <CalendarClock className="w-2.5 h-2.5" />
                                    Ajustado
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-[250px] text-xs">
                                  {adjustment.adjustmentNote}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          {t.categories?.name && <Badge variant="outline" className="text-xs py-0">{t.categories.name}</Badge>}
                          {t.notes && t.notes.startsWith("[") && <Badge variant="secondary" className="text-xs py-0">{t.notes.split("]")[0].slice(1)}</Badge>}
                          {t.family_members?.name && <Badge variant="outline" className="text-xs py-0 border-primary/30">{t.family_members.name}</Badge>}
                          {t.bank_account_id && accounts?.find(a => a.id === t.bank_account_id) && (
                            <Badge variant="outline" className="text-xs py-0 gap-1">
                              <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accounts.find(a => a.id === t.bank_account_id)?.color || "#888" }} />
                              {accounts.find(a => a.id === t.bank_account_id)?.name}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className={`text-sm font-bold ${t.type === "income" ? "text-green-500" : "text-red-500"}`}>
                        {t.type === "income" ? "+" : "-"}{fmt(Number(t.amount))}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleToggleRecurring(t)}
                                className={t.is_recurring ? "text-primary" : "text-muted-foreground"}>
                                <RefreshCw className="w-3.5 h-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent className="text-xs">
                              {t.is_recurring ? "Remover recorrência" : "Marcar como recorrente"}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(t.id)} className="shrink-0"><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dialog: Add Recurrence */}
      <Dialog open={addRecurringDialog.open} onOpenChange={v => !v && setAddRecurringDialog({ ...addRecurringDialog, open: false })}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="w-4 h-4 text-primary" />
              Configurar Recorrência
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{addRecurringDialog.tx?.description}</span> será repetida mensalmente.
            </p>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Dia de referência no mês</Label>
              <Input type="number" min={1} max={31} value={addRecurringDialog.refDay}
                onChange={e => setAddRecurringDialog({ ...addRecurringDialog, refDay: e.target.value })}
                className="bg-secondary border-border w-24" />
            </div>
            <DurationSelector
              durationType={addRecurringDialog.durationType}
              durationValue={addRecurringDialog.durationValue}
              onTypeChange={v => setAddRecurringDialog({ ...addRecurringDialog, durationType: v, durationValue: "" })}
              onValueChange={v => setAddRecurringDialog({ ...addRecurringDialog, durationValue: v })}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setAddRecurringDialog({ ...addRecurringDialog, open: false })}>Cancelar</Button>
            <Button size="sm" onClick={confirmAddRecurring} disabled={updateTx.isPending}>
              {updateTx.isPending ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Remove Recurrence */}
      <Dialog open={removeRecurringDialog.open} onOpenChange={v => !v && setRemoveRecurringDialog({ ...removeRecurringDialog, open: false })}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="w-4 h-4 text-destructive" />
              Remover Recorrência
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Quando parar de repetir <span className="font-medium text-foreground">{removeRecurringDialog.tx?.description}</span>?
            </p>
            <div className="space-y-2">
              {([
                { key: "now" as const, label: "A partir de agora", desc: "Remove a recorrência imediatamente" },
                { key: "from_date" as const, label: "A partir de uma data", desc: "Escolha quando encerrar" },
              ]).map(opt => (
                <button key={opt.key} type="button" onClick={() => setRemoveRecurringDialog({ ...removeRecurringDialog, mode: opt.key })}
                  className={`w-full text-left rounded-lg p-3 border transition-all ${removeRecurringDialog.mode === opt.key ? "border-primary bg-primary/5" : "border-border bg-secondary/30 hover:bg-secondary/50"}`}>
                  <p className="text-sm font-medium text-foreground">{opt.label}</p>
                  <p className="text-xs text-muted-foreground">{opt.desc}</p>
                </button>
              ))}
            </div>
            {removeRecurringDialog.mode === "from_date" && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Encerrar a partir de</Label>
                <Input type="date" value={removeRecurringDialog.fromDate}
                  onChange={e => setRemoveRecurringDialog({ ...removeRecurringDialog, fromDate: e.target.value })}
                  className="bg-secondary border-border" />
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setRemoveRecurringDialog({ ...removeRecurringDialog, open: false })}>Cancelar</Button>
            <Button variant="destructive" size="sm" onClick={confirmRemoveRecurring} disabled={updateTx.isPending}>
              {updateTx.isPending ? "Salvando..." : "Remover"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Edit transaction (inline edit, including projected) */}
      <TransactionEditDialog
        open={!!editTx}
        onOpenChange={(v) => !v && setEditTx(null)}
        transaction={editTx}
      />
    </ModulePageLayout>
  );
};

export default OFTransactions;
