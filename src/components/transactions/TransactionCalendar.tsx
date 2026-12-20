import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay } from "date-fns";
import { ptBR, enUS, es, fr, it, zhCN, ja } from "date-fns/locale";
import { ChevronLeft, ChevronRight, ArrowUpCircle, ArrowDownCircle, RefreshCw } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

interface RecurringInfo {
  refDay: number | null;
  duration: string | null;
  endDate: string | null;
}

function parseRecurringType(recurringType: string | null): RecurringInfo {
  if (!recurringType) return { refDay: null, duration: null, endDate: null };

  // Extract end date if present
  let endDate: string | null = null;
  const endMatch = recurringType.match(/_end:(\d{4}-\d{2}-\d{2})/);
  if (endMatch) endDate = endMatch[1];

  const match = recurringType.replace(/_end:\d{4}-\d{2}-\d{2}/, "").match(/^monthly_(\d+)(?:_(.+))?$/);
  if (!match) return { refDay: null, duration: null, endDate };

  return { refDay: parseInt(match[1]), duration: match[2] || "indef", endDate };
}

function getDurationMonths(duration: string | null): number | null {
  if (!duration || duration === "indef") return null;
  const mMatch = duration.match(/^(\d+)m$/);
  if (mMatch) return parseInt(mMatch[1]);
  const yMatch = duration.match(/^(\d+)y$/);
  if (yMatch) return parseInt(yMatch[1]) * 12;
  return null;
}

export interface VirtualTransaction {
  id: string;
  description: string;
  amount: number;
  type: string;
  date: string;
  is_recurring: boolean;
  recurring_type: string | null;
  isVirtual: boolean;
  originalId?: string;
  categories?: { name: string } | null;
  family_members?: { name: string } | null;
  notes?: string | null;
}

interface TransactionCalendarProps {
  transactions: any[];
  onDelete?: (id: string) => void;
  onToggleRecurring?: (tx: any) => void;
}

export function generateRecurringEntries(transactions: any[], viewMonth: Date): VirtualTransaction[] {
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const viewYear = viewMonth.getFullYear();
  const viewMonthNum = viewMonth.getMonth() + 1;

  const result: VirtualTransaction[] = [];

  for (const tx of transactions) {
    const txDate = new Date(tx.date);
    const txKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, "0")}`;
    const viewKey = `${viewYear}-${String(viewMonthNum).padStart(2, "0")}`;

    // Original transaction belongs to this month
    if (txKey === viewKey) {
      result.push({ ...tx, isVirtual: false });
      continue;
    }

    // For recurring transactions, generate virtual entries
    if (tx.is_recurring && tx.recurring_type) {
      const parsed = parseRecurringType(tx.recurring_type);
      if (!parsed.refDay) continue;

      const txStartDate = new Date(tx.date);
      // Only generate for months after the original transaction
      if (viewMonth < startOfMonth(txStartDate)) continue;

      // Check end date
      if (parsed.endDate) {
        const end = new Date(parsed.endDate + "T00:00:00");
        if (viewMonth > startOfMonth(end)) continue;
      }

      // Check duration
      const maxMonths = getDurationMonths(parsed.duration);
      if (maxMonths !== null) {
        const monthsDiff = (viewYear - txStartDate.getFullYear()) * 12 + (viewMonthNum - (txStartDate.getMonth() + 1));
        if (monthsDiff > maxMonths) continue;
      }

      // Generate virtual entry for this month
      const maxDay = new Date(viewYear, viewMonthNum, 0).getDate();
      const day = Math.min(parsed.refDay, maxDay);
      const virtualDate = `${viewYear}-${String(viewMonthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      result.push({
        id: `${tx.id}_virtual_${viewKey}`,
        description: tx.description,
        amount: Number(tx.amount),
        type: tx.type,
        date: virtualDate,
        is_recurring: true,
        recurring_type: tx.recurring_type,
        isVirtual: true,
        originalId: tx.id,
        categories: tx.categories,
        family_members: tx.family_members,
        notes: tx.notes,
      });
    }
  }

  return result;
}

const DATE_LOCALES: Record<string, any> = { pt: ptBR, en: enUS, es, fr, it, zh: zhCN, ja };

