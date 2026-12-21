import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  RotateCcw,
  Info,
  Target,
  DollarSign,
  CalendarClock,
  Sparkles,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getEconomicIndices } from "@/offline/economicIndices";
import {
  DEFAULT_DIVIDEND_GOAL_CONFIG,
  DEFAULT_DIVIDEND_HOLDINGS,
  type DividendGoalConfig,
  type DividendHolding,
  loadDividendGoalConfig,
  saveDividendGoalConfig,
  simulateDividendGoal,
} from "@/lib/financial-planners";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number) => `${v.toFixed(1).replace(".", ",")}%`;

export default function OFDividendGoal() {
  const [config, setConfig] = useState<DividendGoalConfig>(DEFAULT_DIVIDEND_GOAL_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [saved, indices] = await Promise.all([loadDividendGoalConfig(), getEconomicIndices()]);
      if (!active) return;
      setConfig((prev) => ({
        ...prev,
        ...saved,
        usdBrlRate: saved.usdBrlRate || indices.usdBrl,
      }));
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      void saveDividendGoalConfig(config);
    }, 250);
    return () => clearTimeout(t);
  }, [config, loaded]);

  const sim = useMemo(() => simulateDividendGoal(config), [config]);

  const updateNumber = <K extends keyof DividendGoalConfig>(key: K, raw: string) => {
    const val = Number(raw.replace(",", "."));
    setConfig((prev) => ({ ...prev, [key]: Number.isFinite(val) ? val : 0 }));
  };

  const updateHolding = (ticker: string, field: keyof DividendHolding, raw: string) => {
    const val = Number(raw.replace(",", "."));
    setConfig((prev) => ({
      ...prev,
      holdings: prev.holdings.map((h) =>
        h.ticker === ticker ? { ...h, [field]: Number.isFinite(val) ? Math.max(0, val) : 0 } : h,
      ),
    }));
  };

  const handleReset = () => {
    const fresh: DividendGoalConfig = {
      ...DEFAULT_DIVIDEND_GOAL_CONFIG,
      holdings: DEFAULT_DIVIDEND_HOLDINGS.map((h) => ({ ...h })),
    };
    setConfig(fresh);
    void saveDividendGoalConfig(fresh);
    toast.success("Premissas padrão restauradas.");
  };

  const chartData = useMemo(() => {
    // Amostra no máximo ~36 pontos para manter o gráfico limpo em telas menores
    const step = Math.max(1, Math.ceil(sim.series.length / 36));
    return sim.series
      .filter((_, idx) => idx % step === 0 || idx === sim.series.length - 1)
      .map((p) => ({
        label: p.dateLabel,
        liquido: Number(p.netMonthlyUsd.toFixed(2)),
        bruto: Number(p.grossMonthlyUsd.toFixed(2)),
      }));
  }, [sim.series]);

  const progressClamped = Math.min(100, Math.max(0, sim.current.progressPct));
  const jepqSplitPct = Math.max(0, 100 - config.jepiSplitPct);

  return (
    <div className="space-y-5">
      {/* Cabeçalho + aviso de premissas */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-primary shrink-0" />
              Meta US$ 2.000/mês em Dividendos
            </h2>
            <Badge variant="outline" className="text-[11px] border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
              Premissas editáveis · 100% offline
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Posições reais (15/12/2026) com aportes futuros exclusivos em <strong>JEPI</strong> e{" "}
            <strong>JEPQ</strong> + reinvestimento automático (DRIP). Cotações e yields são estimativas locais editáveis.
          </p>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleReset} className="gap-1.5 self-start sm:self-auto shrink-0">
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar padrão
        </Button>
      </div>

      {/* KPIs principais */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
            Renda mensal líquida atual
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {usd.format(sim.current.netMonthlyUsd)}
          </div>
          <div className="text-[11px] text-muted-foreground">
            ≈ {brl.format(sim.current.netMonthlyBrl)}/mês · Bruta {usd.format(sim.current.grossMonthlyUsd)} (−{config.withholdingTaxPct}% IR EUA)
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Progresso rumo à meta</span>
            <span className="font-semibold text-foreground">{pct(sim.current.progressPct)}</span>
          </div>
          <Progress value={progressClamped} className="h-2.5" />
          <div className="text-[11px] text-muted-foreground">
            Faltam <strong>{usd.format(sim.current.gapNetMonthlyUsd)}/mês</strong> líquidos para {usd.format(config.targetNetMonthlyUsd)}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-primary" />
            Data estimada da meta
          </div>
          <div className="text-2xl font-bold text-foreground">
            {sim.goalDateLabel ?? "Acima de 20 anos"}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {sim.monthsToGoal !== null
              ? `Em ${sim.monthsToGoal} meses (${(sim.monthsToGoal / 12).toFixed(1).replace(".", ",")} anos)`
              : "Aumente o aporte ou ajuste as premissas"}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Efeito do reinvestimento (DRIP)
          </div>
          <div className="text-2xl font-bold text-foreground">
            {sim.monthsSavedByDrip !== null && sim.monthsSavedByDrip > 0
              ? `−${sim.monthsSavedByDrip} meses`
              : config.reinvestDividends
                ? "Ativo"
                : "Desligado"}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Carteira est.: {usd.format(sim.current.totalValueUsd)} · DY líq. {pct(sim.current.weightedNetYieldPct)} a.a.
          </div>
        </div>
      </div>

      {/* Controles de simulação */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Parâmetros da simulação (somente JEPI e JEPQ nos novos aportes)
          </h3>
          <div className="flex items-center gap-2">
            <Switch
              id="drip-toggle"
              checked={config.reinvestDividends}
              onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, reinvestDividends: checked }))}
            />
            <Label htmlFor="drip-toggle" className="text-xs cursor-pointer">
              Reinvestir dividendos (DRIP)
            </Label>
          </div>
        </div>

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="div-target" className="text-xs">Meta líquida/mês (US$)</Label>
            <Input
              id="div-target"
              type="number"
              min={100}
              step={100}
              value={config.targetNetMonthlyUsd}
              onChange={(e) => updateNumber("targetNetMonthlyUsd", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="div-contrib" className="text-xs">Aporte mensal pessoal (US$)</Label>
            <Input
              id="div-contrib"
              type="number"
              min={0}
              step={100}
              value={config.monthlyContributionUsd}
              onChange={(e) => updateNumber("monthlyContributionUsd", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="div-extra" className="text-xs">Aporte extra opcional (US$)</Label>
            <Input
              id="div-extra"
              type="number"
              min={0}
              step={50}
              value={config.extraMonthlyUsd}
              onChange={(e) => updateNumber("extraMonthlyUsd", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="div-tax" className="text-xs">Retenção IR EUA (%)</Label>
            <Input
              id="div-tax"
              type="number"
              min={0}
              max={50}
              step={1}
              value={config.withholdingTaxPct}
              onChange={(e) => updateNumber("withholdingTaxPct", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="div-fx" className="text-xs">Câmbio ref. USD/BRL (R$)</Label>
            <Input
              id="div-fx"
              type="number"
              min={1}
              step={0.05}
              value={config.usdBrlRate}
              onChange={(e) => updateNumber("usdBrlRate", e.target.value)}
            />
          </div>
        </div>

        {/* Split JEPI / JEPQ */}
        <div className="rounded-xl bg-muted/40 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              Divisão dos aportes novos: <strong>{config.jepiSplitPct}% JEPI</strong> ·{" "}
              <strong>{jepqSplitPct}% JEPQ</strong>
            </span>
            <div className="flex gap-1.5">
              {[
                { label: "100% JEPI", val: 100 },
                { label: "50/50", val: 50 },
                { label: "30/70", val: 30 },
                { label: "100% JEPQ", val: 0 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, jepiSplitPct: preset.val }))}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    config.jepiSplitPct === preset.val
                      ? "bg-primary text-primary-foreground"
                      : "bg-background border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input
            aria-label="Percentual em JEPI"
            type="range"
            min={0}
            max={100}
            step={5}
            value={config.jepiSplitPct}
            onChange={(e) => setConfig((prev) => ({ ...prev, jepiSplitPct: Number(e.target.value) }))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>
      </div>

      {/* Gráfico de evolução */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Evolução estimada da renda mensal (US$)
          </h3>
          <span className="text-[11px] text-muted-foreground">
            Linha tracejada = meta líquida ({usd.format(config.targetNetMonthlyUsd)}/mês)
          </span>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="oncDivNet" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={24} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={54} />
              <Tooltip
                formatter={(value: number, name: string) => [
                  usd.format(value),
                  name === "liquido" ? "Renda líquida/mês" : "Renda bruta/mês",
                ]}
              />
              <ReferenceLine
                y={config.targetNetMonthlyUsd}
                stroke="#f59e0b"
                strokeDasharray="5 5"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="liquido"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#oncDivNet)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Carteira atual editável */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Carteira atual (quantidades reais editáveis + premissas de cotação/yield)
          </h3>
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Info className="h-3.5 w-3.5" />
            Alterações salvas automaticamente no aparelho
          </span>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-3">Ativo</th>
                <th className="py-2 px-2">Qtd. ações</th>
                <th className="py-2 px-2">Cotação est. (US$)</th>
                <th className="py-2 px-2">DY bruto (% a.a.)</th>
                <th className="py-2 px-2 text-right">Valor est.</th>
                <th className="py-2 pl-2 text-right">Líquido/mês</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {sim.current.holdings.map((h) => (
                <tr key={h.ticker} className="hover:bg-muted/30">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-foreground">{h.ticker}</span>
                      {h.eligibleForNewContributions && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          Aporte novo
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate max-w-[230px]">{h.name}</div>
                  </td>
                  <td className="py-2 px-2">
                    <Input
                      aria-label={`Quantidade ${h.ticker}`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={h.shares}
                      onChange={(e) => updateHolding(h.ticker, "shares", e.target.value)}
                      className="h-8 w-24 text-xs"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <Input
                      aria-label={`Cotação ${h.ticker}`}
                      type="number"
                      min={0}
                      step="0.5"
                      value={h.priceUsd}
                      onChange={(e) => updateHolding(h.ticker, "priceUsd", e.target.value)}
                      className="h-8 w-24 text-xs"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <Input
                      aria-label={`Yield ${h.ticker}`}
                      type="number"
                      min={0}
                      step="0.1"
                      value={h.annualYieldPct}
                      onChange={(e) => updateHolding(h.ticker, "annualYieldPct", e.target.value)}
                      className="h-8 w-20 text-xs"
                    />
                  </td>
                  <td className="py-2 px-2 text-right font-medium">{usd.format(h.valueUsd)}</td>
                  <td className="py-2 pl-2 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                    {usd.format(h.netMonthlyUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards (0px overflow) */}
        <div className="grid gap-3 md:hidden">
          {sim.current.holdings.map((h) => (
            <div key={h.ticker} className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-foreground">{h.ticker}</span>
                    {h.eligibleForNewContributions && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        Aporte novo
                      </Badge>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{h.name}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {usd.format(h.netMonthlyUsd)}/mês
                  </div>
                  <div className="text-[11px] text-muted-foreground">{usd.format(h.valueUsd)}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-0.5">Qtd.</label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={h.shares}
                    onChange={(e) => updateHolding(h.ticker, "shares", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-0.5">Preço US$</label>
                  <Input
                    type="number"
                    min={0}
                    step="0.5"
                    value={h.priceUsd}
                    onChange={(e) => updateHolding(h.ticker, "priceUsd", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-0.5">DY % a.a.</label>
                  <Input
                    type="number"
                    min={0}
                    step="0.1"
                    value={h.annualYieldPct}
                    onChange={(e) => updateHolding(h.ticker, "annualYieldPct", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
