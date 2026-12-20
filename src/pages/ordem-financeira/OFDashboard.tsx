import { useMemo, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet, ArrowUpRight, ArrowDownRight, PiggyBank, BarChart3, TrendingDown,
  CreditCard, Target, TrendingUp, Flame, FileText, Landmark, ClipboardCheck, AlertCircle,
} from "lucide-react";
import { format, isBefore, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTransactions } from "@/hooks/useTransactions";
import { useInvestments } from "@/hooks/useInvestments";
import { useDividends } from "@/hooks/useDividends";
import { useGoals } from "@/hooks/useGoals";
import { useInstallments, getInstallmentProgress } from "@/hooks/useInstallments";
import { useCardInvoices } from "@/hooks/useCardInvoices";
import { useAssets } from "@/hooks/useAssets";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import { useBillsChecklist } from "@/hooks/useBillsChecklist";
import { supabase } from "@/integrations/supabase/client";
import { RytenbandLessons } from "@/components/RytenbandLessons";

const COLORS = [
  "hsl(var(--primary))", "hsl(var(--module-finance))", "hsl(var(--module-tax))",
  "hsl(var(--module-liquidity))", "hsl(var(--module-pension))", "hsl(var(--module-acquisition))",
  "hsl(var(--module-reports))", "hsl(142 76% 36%)", "hsl(280 65% 60%)", "hsl(30 80% 55%)",
];

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

const SPENDING_LABELS: Record<string, string> = {
  gasto_combustivel: "Combustível",
  gasto_energia: "Energia",
  gasto_habitacao: "Habitação",
  gasto_alimentacao: "Alimentação",
  gasto_vestuario: "Vestuário",
  gasto_saude: "Saúde",
  gasto_educacao: "Educação",
  gasto_comunicacao: "Comunicação",
  gasto_outros: "Outros",
};

