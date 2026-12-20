import { useMemo, useState } from "react";
import { format, parse, addMonths, isBefore, isSameMonth, startOfMonth, isAfter } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronDown, ChevronRight, ArrowUpCircle, ArrowDownCircle, RefreshCw, Trash2, Pencil, CalendarClock, Sparkles, AlertTriangle, Wallet, EyeOff, Link2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import MedalsRibbon from "@/components/transactions/MedalsRibbon";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const TRF_TAG_RE = /\s*\[TRF:[a-f0-9]{4,}\]\s*/i;
const cleanLabel = (s: string | null | undefined) => (s || "").replace(TRF_TAG_RE, " ").trim();

/** Cores distintas por mês (1..12) — usadas como faixa lateral e fundo suave do header. */
const MONTH_COLORS: Record<number, { bar: string; soft: string; text: string; label: string }> = {
  1:  { bar: "bg-sky-500",     soft: "bg-sky-500/10",     text: "text-sky-400",    label: "border-sky-500/40" },
  2:  { bar: "bg-rose-500",    soft: "bg-rose-500/10",    text: "text-rose-400",   label: "border-rose-500/40" },
  3:  { bar: "bg-emerald-500", soft: "bg-emerald-500/10", text: "text-emerald-400",label: "border-emerald-500/40" },
  4:  { bar: "bg-violet-500",  soft: "bg-violet-500/10",  text: "text-violet-400", label: "border-violet-500/40" },
  5:  { bar: "bg-amber-500",   soft: "bg-amber-500/10",   text: "text-amber-400",  label: "border-amber-500/40" },
  6:  { bar: "bg-pink-500",    soft: "bg-pink-500/10",    text: "text-pink-400",   label: "border-pink-500/40" },
  7:  { bar: "bg-cyan-500",    soft: "bg-cyan-500/10",    text: "text-cyan-400",   label: "border-cyan-500/40" },
  8:  { bar: "bg-orange-500",  soft: "bg-orange-500/10",  text: "text-orange-400", label: "border-orange-500/40" },
  9:  { bar: "bg-lime-500",    soft: "bg-lime-500/10",    text: "text-lime-400",   label: "border-lime-500/40" },
  10: { bar: "bg-fuchsia-500", soft: "bg-fuchsia-500/10", text: "text-fuchsia-400",label: "border-fuchsia-500/40" },
  11: { bar: "bg-indigo-500",  soft: "bg-indigo-500/10",  text: "text-indigo-400", label: "border-indigo-500/40" },
  12: { bar: "bg-red-500",     soft: "bg-red-500/10",     text: "text-red-400",    label: "border-red-500/40" },
};

/** Parse "monthly_DD[_dur][_end:YYYY-MM-DD]" */
function parseRecurringType(type: string | null) {
  if (!type) return { refDay: null as number | null, endDate: null as string | null, durationMonths: null as number | null };
  const endMatch = type.match(/_end:(\d{4}-\d{2}-\d{2})/);
  const cleaned = type.replace(/_end:\d{4}-\d{2}-\d{2}/, "");
  const m = cleaned.match(/^monthly_(\d+)(?:_(.+))?$/);
  if (!m) return { refDay: null, endDate: endMatch?.[1] ?? null, durationMonths: null };
  const refDay = parseInt(m[1]);
  const dur = m[2] ?? "indef";
  let durationMonths: number | null = null;
  if (dur === "indef") durationMonths = null;
  else {
    const mm = dur.match(/^(\d+)m$/);
    const yy = dur.match(/^(\d+)y$/);
    if (mm) durationMonths = parseInt(mm[1]);
    else if (yy) durationMonths = parseInt(yy[1]) * 12;
  }
  return { refDay, endDate: endMatch?.[1] ?? null, durationMonths };
}

/**
 * Projeta uma transação recorrente para o mês atual quando ainda não há
 * uma instância materializada nele. Retorna um item "virtual" (id sintético).
 */