export const TransactionCalendar = ({ transactions, onDelete, onToggleRecurring }: TransactionCalendarProps) => {
  const { t, language } = useLanguage();
  const locale = DATE_LOCALES[language] || ptBR;
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const allEntries = useMemo(() => {
    return generateRecurringEntries(transactions || [], currentMonth);
  }, [transactions, currentMonth]);

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const startDow = getDay(startOfMonth(currentMonth));

  const monthIncome = allEntries.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpense = allEntries.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  const dayNames = [t('cal.sun'), t('cal.mon'), t('cal.tue'), t('cal.wed'), t('cal.thu'), t('cal.fri'), t('cal.sat')];

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="text-center">
          <h3 className="text-sm font-semibold capitalize">
            {format(currentMonth, "MMMM yyyy", { locale })}
          </h3>
          <div className="flex items-center gap-3 text-xs justify-center mt-0.5">
            <span className="text-green-500 font-medium">+{fmt(monthIncome)}</span>
            <span className="text-red-500 font-medium">-{fmt(monthExpense)}</span>
            <span className={cn("font-bold", monthIncome - monthExpense >= 0 ? "text-green-500" : "text-red-500")}>
              = {fmt(monthIncome - monthExpense)}
            </span>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
        {/* Day names */}
        {dayNames.map(d => (
          <div key={d} className="bg-secondary p-1.5 text-center text-[10px] font-medium text-muted-foreground">
            {d}
          </div>
        ))}

        {/* Empty cells before month starts */}
        {Array.from({ length: startDow }).map((_, i) => (
          <div key={`empty-${i}`} className="bg-card/50 min-h-[70px] p-1" />
        ))}

        {/* Day cells */}
        {days.map(day => {
          const dayStr = format(day, "yyyy-MM-dd");
          const dayTxs = allEntries.filter(t => t.date === dayStr);
          const dayIncome = dayTxs.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
          const dayExpense = dayTxs.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={dayStr}
              className={cn(
                "bg-card min-h-[70px] p-1 relative transition-colors",
                isToday && "ring-1 ring-primary/50",
                dayTxs.length > 0 && "hover:bg-accent/30"
              )}
            >
              <span className={cn(
                "text-[10px] font-medium",
                isToday ? "text-primary font-bold" : "text-muted-foreground"
              )}>
                {format(day, "d")}
              </span>

              {dayTxs.length > 0 && (
                <div className="mt-0.5 space-y-0.5">
                  {dayTxs.slice(0, 3).map(tx => (
                    <TooltipProvider key={tx.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className={cn(
                            "flex items-center gap-0.5 rounded px-0.5 py-px text-[9px] truncate cursor-default",
                            tx.type === "income" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500",
                            tx.isVirtual && "opacity-70 border border-dashed border-current/30"
                          )}>
                            {tx.is_recurring && <RefreshCw className="w-2 h-2 shrink-0" />}
                            <span className="truncate">{tx.description}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[200px]">
                          <p className="font-medium">{tx.description}</p>
                          <p>{tx.type === "income" ? "+" : "-"}{fmt(Number(tx.amount))}</p>
                          {tx.isVirtual && <p className="text-muted-foreground italic">{t('tx.projectedRecurrence')}</p>}
                          {tx.categories?.name && <p>Cat: {tx.categories.name}</p>}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                  {dayTxs.length > 3 && (
                    <span className="text-[8px] text-muted-foreground">+{dayTxs.length - 3} {t('tx.more')}</span>
                  )}
                </div>
              )}

              {/* Summary dots */}
              {dayTxs.length > 0 && (
                <div className="absolute bottom-0.5 right-0.5 flex gap-0.5">
                  {dayIncome > 0 && <div className="w-1.5 h-1.5 rounded-full bg-green-500" />}
                  {dayExpense > 0 && <div className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Day detail list below */}
      {allEntries.length > 0 && (
        <div className="space-y-1 mt-2">
          <h4 className="text-xs font-semibold text-muted-foreground mb-1">
            {t('tx.allTransactionsOf')} {format(currentMonth, "MMMM", { locale })}
          </h4>
          {allEntries
            .sort((a, b) => a.date.localeCompare(b.date))
            .map(tx => (
              <div key={tx.id} className={cn(
                "flex items-center gap-2 p-2 rounded-lg text-xs",
                tx.isVirtual ? "bg-secondary/30 border border-dashed border-border" : "bg-card border border-border"
              )}>
                <div className={cn("w-6 h-6 rounded flex items-center justify-center shrink-0",
                  tx.type === "income" ? "bg-green-500/10" : "bg-red-500/10"
                )}>
                  {tx.type === "income"
                    ? <ArrowUpCircle className="w-3 h-3 text-green-500" />
                    : <ArrowDownCircle className="w-3 h-3 text-red-500" />}
                </div>
                <span className="text-muted-foreground w-12 shrink-0">{format(new Date(tx.date), "dd/MM")}</span>
                <span className="flex-1 truncate text-foreground">{tx.description}</span>
                {tx.is_recurring && (
                  <Badge variant="outline" className="text-[8px] py-0 gap-0.5 border-primary/30 text-primary shrink-0">
                    <RefreshCw className="w-2 h-2" />
                    {tx.isVirtual ? t('tx.projected') : t('tx.recurring')}
                  </Badge>
                )}
                <span className={cn("font-mono font-medium shrink-0",
                  tx.type === "income" ? "text-green-500" : "text-red-500"
                )}>
                  {tx.type === "income" ? "+" : "-"}{fmt(Number(tx.amount))}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