const OFDashboard = () => {
  const { data: transactions } = useTransactions();
  const { data: investments } = useInvestments();
  const { data: dividends } = useDividends();
  const { data: goals } = useGoals();
  const { data: installments } = useInstallments();
  const { data: cardInvoices } = useCardInvoices();
  const { data: assets } = useAssets();
  const { data: bankAccounts } = useBankAccounts();
  const { data: bills } = useBillsChecklist();
  const [spendingProfile, setSpendingProfile] = useState<Record<string, number> | null>(null);

  // Load spending profile from inflação sentida
  useEffect(() => {
    supabase.from("usuario_perfil_inflacao").select("*").maybeSingle().then(({ data }) => {
      if (data) {
        const profile: Record<string, number> = {};
        Object.keys(SPENDING_LABELS).forEach((key) => {
          const val = Number((data as any)[key]) || 0;
          if (val > 0) profile[key] = val;
        });
        if (Object.keys(profile).length > 0) setSpendingProfile(profile);
      }
    });
  }, []);

  // Transaction stats — exclui transações virtuais (despesas previstas no cartão)
  const stats = useMemo(() => {
    if (!transactions) return { totalIncome: 0, totalExpenses: 0, balance: 0 };
    const now = new Date();
    const monthly = transactions.filter((t: any) => {
      if (t.is_virtual) return false;
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const inc = monthly.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0);
    const exp = monthly.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0);
    return { totalIncome: inc, totalExpenses: exp, balance: inc - exp };
  }, [transactions]);

  // Investment stats
  const invStats = useMemo(() => {
    if (!investments) return { invested: 0, current: 0, profit: 0, count: 0 };
    const invested = investments.reduce((s: number, i: any) => s + Number(i.quantity) * Number(i.average_price), 0);
    const current = investments.reduce((s: number, i: any) => s + Number(i.quantity) * Number(i.current_price), 0);
    return { invested, current, profit: current - invested, count: investments.length };
  }, [investments]);

  // Dividend stats
  const divStats = useMemo(() => {
    if (!dividends) return { monthly: 0, yearly: 0, total: 0 };
    const now = new Date();
    const total = dividends.reduce((s: number, d: any) => s + Number(d.amount), 0);
    const yearly = dividends.filter((d: any) => new Date(d.date).getFullYear() === now.getFullYear()).reduce((s: number, d: any) => s + Number(d.amount), 0);
    const monthly = dividends.filter((d: any) => { const dt = new Date(d.date); return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear(); }).reduce((s: number, d: any) => s + Number(d.amount), 0);
    return { monthly, yearly, total };
  }, [dividends]);

  // Installment stats
  const instStats = useMemo(() => {
    if (!installments) return { active: 0, monthlyTotal: 0, totalRemaining: 0 };
    const active = installments.filter((i: any) => i.status === "active");
    const monthlyTotal = active.reduce((s: number, i: any) => s + Number(i.installment_amount), 0);
    const totalRemaining = active.reduce((s: number, i: any) => {
      const p = getInstallmentProgress(i as any);
      return s + p.remainingAmount;
    }, 0);
    return { active: active.length, monthlyTotal, totalRemaining };
  }, [installments]);

  // Card invoice stats
  const invoiceStats = useMemo(() => {
    if (!cardInvoices) return { count: 0, totalPending: 0 };
    const pending = cardInvoices.filter((i) => i.status === "pending" || i.status === "processed");
    const totalPending = pending.reduce((s, i) => s + (i.total_amount || 0), 0);
    return { count: cardInvoices.length, totalPending };
  }, [cardInvoices]);

  // Asset/patrimony stats
  const assetStats = useMemo(() => {
    if (!assets) return { count: 0, totalValue: 0 };
    const totalValue = assets.reduce((s: number, a: any) => s + Number(a.estimated_value_brl || 0), 0);
    return { count: assets.length, totalValue };
  }, [assets]);

  // Bank account stats
  const bankStats = useMemo(() => {
    if (!bankAccounts) return { count: 0, totalBRL: 0, active: 0 };
    const active = bankAccounts.filter((b) => b.active);
    const totalBRL = active
      .filter((b) => b.currency === "BRL")
      .reduce((s, b) => s + Number(b.current_balance || 0), 0);
    return { count: bankAccounts.length, active: active.length, totalBRL };
  }, [bankAccounts]);

  // Bills checklist stats (separa recorrentes vs avulsas, despesas vs receitas)
  const billsStats = useMemo(() => {
    if (!bills)
      return {
        pending: 0, overdue: 0, pendingTotal: 0, overdueTotal: 0,
        expRecurring: 0, expOneTime: 0, incRecurring: 0, incOneTime: 0, incomeTotal: 0,
        upcoming: [] as any[],
      };
    const today = startOfDay(new Date());
    const pendingItems = bills.filter((b) => b.status === "pending" || b.status === "overdue");
    const overdueItems = pendingItems.filter(
      (b) => b.due_date && isBefore(new Date(b.due_date), today),
    );
    const sum = (arr: typeof pendingItems) => arr.reduce((s, b) => s + Number(b.amount || 0), 0);
    const expenses = pendingItems.filter((b) => b.type === "expense");
    const incomes = pendingItems.filter((b) => b.type === "income");
    const expRecurring = sum(expenses.filter((b) => b.recurring));
    const expOneTime = sum(expenses.filter((b) => !b.recurring));
    const incRecurring = sum(incomes.filter((b) => b.recurring));
    const incOneTime = sum(incomes.filter((b) => !b.recurring));
    const overdueTotal = sum(overdueItems.filter((b) => b.type === "expense"));
    const upcoming = pendingItems
      .filter((b) => b.due_date)
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
      .slice(0, 5);
    return {
      pending: pendingItems.length,
      overdue: overdueItems.length,
      pendingTotal: expRecurring + expOneTime,
      overdueTotal,
      expRecurring, expOneTime,
      incRecurring, incOneTime,
      incomeTotal: incRecurring + incOneTime,
      upcoming,
    };
  }, [bills]);

  // Monthly chart data — exclui virtuais
  const monthlyData = useMemo(() => {
    if (!transactions) return [];
    const real = transactions.filter((t: any) => !t.is_virtual);
    const now = new Date();
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mt = real.filter((t: any) => { const td = new Date(t.date); return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear(); });
      result.push({
        month: format(d, "MMM", { locale: ptBR }),
        receitas: mt.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0),
        despesas: mt.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0),
      });
    }
    return result;
  }, [transactions]);

  // Spending by category from inflation profile
  const expByCategory = useMemo(() => {
    if (!spendingProfile) return [];
    return Object.entries(spendingProfile).map(([key, value]) => ({
      name: SPENDING_LABELS[key] || key,
      value,
    })).sort((a, b) => b.value - a.value);
  }, [spendingProfile]);

  const activeGoals = goals?.filter((g: any) => g.status === "active") || [];

  return (
    <ModulePageLayout title="Dashboard Financeiro" subtitle="Visão geral" icon={Wallet} colorClass="module-finance">
      <div className="space-y-4">
        {/* Main stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="bg-card border-border">
            <CardHeader className="pb-1 pt-3 px-3"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1"><ArrowUpRight className="w-3 h-3 text-green-500" />Receitas</CardTitle></CardHeader>
            <CardContent className="px-3 pb-3"><p className="text-lg font-bold text-green-500">{fmt(stats.totalIncome)}</p></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-1 pt-3 px-3"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1"><ArrowDownRight className="w-3 h-3 text-red-500" />Despesas</CardTitle></CardHeader>
            <CardContent className="px-3 pb-3"><p className="text-lg font-bold text-red-500">{fmt(stats.totalExpenses)}</p></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-1 pt-3 px-3"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1"><Wallet className="w-3 h-3" />Saldo</CardTitle></CardHeader>
            <CardContent className="px-3 pb-3"><p className={`text-lg font-bold ${stats.balance >= 0 ? "text-green-500" : "text-red-500"}`}>{fmt(stats.balance)}</p></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-1 pt-3 px-3"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1"><PiggyBank className="w-3 h-3" />Patrimônio</CardTitle></CardHeader>
            <CardContent className="px-3 pb-3">
              <p className="text-lg font-bold text-primary">{fmt(invStats.current + assetStats.totalValue)}</p>
              <p className="text-[10px] text-muted-foreground">{invStats.count} invest. + {assetStats.count} bens</p>
            </CardContent>
          </Card>
        </div>

        {/* Secondary stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Dividends */}
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1"><TrendingUp className="w-3 h-3 text-primary" /><span className="text-xs text-muted-foreground">Dividendos</span></div>
              <p className="text-sm font-bold text-primary">{fmt(divStats.monthly)}<span className="text-[10px] text-muted-foreground font-normal"> /mês</span></p>
              <p className="text-[10px] text-muted-foreground">{fmt(divStats.yearly)} no ano</p>
            </CardContent>
          </Card>
          {/* Installments */}
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1"><CreditCard className="w-3 h-3 text-primary" /><span className="text-xs text-muted-foreground">Parcelamentos</span></div>
              <p className="text-sm font-bold text-primary">{fmt(instStats.monthlyTotal)}<span className="text-[10px] text-muted-foreground font-normal"> /mês</span></p>
              <p className="text-[10px] text-muted-foreground">{instStats.active} ativos · {fmt(instStats.totalRemaining)} restante</p>
            </CardContent>
          </Card>
          {/* Card invoices */}
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1"><FileText className="w-3 h-3 text-primary" /><span className="text-xs text-muted-foreground">Faturas</span></div>
              <p className="text-sm font-bold text-primary">{fmt(invoiceStats.totalPending)}</p>
              <p className="text-[10px] text-muted-foreground">{invoiceStats.count} faturas importadas</p>
            </CardContent>
          </Card>
          {/* Goals */}
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1"><Target className="w-3 h-3 text-primary" /><span className="text-xs text-muted-foreground">Metas</span></div>
              <p className="text-sm font-bold text-primary">{activeGoals.length} ativas</p>
              {activeGoals.length > 0 && (
                <p className="text-[10px] text-muted-foreground truncate">{(activeGoals[0] as any).name}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bank accounts + Checklist row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="bg-card border-border md:col-span-1">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Landmark className="w-3 h-3 text-primary" />
                <span className="text-xs text-muted-foreground">Saldo em contas (BRL)</span>
              </div>
              <p className="text-base font-bold text-primary">{fmt(bankStats.totalBRL)}</p>
              <p className="text-[10px] text-muted-foreground">
                {bankStats.active} de {bankStats.count} contas ativas
              </p>
              {bankAccounts && bankAccounts.length > 0 && (
                <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
                  {bankAccounts.filter((b) => b.active).slice(0, 4).map((b) => (
                    <div key={b.id} className="flex items-center justify-between text-[11px] gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: b.color || "hsl(var(--primary))" }}
                        />
                        <span className="text-foreground truncate">{b.name}</span>
                      </div>
                      <span className="text-muted-foreground shrink-0 font-mono">
                        {fmt(Number(b.current_balance || 0))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4" />
                Checklist de contas
                {billsStats.overdue > 0 && (
                  <Badge variant="destructive" className="text-[10px] gap-1">
                    <AlertCircle className="w-3 h-3" /> {billsStats.overdue} em atraso
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A pagar — recorrentes</p>
                  <p className="text-sm font-bold text-red-500">{fmt(billsStats.expRecurring)}</p>
                  <p className="text-[10px] text-muted-foreground">mensais</p>
                </div>
                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A pagar — avulsas</p>
                  <p className="text-sm font-bold text-red-500">{fmt(billsStats.expOneTime)}</p>
                  <p className="text-[10px] text-muted-foreground">uma vez</p>
                </div>
                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A pagar — total</p>
                  <p className="text-sm font-bold text-foreground">{fmt(billsStats.pendingTotal)}</p>
                  <p className="text-[10px] text-muted-foreground">{billsStats.pending} itens</p>
                </div>

                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A receber — recorrentes</p>
                  <p className="text-sm font-bold text-green-500">{fmt(billsStats.incRecurring)}</p>
                  <p className="text-[10px] text-muted-foreground">mensais</p>
                </div>
                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A receber — avulsas</p>
                  <p className="text-sm font-bold text-green-500">{fmt(billsStats.incOneTime)}</p>
                  <p className="text-[10px] text-muted-foreground">uma vez</p>
                </div>
                <div className="rounded-md border border-border p-2">
                  <p className="text-[10px] text-muted-foreground uppercase">A receber — total</p>
                  <p className="text-sm font-bold text-green-500">{fmt(billsStats.incomeTotal)}</p>
                  <p className="text-[10px] text-muted-foreground">previstos</p>
                </div>

                {billsStats.overdueTotal > 0 && (
                  <div className="col-span-2 md:col-span-3 rounded-md border border-destructive/40 bg-destructive/5 p-2 flex items-center justify-between">
                    <span className="text-[11px] text-destructive font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Vencidos
                    </span>
                    <span className="text-sm font-bold text-destructive">{fmt(billsStats.overdueTotal)}</span>
                    <span className="text-[10px] text-muted-foreground">{billsStats.overdue} itens</span>
                  </div>
                )}
              </div>
              {billsStats.upcoming.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Próximos vencimentos</p>
                  {billsStats.upcoming.map((b: any) => {
                    const overdue = b.due_date && isBefore(new Date(b.due_date), startOfDay(new Date()));
                    return (
                      <div key={b.id} className="flex items-center justify-between text-xs gap-2 border-b border-border/50 pb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${overdue ? "bg-destructive" : b.type === "income" ? "bg-green-500" : "bg-amber-500"}`} />
                          <span className="text-foreground truncate">{b.title}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[10px] ${overdue ? "text-destructive font-semibold" : "text-muted-foreground"}`}>
                            {format(new Date(b.due_date), "dd/MM", { locale: ptBR })}
                          </span>
                          <span className={`font-mono text-[11px] ${b.type === "income" ? "text-green-500" : "text-foreground"}`}>
                            {fmt(Number(b.amount || 0))}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-2">Nenhum item pendente no checklist</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Revenue vs Expenses chart */}
          {monthlyData.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Receitas vs Despesas</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Area type="monotone" dataKey="receitas" stroke="#10b981" fill="#10b981" fillOpacity={0.3} name="Receitas" />
                      <Area type="monotone" dataKey="despesas" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} name="Despesas" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Spending by category from inflation profile */}
          {expByCategory.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingDown className="w-4 h-4" />Despesas por Categoria
                  <span className="text-[10px] text-muted-foreground font-normal ml-auto flex items-center gap-1"><Flame className="w-3 h-3" />Perfil Inflação</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expByCategory} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {expByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Active Goals progress */}
        {activeGoals.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Target className="w-4 h-4" />Metas Ativas</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {activeGoals.slice(0, 4).map((g: any) => {
                const pct = (Number(g.current_amount) / Number(g.target_amount)) * 100;
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs"><span className="font-medium text-foreground">{g.name}</span><span className="text-muted-foreground">{fmt(Number(g.current_amount))} / {fmt(Number(g.target_amount))}</span></div>
                    <div className="w-full bg-secondary rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        <RytenbandLessons
          collapsedByDefault
          defaultCategories={["investimentos", "vida"]}
          title="Princípios de Rytenband para suas finanças"
          subtitle="Lições aplicadas ao seu dia financeiro: dívida, plano e disciplina."
          highlight={[
            { id: 29, reason: "Dívida drena liberdade — controle parcelamentos e cartões antes de buscar retorno." },
            { id: 33, reason: "Defina entrada, manutenção e saída de cada gasto e investimento — evite improviso." },
            { id: 30, reason: "Reavalie sua carteira como se fosse o primeiro dia, sem apego ao que decidiu antes." },
            { id: 11, reason: "Equilibre ganância e medo — o dinheiro deve servir à sua liberdade." },
          ]}
        />
      </div>
    </ModulePageLayout>
  );
};

export default OFDashboard;