function projectRecurringForMonth(tx: any, year: number, month1: number) {
  const { refDay, endDate, durationMonths } = parseRecurringType(tx.recurring_type);
  if (!refDay) return null;
  const baseDate = new Date(tx.date);
  const target = new Date(year, month1 - 1, Math.min(refDay, new Date(year, month1, 0).getDate()));
  // não projetar antes do início
  if (isBefore(target, baseDate) && !isSameMonth(target, baseDate)) return null;
  // expirou
  if (endDate) {
    const end = new Date(endDate);
    if (isAfter(target, end)) return null;
  }
  if (durationMonths) {
    const end = addMonths(baseDate, durationMonths);
    if (isAfter(target, end)) return null;
  }
  // se já é o próprio mês original, não projeta
  if (isSameMonth(target, baseDate)) return null;
  return {
    ...tx,
    id: `${tx.id}__proj__${year}-${month1}`,
    date: format(target, "yyyy-MM-dd"),
    _projected: true,
    _sourceId: tx.id,
  };
}

interface Props {
  transactions: any[];
  accounts?: any[];
  onEdit: (tx: any) => void;
  onDelete: (id: string) => void;
  onToggleRecurring: (tx: any) => void;
}

/**
 * Lista de transações agrupada hierarquicamente por Ano → Mês.
 *
 * Regras-chave:
 * - Ano e mês atuais: expandidos por padrão.
 * - Anos passados: colapsados; ao expandir, mostra os 12 meses (com totais).
 * - Meses passados dentro do ano corrente: também colapsados por padrão.
 * - Recorrentes mensais aparecem virtualmente no mês corrente (com tag "Projetada").
 * - Cada mês tem cor própria para localização visual rápida.
 */
