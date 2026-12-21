import { useEffect, useMemo, useState } from "react";
import {
  Car,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  TrendingUp,
  PiggyBank,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  DEFAULT_DIVIDEND_GOAL_CONFIG,
  DEFAULT_POST_PAYOFF_CONFIG,
  DEFAULT_RESERVE_CONFIG,
  type DividendGoalConfig,
  type PostPayoffConfig,
  type ReserveComparisonConfig,
  loadDividendGoalConfig,
  loadPostPayoffConfig,
  loadReserveComparisonConfig,
  savePostPayoffConfig,
  simulatePostPayoffSurplus,
} from "@/lib/financial-planners";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function OFPostPayoffSurplus() {
  const [config, setConfig] = useState<PostPayoffConfig>(DEFAULT_POST_PAYOFF_CONFIG);
  const [reserveCfg, setReserveCfg] = useState<ReserveComparisonConfig>(DEFAULT_RESERVE_CONFIG);
  const [dividendCfg, setDividendCfg] = useState<DividendGoalConfig>(DEFAULT_DIVIDEND_GOAL_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [p, r, d] = await Promise.all([
        loadPostPayoffConfig(),
        loadReserveComparisonConfig(),
        loadDividendGoalConfig(),
      ]);
      if (!active) return;
      setConfig(p);
      setReserveCfg(r);
      setDividendCfg(d);
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      void savePostPayoffConfig(config);
    }, 250);
    return () => clearTimeout(t);
  }, [config, loaded]);

  const sim = useMemo(
    () => simulatePostPayoffSurplus(config, reserveCfg, dividendCfg),
    [config, reserveCfg, dividendCfg],
  );

  const updateNum = <K extends keyof PostPayoffConfig>(key: K, raw: string) => {
    const v = Number(raw.replace(",", "."));
    setConfig((prev) => ({ ...prev, [key]: Number.isFinite(v) ? v : 0 }));
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_POST_PAYOFF_CONFIG });
    void savePostPayoffConfig({ ...DEFAULT_POST_PAYOFF_CONFIG });
    toast.success("Configuração da folga pós-quitação restaurada.");
  };

  const divPct = Math.max(0, 100 - config.allocationToReservePct);

  const barData = [
    {
      periodo: "12 meses",
      reserva: Math.round(sim.toReserveMonthlyBrl * 12),
      dividendos: Math.round(sim.toDividendsMonthlyBrl * 12),
    },
    {
      periodo: "24 meses",
      reserva: Math.round(sim.toReserveMonthlyBrl * 24),
      dividendos: Math.round(sim.toDividendsMonthlyBrl * 24),
    },
    {
      periodo: "36 meses",
      reserva: Math.round(sim.toReserveMonthlyBrl * 36),
      dividendos: Math.round(sim.toDividendsMonthlyBrl * 36),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Banner Quitação HR-V */}
      <div className="rounded-2xl border-2 border-emerald-500/35 bg-emerald-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Quitado em 20/12/2026
            </Badge>
            <span className="text-xs text-muted-foreground">{config.assetLabel}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Car className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Folga Mensal Liberada: {brl.format(sim.totalFreedMonthlyBrl)}/mês
          </h2>
          <p className="text-xs text-muted-foreground">
            Simule como redirecionar a parcela eliminada entre a <strong>Reserva (BRL/USD)</strong> e os{" "}
            <strong>aportes em dólar (JEPI/JEPQ)</strong>. Nenhum salário ou gasto não informado é presumido.
          </p>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleReset} className="gap-1.5 self-start sm:self-auto shrink-0">
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar
        </Button>
      </div>

      {/* Slider de alocação da folga */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Destino da folga mensal ({brl.format(sim.totalFreedMonthlyBrl)}/mês)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "100% Reserva", val: 100 },
              { label: "50% / 50%", val: 50 },
              { label: "100% JEPI/JEPQ", val: 0 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, allocationToReservePct: p.val }))}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  config.allocationToReservePct === p.val
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <input
          aria-label="Percentual da folga para Reserva"
          type="range"
          min={0}
          max={100}
          step={5}
          value={config.allocationToReservePct}
          onChange={(e) => setConfig((prev) => ({ ...prev, allocationToReservePct: Number(e.target.value) }))}
          className="w-full accent-primary cursor-pointer"
        />

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
          <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <PiggyBank className="h-4 w-4 text-blue-500" />
              Para Reserva ({config.allocationToReservePct}%)
            </div>
            <div className="text-xl font-bold text-foreground">
              +{brl.format(sim.toReserveMonthlyBrl)}/mês
            </div>
            <div className="text-xs text-muted-foreground">
              Meta de {brl.format(reserveCfg.targetReserveBrl)}:{" "}
              <strong>{sim.reserveBaseMonthsToTarget ?? "—"}m</strong> →{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {sim.reserveWithSurplusMonthsToTarget ?? "—"}m
              </strong>
              {sim.reserveMonthsSaved !== null && sim.reserveMonthsSaved > 0
                ? ` (−${sim.reserveMonthsSaved} ${sim.reserveMonthsSaved === 1 ? "mês" : "meses"})`
                : ""}
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Para Dividendos JEPI/JEPQ ({divPct}%)
            </div>
            <div className="text-xl font-bold text-foreground">
              +{usd.format(sim.toDividendsMonthlyUsd)}/mês{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({brl.format(sim.toDividendsMonthlyBrl)})
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              Meta de {usd.format(dividendCfg.targetNetMonthlyUsd)}/mês:{" "}
              <strong>{sim.dividendsBaseMonthsToGoal ?? "—"}m</strong> →{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {sim.dividendsWithSurplusMonthsToGoal ?? "—"}m
              </strong>
              {sim.dividendsMonthsSaved !== null && sim.dividendsMonthsSaved > 0
                ? ` (−${sim.dividendsMonthsSaved} meses · ${sim.dividendsNewGoalDateLabel})`
                : ""}
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico de capital liberado acumulado */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          Capital liberado acumulado (sem contar juros compostos)
        </h3>
        <div className="h-60 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="periodo" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={48} />
              <Tooltip formatter={(v: number) => brl.format(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="reserva" name="Reserva (BRL/USD)" stackId="a" fill="#3b82f6" radius={[0, 0, 4, 4]} />
              <Bar dataKey="dividendos" name="Aporte Extra JEPI/JEPQ" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ajustes editáveis */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Ajustar valores (salvo localmente)</h3>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="pp-freed" className="text-xs">Parcela HR-V liberada (R$/mês)</Label>
            <Input id="pp-freed" type="number" min={0} step={50} value={config.freedMonthlyBrl} onChange={(e) => updateNum("freedMonthlyBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pp-other" className="text-xs">Outra folga opcional (R$/mês)</Label>
            <Input id="pp-other" type="number" min={0} step={100} value={config.optionalOtherSurplusBrl} onChange={(e) => updateNum("optionalOtherSurplusBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pp-fx" className="text-xs">Câmbio USD/BRL (R$)</Label>
            <Input id="pp-fx" type="number" min={1} step={0.05} value={config.usdBrlRate} onChange={(e) => updateNum("usdBrlRate", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pp-fee" className="text-xs">Custo remessa IOF+Spread (%)</Label>
            <Input id="pp-fee" type="number" min={0} max={15} step={0.1} value={config.remittanceCostPct} onChange={(e) => updateNum("remittanceCostPct", e.target.value)} />
          </div>
        </div>
      </div>
    </div>
  );
}
