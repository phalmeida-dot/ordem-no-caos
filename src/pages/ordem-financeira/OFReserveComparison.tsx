import { useEffect, useMemo, useState } from "react";
import {
  Scale,
  RotateCcw,
  ShieldCheck,
  ArrowRightLeft,
  Award,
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
  Legend,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { getEconomicIndices } from "@/offline/economicIndices";
import {
  DEFAULT_RESERVE_CONFIG,
  type ReserveComparisonConfig,
  loadReserveComparisonConfig,
  saveReserveComparisonConfig,
  simulateReserveComparison,
} from "@/lib/financial-planners";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const fxFmt = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;
const pctFmt = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1).replace(".", ",")}%`;

export default function OFReserveComparison() {
  const [config, setConfig] = useState<ReserveComparisonConfig>(DEFAULT_RESERVE_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [saved, indices] = await Promise.all([
        loadReserveComparisonConfig(),
        getEconomicIndices(),
      ]);
      if (!active) return;
      setConfig((prev) => ({
        ...prev,
        ...saved,
        cdiAnnualPct: saved.cdiAnnualPct || indices.cdiAnual,
        initialUsdBrl: saved.initialUsdBrl || indices.usdBrl,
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
      void saveReserveComparisonConfig(config);
    }, 250);
    return () => clearTimeout(t);
  }, [config, loaded]);

  const res = useMemo(() => simulateReserveComparison(config), [config]);

  const updateNum = <K extends keyof ReserveComparisonConfig>(key: K, raw: string) => {
    const v = Number(raw.replace(",", "."));
    setConfig((prev) => ({ ...prev, [key]: Number.isFinite(v) ? v : 0 }));
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_RESERVE_CONFIG });
    void saveReserveComparisonConfig({ ...DEFAULT_RESERVE_CONFIG });
    toast.success("Premissas do comparador restauradas.");
  };

  const chartData = useMemo(
    () =>
      res.series.map((p) => ({
        label: p.dateLabel,
        mp: Math.round(p.mpNetBrl),
        wise: Math.round(p.wiseNetBrl),
        aportado: Math.round(p.totalContributedBrl),
      })),
    [res.series],
  );

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary shrink-0" />
              Reserva BRL × USD (Mercado Pago vs. Wise Rende+)
            </h2>
            <Badge variant="outline" className="text-[11px] border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
              Premissas editáveis · IR regressivo lote a lote
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Compare acumular <strong>{brl.format(config.targetReserveBrl)}+</strong> com aportes de{" "}
            <strong>{brl.format(config.monthlyContributionBrl)}/mês</strong> em reais (CDI + IR regressivo) vs. dólares (Wise Rende+ com IOF, spread e câmbio).
          </p>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleReset} className="gap-1.5 self-start sm:self-auto shrink-0">
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar padrão
        </Button>
      </div>

      {/* Veredito numérico + Break-even */}
      <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 sm:p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Award className="h-5 w-5 text-primary shrink-0" />
            {res.winner === "wise"
              ? `Neste cenário, Wise Rende+ (USD) vence por ${brl.format(res.advantageBrl)}`
              : res.winner === "mp"
                ? `Neste cenário, Caixinha Mercado Pago (BRL) vence por ${brl.format(res.advantageBrl)}`
                : "Empate técnico neste cenário"}
          </div>
          <Badge variant="secondary" className="text-xs">
            Dólar projetado em {res.horizonMonths}m: {fxFmt(res.finalFxRate)}
          </Badge>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          <strong className="text-foreground">Ponto de equilíbrio cambial:</strong> o{" "}
          <strong>Wise Rende+</strong> passa a vencer a Caixinha Mercado Pago em {res.horizonMonths} meses se o dólar fechar acima de{" "}
          <strong className="text-primary">{fxFmt(res.breakevenFinalFxRate)}</strong> (
          {pctFmt(res.breakevenFxChangePct)} acumulado · {pctFmt(res.breakevenAnnualFxPct)} a.a. frente a {fxFmt(config.initialUsdBrl)}).
        </p>
      </div>

      {/* Comparativo lado a lado */}
      <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">Caixinha Mercado Pago (BRL)</span>
            <Badge variant={res.winner === "mp" ? "default" : "outline"} className="text-[11px]">
              {config.mpPercentOfCdi}% do CDI ({config.cdiAnnualPct.toFixed(2).replace(".", ",")}% a.a.)
            </Badge>
          </div>
          <div className="text-2xl font-bold text-foreground">{brl.format(res.mercadoPago.netBrl)}</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/60">
            <div>Bruto: <strong className="text-foreground">{brl.format(res.mercadoPago.grossBrl)}</strong></div>
            <div>IR regressivo: <strong className="text-foreground">−{brl.format(res.mercadoPago.taxBrl)}</strong></div>
            <div>Ganho líquido: <strong className="text-emerald-600 dark:text-emerald-400">+{brl.format(res.mercadoPago.netYieldBrl)}</strong></div>
            <div>Equiv. USD final: <strong className="text-foreground">{usd.format(res.mercadoPago.equivalentUsd)}</strong></div>
          </div>
          <div className="text-[11px] text-muted-foreground">
            Meta de {brl.format(config.targetReserveBrl)} atingida em:{" "}
            <strong className="text-foreground">
              {res.mercadoPago.monthsToTarget !== null ? `${res.mercadoPago.monthsToTarget} meses` : "—"}
            </strong>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">Wise Rende+ (USD)</span>
            <Badge variant={res.winner === "wise" ? "default" : "outline"} className="text-[11px]">
              {config.wiseAnnualUsdYieldPct.toFixed(1).replace(".", ",")}% a.a. em USD
            </Badge>
          </div>
          <div className="text-2xl font-bold text-foreground">{brl.format(res.wise.netBrl)}</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/60">
            <div>Saldo líq. USD: <strong className="text-foreground">{usd.format(res.wise.netUsd)}</strong></div>
            <div>IOF + Spread: <strong className="text-foreground">−{brl.format(res.wise.remittanceCostBrl)}</strong></div>
            <div>Ganho líq. BRL: <strong className={res.wise.netYieldBrl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>
              {res.wise.netYieldBrl >= 0 ? "+" : ""}{brl.format(res.wise.netYieldBrl)}
            </strong></div>
            <div>IR exterior ({config.wiseForeignTaxPct}%): <strong className="text-foreground">−{usd.format(res.wise.taxUsd)}</strong></div>
          </div>
          <div className="text-[11px] text-muted-foreground">
            Meta de {brl.format(config.targetReserveBrl)} atingida em:{" "}
            <strong className="text-foreground">
              {res.wise.monthsToTarget !== null ? `${res.wise.monthsToTarget} meses` : "—"}
            </strong>
          </div>
        </div>
      </div>

      {/* Parâmetros editáveis */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-primary" />
          Premissas de acumulação, juros e câmbio
        </h3>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="res-monthly" className="text-xs">Aporte mensal (R$)</Label>
            <Input id="res-monthly" type="number" min={0} step={500} value={config.monthlyContributionBrl} onChange={(e) => updateNum("monthlyContributionBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-target" className="text-xs">Meta reserva (R$)</Label>
            <Input id="res-target" type="number" min={1000} step={10000} value={config.targetReserveBrl} onChange={(e) => updateNum("targetReserveBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-initial" className="text-xs">Saldo inicial (R$)</Label>
            <Input id="res-initial" type="number" min={0} step={1000} value={config.initialBrl} onChange={(e) => updateNum("initialBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-horizon" className="text-xs">Horizonte (meses)</Label>
            <Input id="res-horizon" type="number" min={3} max={60} step={1} value={config.horizonMonths} onChange={(e) => updateNum("horizonMonths", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-cdi" className="text-xs">CDI anual (%)</Label>
            <Input id="res-cdi" type="number" min={0} step={0.25} value={config.cdiAnnualPct} onChange={(e) => updateNum("cdiAnnualPct", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-mpcdi" className="text-xs">Mercado Pago (% CDI)</Label>
            <Input id="res-mpcdi" type="number" min={50} max={150} step={5} value={config.mpPercentOfCdi} onChange={(e) => updateNum("mpPercentOfCdi", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-fx0" className="text-xs">Dólar inicial (R$)</Label>
            <Input id="res-fx0" type="number" min={1} step={0.05} value={config.initialUsdBrl} onChange={(e) => updateNum("initialUsdBrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-fxchg" className="text-xs">Alta do dólar (% a.a.)</Label>
            <Input id="res-fxchg" type="number" min={-30} max={60} step={1} value={config.annualFxAppreciationPct} onChange={(e) => updateNum("annualFxAppreciationPct", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-wise" className="text-xs">Wise Rende+ (% USD)</Label>
            <Input id="res-wise" type="number" min={0} max={15} step={0.25} value={config.wiseAnnualUsdYieldPct} onChange={(e) => updateNum("wiseAnnualUsdYieldPct", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="res-iof" className="text-xs">IOF + Spread Wise (%)</Label>
            <div className="grid grid-cols-2 gap-1.5">
              <Input id="res-iof" aria-label="IOF %" type="number" min={0} step={0.1} value={config.wiseIofPct} onChange={(e) => updateNum("wiseIofPct", e.target.value)} />
              <Input aria-label="Spread %" type="number" min={0} step={0.05} value={config.wiseSpreadPct} onChange={(e) => updateNum("wiseSpreadPct", e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico comparativo */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          Evolução do saldo líquido em reais ({res.horizonMonths} meses)
        </h3>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={20} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={48} />
              <Tooltip formatter={(v: number) => brl.format(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={config.targetReserveBrl} stroke="#f59e0b" strokeDasharray="5 5" />
              <Area type="monotone" dataKey="mp" name="Mercado Pago (BRL)" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
              <Area type="monotone" dataKey="wise" name="Wise Rende+ (USD→BRL)" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabela de sensibilidade cambial */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Análise de sensibilidade: a partir de qual dólar o Wise vence?
          </h3>
          <span className="text-xs font-medium text-primary">
            Virada em {fxFmt(res.breakevenFinalFxRate)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-2">Dólar final</th>
                <th className="py-2 px-2">Variação</th>
                <th className="py-2 px-2 text-right">Mercado Pago</th>
                <th className="py-2 px-2 text-right">Wise Rende+</th>
                <th className="py-2 pl-2 text-right">Vencedor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {res.sensitivity.map((row) => (
                <tr key={row.finalFxRate} className="hover:bg-muted/30">
                  <td className="py-2 pr-2 font-semibold">{fxFmt(row.finalFxRate)}</td>
                  <td className="py-2 px-2 text-muted-foreground">{pctFmt(row.fxChangePct)}</td>
                  <td className="py-2 px-2 text-right">{brl.format(row.mpNetBrl)}</td>
                  <td className="py-2 px-2 text-right">{brl.format(row.wiseNetBrl)}</td>
                  <td className="py-2 pl-2 text-right">
                    <Badge
                      variant={row.winner === "wise" ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {row.winner === "wise"
                        ? `Wise +${brl.format(Math.abs(row.diffBrl))}`
                        : `MP +${brl.format(Math.abs(row.diffBrl))}`}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