export default function TransactionListGrouped({
  transactions, accounts, onEdit, onDelete, onToggleRecurring,
}: Props) {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;

  /** Agrupamento por ano e mês com projeção de recorrentes. */
  const grouped = useMemo(() => {
    const all: any[] = [...(transactions ?? [])];

    // Projetar recorrentes para o mês atual quando não houver instância
    const recurring = (transactions ?? []).filter((t) => t.is_recurring);
    const hasInCurMonth = (sourceId: string) =>
      all.some((t) => t.id === sourceId && new Date(t.date).getFullYear() === curYear && new Date(t.date).getMonth() + 1 === curMonth);

    for (const r of recurring) {
      if (hasInCurMonth(r.id)) continue;
      const proj = projectRecurringForMonth(r, curYear, curMonth);
      if (proj) all.push(proj);
    }

    type MonthBucket = { month: number; key: string; label: string; transactions: any[]; income: number; expense: number };
    type YearBucket = { year: number; months: Map<number, MonthBucket>; income: number; expense: number };
    const years = new Map<number, YearBucket>();

    for (const t of all) {
      const d = new Date(t.date);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const yearBucket = years.get(y) ?? { year: y, months: new Map(), income: 0, expense: 0 };
      const key = `${y}-${String(m).padStart(2, "0")}`;
      const monthBucket = yearBucket.months.get(m) ?? {
        month: m, key,
        label: d.toLocaleDateString("pt-BR", { month: "long" }),
        transactions: [], income: 0, expense: 0,
      };
      monthBucket.transactions.push(t);
      const amt = Number(t.amount);
      if (t.type === "income") { monthBucket.income += amt; yearBucket.income += amt; }
      else { monthBucket.expense += amt; yearBucket.expense += amt; }
      yearBucket.months.set(m, monthBucket);
      years.set(y, yearBucket);
    }

    // Ordena
    const yearArr = Array.from(years.values()).sort((a, b) => b.year - a.year);
    yearArr.forEach((yb) => {
      yb.months = new Map(Array.from(yb.months.values()).sort((a, b) => b.month - a.month).map((m) => [m.month, m]));
      yb.months.forEach((mb) =>
        mb.transactions.sort((a, b) => (a.date < b.date ? 1 : -1)),
      );
    });
    return yearArr;
  }, [transactions, curYear, curMonth]);

  // Estado de expansão: por padrão só ano atual e mês atual estão abertos
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set([curYear]));
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set([`${curYear}-${String(curMonth).padStart(2, "0")}`]));

  const toggleYear = (y: number) =>
    setExpandedYears((s) => { const n = new Set(s); n.has(y) ? n.delete(y) : n.add(y); return n; });
  const toggleMonth = (k: string) =>
    setExpandedMonths((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });

  if (grouped.length === 0) {
    return <p className="text-center text-sm text-muted-foreground py-8">Nenhuma transação encontrada</p>;
  }

  return (
    <div className="space-y-3">
      {grouped.map((yb) => {
        const isYearOpen = expandedYears.has(yb.year);
        const isCurrentYear = yb.year === curYear;
        const balance = yb.income - yb.expense;

        return (
          <div key={yb.year} className="rounded-lg border border-border overflow-hidden bg-card">
            {/* Header do ano */}
            <button
              onClick={() => toggleYear(yb.year)}
              className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                isCurrentYear ? "bg-primary/5 hover:bg-primary/10" : "bg-secondary/40 hover:bg-secondary/60"
              }`}
            >
              {isYearOpen ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
              <span className="text-base font-bold text-foreground tabular-nums">{yb.year}</span>
              {isCurrentYear && <Badge variant="outline" className="text-[9px] border-primary/40 text-primary">Ano atual</Badge>}
              <div className="ml-auto flex items-center gap-3 text-xs">
                <span className="text-emerald-400 font-medium tabular-nums">+{fmt(yb.income)}</span>
                <span className="text-red-400 font-medium tabular-nums">-{fmt(yb.expense)}</span>
                <span className={`font-bold tabular-nums ${balance >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  = {fmt(balance)}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {Array.from(yb.months.values()).reduce((s, m) => s + m.transactions.length, 0)} lanç.
                </span>
              </div>
            </button>

            {/* Meses */}
            {isYearOpen && (
              <div className="divide-y divide-border">
                {Array.from(yb.months.values()).map((mb) => {
                  const isMonthOpen = expandedMonths.has(mb.key);
                  const isCurMonth = isCurrentYear && mb.month === curMonth;
                  const c = MONTH_COLORS[mb.month];
                  const monthBalance = mb.income - mb.expense;

                  return (
                    <div key={mb.key} className={`border-l-4 ${c.bar.replace("bg-", "border-l-")}`}>
                      <button
                        onClick={() => toggleMonth(mb.key)}
                        className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors ${c.soft} hover:brightness-110`}
                      >
                        {isMonthOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                        <span className={`text-sm font-semibold capitalize ${c.text}`}>{mb.label} {yb.year}</span>
                        {isCurMonth && <Badge variant="outline" className="text-[9px] border-primary/50 text-primary">Mês atual</Badge>}
                        <div className="hidden md:flex" onClick={(e) => e.stopPropagation()}>
                          <MedalsRibbon transactions={mb.transactions} year={yb.year} month={mb.month} monthLabel={`${mb.label} ${yb.year}`} />
                        </div>
                        <div className="ml-auto flex items-center gap-2 text-[11px]">
                          <span className="text-emerald-400 tabular-nums">+{fmt(mb.income)}</span>
                          <span className="text-red-400 tabular-nums">-{fmt(mb.expense)}</span>
                          <span className={`font-bold tabular-nums ${monthBalance >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            = {fmt(monthBalance)}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{mb.transactions.length}</span>
                        </div>
                      </button>

                      {isMonthOpen && (() => {
                        // Agrupar transações do mês por conta bancária
                        type AccountBucket = { id: string; name: string; color: string; txs: any[]; income: number; expense: number };
                        const accBuckets = new Map<string, AccountBucket>();
                        const NO_ACC_KEY = "__no_account__";
                        for (const t of mb.transactions) {
                          const accId = t.bank_account_id || NO_ACC_KEY;
                          const acc = accounts?.find((a) => a.id === t.bank_account_id);
                          const bucket = accBuckets.get(accId) ?? {
                            id: accId,
                            name: acc?.name || "Sem conta",
                            color: acc?.color || "#6b7280",
                            txs: [], income: 0, expense: 0,
                          };
                          bucket.txs.push(t);
                          const amt = Number(t.amount);
                          if (t.type === "income") bucket.income += amt;
                          else bucket.expense += amt;
                          accBuckets.set(accId, bucket);
                        }
                        // Ordenar: contas reais primeiro (alfabético), "Sem conta" no fim
                        const accArr = Array.from(accBuckets.values()).sort((a, b) => {
                          if (a.id === NO_ACC_KEY) return 1;
                          if (b.id === NO_ACC_KEY) return -1;
                          return a.name.localeCompare(b.name);
                        });

                        return (
                          <div className="px-2 py-2 space-y-3">
                            {accArr.map((ab) => {
                              const accBalance = ab.income - ab.expense;
                              return (
                                <div key={ab.id} className="rounded-md border border-border/60 bg-secondary/20 overflow-hidden">
                                  {/* Header da conta */}
                                  <div className="flex items-center gap-2 px-2.5 py-1.5 bg-secondary/40 border-b border-border/60">
                                    <Wallet className="w-3 h-3 shrink-0" style={{ color: ab.color }} />
                                    <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ab.color }} />
                                    <span className="text-[11px] font-semibold text-foreground truncate">{ab.name}</span>
                                    <div className="ml-auto flex items-center gap-2 text-[10px]">
                                      <span className="text-emerald-400 tabular-nums">+{fmt(ab.income)}</span>
                                      <span className="text-red-400 tabular-nums">-{fmt(ab.expense)}</span>
                                      <span className={`font-bold tabular-nums ${accBalance >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                                        = {fmt(accBalance)}
                                      </span>
                                      <span className="text-[9px] text-muted-foreground">{ab.txs.length}</span>
                                    </div>
                                  </div>

                                  {/* Transações da conta */}
                                  <div className="space-y-1 p-1.5">
                                    {ab.txs.map((t: any) => {
                                      const today = new Date();
                                      today.setHours(0, 0, 0, 0);
                                      const dueDate = t.due_date ? new Date(t.due_date + "T12:00:00") : null;
                                      const paymentDate = new Date(t.date + "T12:00:00");
                                      const isExpense = t.type === "expense";
                                      const wasPaidLate = isExpense && dueDate && !t._projected && paymentDate > dueDate;
                                      const isOverduePending = isExpense && dueDate && t._projected && dueDate < today;
                                      const overdue = wasPaidLate || isOverduePending;

                                      return (
                                        <div
                                          key={t.id}
                                          className={`flex items-center gap-2 p-2 rounded-md border bg-card hover:bg-secondary/30 transition-colors border-l-4 ${
                                            overdue ? "border-red-500 bg-red-500/5 ring-1 ring-red-500/30" : c.label
                                          }`}
                                        >
                                          <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                                            t.type === "income" ? "bg-emerald-500/10" : "bg-red-500/10"
                                          }`}>
                                            {t.type === "income"
                                              ? <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-500" />
                                              : <ArrowDownCircle className="w-3.5 h-3.5 text-red-500" />}
                                          </div>

                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className={`text-xs font-medium truncate ${overdue ? "text-red-400" : "text-foreground"}`}>{cleanLabel(t.description)}</span>
                                              {overdue && (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Badge variant="outline" className="text-[9px] py-0 border-red-500/60 bg-red-500/15 text-red-400 gap-0.5 cursor-help font-bold">
                                                        <AlertTriangle className="w-2.5 h-2.5" />
                                                        {wasPaidLate ? "Paga em atraso" : "Vencida"}
                                                      </Badge>
                                                    </TooltipTrigger>
                                                    <TooltipContent className="text-xs max-w-[260px]">
                                                      {wasPaidLate
                                                        ? `Vencimento: ${format(dueDate!, "dd/MM/yy", { locale: ptBR })} — paga em ${format(paymentDate, "dd/MM/yy", { locale: ptBR })}`
                                                        : `Despesa não paga. Venceu em ${format(dueDate!, "dd/MM/yy", { locale: ptBR })}`}
                                                    </TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              )}
                                              {t._projected && (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Badge variant="outline" className="text-[9px] py-0 border-violet-500/40 text-violet-400 gap-0.5 cursor-help">
                                                        <Sparkles className="w-2.5 h-2.5" /> Projetada
                                                      </Badge>
                                                    </TooltipTrigger>
                                                    <TooltipContent className="text-xs max-w-[240px]">
                                                      Projeção da recorrente original. Será materializada quando você confirmar/editar.
                                                    </TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              )}
                                              {t.is_recurring && !t._projected && (
                                                <Badge variant="outline" className="text-[9px] py-0 border-primary/40 text-primary gap-0.5">
                                                  <RefreshCw className="w-2.5 h-2.5" /> Recorrente
                                                </Badge>
                                              )}
                                              {t.is_virtual && (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Badge variant="outline" className="text-[9px] py-0 border-amber-500/50 text-amber-400 gap-0.5 cursor-help">
                                                        <EyeOff className="w-2.5 h-2.5" /> Virtual
                                                      </Badge>
                                                    </TooltipTrigger>
                                                    <TooltipContent className="text-xs max-w-[260px]">
                                                      Despesa prevista no cartão. Não impacta o saldo até o pagamento da fatura.
                                                    </TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              )}
                                              {t.linked_bill_id && (
                                                <Badge variant="outline" className="text-[9px] py-0 border-cyan-500/40 text-cyan-400 gap-0.5">
                                                  <Link2 className="w-2.5 h-2.5" /> Vinculada
                                                </Badge>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                                              <CalendarClock className="w-2.5 h-2.5" />
                                              <span>{isExpense && dueDate ? "Pago" : ""} {format(paymentDate, "dd/MM/yy", { locale: ptBR })}</span>
                                              {dueDate && (
                                                <span className={`flex items-center gap-0.5 ${overdue ? "text-red-400 font-semibold" : "text-amber-400/80"}`}>
                                                  · vence {format(dueDate, "dd/MM/yy", { locale: ptBR })}
                                                </span>
                                              )}
                                              {t.categories?.name && <span>· {t.categories.name}</span>}
                                            </div>
                                          </div>

                                          <span className={`text-xs font-bold tabular-nums shrink-0 ${
                                            t.type === "income" ? "text-emerald-400" : "text-red-400"
                                          }`}>
                                            {t.type === "income" ? "+" : "-"}{fmt(Number(t.amount))}
                                          </span>

                                          <div className="flex items-center gap-0.5 shrink-0">
                                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onEdit(t)} title={t._projected ? "Materializar e editar" : "Editar"}>
                                              <Pencil className="w-3 h-3" />
                                            </Button>
                                            {!t._projected && (
                                              <Button size="icon" variant="ghost" className="h-6 w-6"
                                                onClick={() => onToggleRecurring(t)}
                                                title={t.is_recurring ? "Remover recorrência" : "Marcar como recorrente"}>
                                                <RefreshCw className={`w-3 h-3 ${t.is_recurring ? "text-primary" : ""}`} />
                                              </Button>
                                            )}
                                            <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive"
                                              onClick={() => onDelete(t._projected ? t._sourceId : t.id)}
                                              title={t._projected ? "Excluir recorrência (origem)" : "Excluir"}>
                                              <Trash2 className="w-3 h-3" />
                                            </Button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
