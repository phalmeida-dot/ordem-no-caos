/**
 * Signal Intelligence — derivações determinísticas a partir de daily_liquidity_signals.
 * Sem IA, sem chamadas externas. Tudo derivado do snapshot atual + histórico em memória.
 */
import type { DailyLiquiditySignal, LiquidityRegime, AssetSignal } from "@/types/liquidity-signals";

// ============================================================
// Tipos
// ============================================================

export type Stance =
  | "risk_on_full"          // Aumentar risco com convicção
  | "risk_on_gradual"       // Aumentar gradualmente
  | "neutral_constructive"  // Manter, viés positivo
  | "neutral_watchful"      // Manter, observar
  | "defensive_partial"     // Reduzir parcialmente
  | "defensive_full";       // Caixa / proteção

export type FactorDirection = "improving" | "stable" | "deteriorating";
export type FactorImpact = "positive" | "neutral" | "negative";

export interface SignalFactor {
  key: string;
  label: string;
  value: string;             // formatado para exibir
  rawValue: number;
  direction: FactorDirection;
  impact: FactorImpact;
  weight: number;            // 0..1 — peso relativo no score
  contribution: number;      // -100..+100 — contribuição ao sinal final
  intensity: number;         // 0..100 — magnitude absoluta do indicador (para largura da barra)
  reading: string;           // 1 frase humana
}

export interface FavoredAsset {
  key: string;
  label: string;
  emoji: string;
  stance: "favored" | "neutral" | "cautious" | "avoid";
  rationale: string;
}

export interface RegimeChange {
  date: string;
  fromRegime: LiquidityRegime | string;
  toRegime: LiquidityRegime | string;
  daysSince: number;
}

export interface RegimeStreak {
  currentRegime: string;
  daysInRegime: number;
  avgConfidence: number;
  daysExpansion: number;
  daysFlat: number;
  daysTightening: number;
  daysHighStress: number;
}

// ============================================================
// 1. Postura operacional sugerida
// ============================================================

export function deriveStance(s: DailyLiquiditySignal): {
  stance: Stance;
  headline: string;
  oneLiner: string;
} {
  const regime = s.liquidity_regime;
  const risk = s.macro_risk_regime;
  const conf = Number(s.confidence ?? 0);
  const btc = s.btc_signal;

  // Matriz regime × risco × confiança
  if (regime === "expansion_strong" && risk === "low_stress" && conf >= 0.7) {
    return {
      stance: "risk_on_full",
      headline: "Aumentar risco com convicção",
      oneLiner: "Liquidez forte, stress baixo e sinal de alta confiança — janela ofensiva.",
    };
  }
  if (regime === "expansion_strong" || (regime === "expansion_moderate" && risk !== "high_stress")) {
    return {
      stance: "risk_on_gradual",
      headline: "Aumentar exposição gradualmente",
      oneLiner: "Cenário favorável, mas sem força para agressividade total — comprar em parcelas.",
    };
  }
  if (regime === "expansion_moderate" && risk === "high_stress") {
    return {
      stance: "neutral_constructive",
      headline: "Manter exposição, viés positivo",
      oneLiner: "Liquidez melhorando, mas stress ainda alto — paciência antes de adicionar risco.",
    };
  }
  if (regime === "flat_to_tightening" && risk !== "high_stress") {
    return {
      stance: "neutral_watchful",
      headline: "Aguardar confirmação",
      oneLiner: "Liquidez sem direção clara — preservar caixa e seletividade antes de novos passos.",
    };
  }
  if (regime === "flat_to_tightening" && risk === "high_stress") {
    return {
      stance: "defensive_partial",
      headline: "Reduzir agressividade",
      oneLiner: "Aperto começando com stress elevado — proteger ganhos e evitar alavancagem.",
    };
  }
  if (regime === "tightening_severe") {
    return {
      stance: "defensive_full",
      headline: "Priorizar caixa e proteção",
      oneLiner: "Aperto severo: foco em preservação patrimonial e ativos defensivos.",
    };
  }

  // Fallback por sinal BTC
  if (btc === "overweight") {
    return { stance: "risk_on_gradual", headline: "Aumentar exposição gradualmente", oneLiner: "Sinal positivo para BTC, mas leitura de regime ambígua." };
  }
  if (btc === "underweight") {
    return { stance: "defensive_partial", headline: "Reduzir agressividade", oneLiner: "Sinal negativo para BTC pede cautela." };
  }
  return { stance: "neutral_watchful", headline: "Aguardar confirmação", oneLiner: "Sinais mistos — observar próximos dias antes de mover." };
}

export const STANCE_META: Record<Stance, { tone: string; bg: string; border: string; text: string; }> = {
  risk_on_full: { tone: "Ofensivo", bg: "bg-signal-bullish/15", border: "border-signal-bullish/40", text: "text-signal-bullish" },
  risk_on_gradual: { tone: "Construtivo", bg: "bg-signal-bullish/10", border: "border-signal-bullish/30", text: "text-signal-bullish" },
  neutral_constructive: { tone: "Neutro+", bg: "bg-primary/10", border: "border-primary/30", text: "text-primary" },
  neutral_watchful: { tone: "Neutro", bg: "bg-signal-neutral/10", border: "border-signal-neutral/30", text: "text-signal-neutral" },
  defensive_partial: { tone: "Defensivo", bg: "bg-signal-bearish/10", border: "border-signal-bearish/30", text: "text-signal-bearish" },
  defensive_full: { tone: "Proteção", bg: "bg-signal-bearish/15", border: "border-signal-bearish/40", text: "text-signal-bearish" },
};

// ============================================================
// 2. Plano operacional (favorece / evita / gatilhos)
// ============================================================

export interface ActionPlan {
  favors: string[];
  avoid: string[];
  upTrigger: string;
  downTrigger: string;
  invalidation: string;
  horizon: "Curto (dias)" | "Médio (semanas)" | "Longo (meses)";
}

export function deriveActionPlan(s: DailyLiquiditySignal, stance: Stance): ActionPlan {
  const gls = Number(s.global_liquidity_index ?? 50);
  const vix = Number(s.vix ?? 18);

  const baseTriggers = {
    upTrigger: `GLS > ${Math.min(80, Math.round(gls + 10))} ou VIX < ${Math.max(12, Math.round(vix - 4))}`,
    downTrigger: `GLS < ${Math.max(20, Math.round(gls - 10))} ou VIX > ${Math.round(vix + 6)}`,
    invalidation: "Mudança de regime de liquidez ou VIX > 30 em fechamento",
  };

  switch (stance) {
    case "risk_on_full":
      return {
        favors: ["BTC e ativos de risco líderes", "Ações de tecnologia/qualidade", "Posições direcionais"],
        avoid: ["Excesso de caixa parado", "Hedge defensivo caro"],
        ...baseTriggers,
        horizon: "Médio (semanas)",
      };
    case "risk_on_gradual":
      return {
        favors: ["BTC em parcelas (DCA)", "Ações líderes globais", "Aumento gradual de exposição"],
        avoid: ["Alavancagem", "Compras em bloco único", "Altcoins de baixa liquidez"],
        ...baseTriggers,
        horizon: "Médio (semanas)",
      };
    case "neutral_constructive":
      return {
        favors: ["Manter exposição atual", "Rebalancear levemente para risco", "Dividendos e renda"],
        avoid: ["Aumentar risco antes de queda do VIX", "Operações de curto prazo"],
        ...baseTriggers,
        horizon: "Médio (semanas)",
      };
    case "neutral_watchful":
      return {
        favors: ["Caixa estratégico", "Renda fixa curta", "Ouro como hedge parcial"],
        avoid: ["Novas posições direcionais", "Aumento de risco"],
        ...baseTriggers,
        horizon: "Curto (dias)",
      };
    case "defensive_partial":
      return {
        favors: ["Reduzir 20–40% da exposição a risco", "Ouro e caixa", "Renda fixa pós-fixada"],
        avoid: ["BTC alavancado", "Ações de small caps", "Crédito corporativo"],
        ...baseTriggers,
        horizon: "Curto (dias)",
      };
    case "defensive_full":
      return {
        favors: ["Caixa em USD/stablecoins", "Ouro físico ou ETF", "Tesouro curto"],
        avoid: ["Qualquer aumento de risco", "Crypto exceto BTC majoritário", "Ações cíclicas"],
        ...baseTriggers,
        horizon: "Curto (dias)",
      };
  }
}

// ============================================================
// 3. Fatores que compõem o sinal (explicabilidade)
// ============================================================

// Soma valores de uma janela recente (mais recente primeiro)
export function sumRecent<T extends Record<string, any>>(history: T[] | undefined, key: keyof T, days: number): number {
  if (!history || history.length === 0) return 0;
  const slice = history.slice(0, days);
  return slice.reduce((acc, row) => acc + Number(row?.[key] ?? 0), 0);
}

export function deriveFactors(
  s: DailyLiquiditySignal,
  prev?: DailyLiquiditySignal,
  history?: DailyLiquiditySignal[],
): SignalFactor[] {
  const factors: SignalFactor[] = [];

  const dirOf = (curr: number, prevV: number | undefined, lowerIsBetter = false): FactorDirection => {
    if (prevV === undefined || prevV === null) return "stable";
    const delta = curr - prevV;
    if (Math.abs(delta) < Math.abs(curr) * 0.01) return "stable";
    const improving = lowerIsBetter ? delta < 0 : delta > 0;
    return improving ? "improving" : "deteriorating";
  };

  // Helper: normaliza valor entre [min..max] para 0..100, com clamp
  const norm = (v: number, min: number, max: number) =>
    Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));

  // 1. Liquidez Global (GLS) — escala nativa 0..100
  const gls = Number(s.global_liquidity_index ?? 50);
  factors.push({
    key: "gls",
    label: "Liquidez Global",
    value: gls.toFixed(1),
    rawValue: gls,
    direction: dirOf(gls, prev ? Number(prev.global_liquidity_index) : undefined),
    impact: gls > 60 ? "positive" : gls > 40 ? "neutral" : "negative",
    weight: 0.30,
    contribution: Math.round(((gls - 50) / 50) * 30),
    intensity: norm(gls, 0, 100),
    reading: gls > 60 ? "Liquidez ampla favorece ativos de risco" : gls > 40 ? "Liquidez em zona neutra, sem força direcional" : "Liquidez contraindo limita upside",
  });

  // 2. VIX — range típico 10..50, invertido (menor = melhor → barra maior quando saudável)
  const vix = Number(s.vix ?? 18);
  factors.push({
    key: "vix",
    label: "VIX",
    value: vix.toFixed(1),
    rawValue: vix,
    direction: dirOf(vix, prev ? Number(prev.vix) : undefined, true),
    impact: vix < 16 ? "positive" : vix < 25 ? "neutral" : "negative",
    weight: 0.20,
    contribution: Math.round(((20 - vix) / 20) * 20),
    intensity: norm(vix, 10, 50),
    reading: vix < 16 ? "Volatilidade baixa permite mais risco" : vix < 25 ? "Volatilidade administrável" : "Medo elevado limita exposição",
  });

  // 3. DXY — range típico 90..115
  const dxy = Number(s.dxy ?? 103);
  factors.push({
    key: "dxy",
    label: "DXY (dólar)",
    value: dxy.toFixed(1),
    rawValue: dxy,
    direction: dirOf(dxy, prev ? Number(prev.dxy) : undefined, true),
    impact: dxy < 102 ? "positive" : dxy < 106 ? "neutral" : "negative",
    weight: 0.15,
    contribution: Math.round(((104 - dxy) / 4) * 15),
    intensity: norm(dxy, 90, 115),
    reading: dxy < 102 ? "Dólar fraco impulsiona ativos globais" : dxy < 106 ? "Dólar em range, neutro" : "Dólar forte pressiona crypto e ações",
  });

  // 4. BTC Vol 30d — range típico 15..100%
  const btcVol = Number(s.btc_vol_30d ?? 30);
  factors.push({
    key: "btc_vol",
    label: "Vol BTC 30d",
    value: `${btcVol.toFixed(1)}%`,
    rawValue: btcVol,
    direction: dirOf(btcVol, prev ? Number(prev.btc_vol_30d) : undefined, true),
    impact: btcVol < 25 ? "positive" : btcVol < 45 ? "neutral" : "negative",
    weight: 0.10,
    contribution: Math.round(((35 - btcVol) / 35) * 10),
    intensity: norm(btcVol, 15, 100),
    reading: btcVol < 25 ? "Volatilidade controlada permite posições maiores" : btcVol < 45 ? "Volatilidade típica" : "Volatilidade alta exige tamanho menor",
  });

  // 5. Funding Rate — magnitude absoluta, range típico 0..0.05 (5%)
  const fr = Number(s.btc_funding_rate ?? 0);
  factors.push({
    key: "funding",
    label: "Funding BTC",
    value: `${(fr * 100).toFixed(3)}%`,
    rawValue: fr,
    direction: "stable",
    impact: Math.abs(fr) < 0.005 ? "positive" : Math.abs(fr) < 0.02 ? "neutral" : "negative",
    weight: 0.05,
    contribution: Math.abs(fr) < 0.005 ? 5 : Math.abs(fr) < 0.02 ? 0 : -5,
    intensity: norm(Math.abs(fr), 0, 0.05),
    reading: Math.abs(fr) < 0.005 ? "Mercado equilibrado, sem alavancagem extrema" : Math.abs(fr) < 0.02 ? "Funding administrável" : "Mercado alavancado, risco de squeeze",
  });

  // 6. Fluxo ETF BTC — usa janelas 1d / 7d / 30d para sinal mais robusto
  const flowDay = Number(s.btc_etf_flow_usd ?? 0);
  const flow7d = sumRecent(history, "btc_etf_flow_usd" as any, 7) || flowDay;
  const flow30d = sumRecent(history, "btc_etf_flow_usd" as any, 30) || flowDay;
  // Sinal direcional usa o 30d (tendência), magnitude da barra usa 30d normalizado em ±10B
  const flowSignalImpact: FactorImpact =
    flow30d > 1e9 ? "positive" : flow30d > -1e9 ? "neutral" : "negative";
  const flowReading =
    flow30d > 2e9 ? `Forte demanda institucional sustentada (30d: ${fmtFlow(flow30d)})`
    : flow30d > 0 ? `Acumulação líquida no mês (30d: ${fmtFlow(flow30d)}, 7d: ${fmtFlow(flow7d)})`
    : flow30d > -2e9 ? `Fluxo misto, leve saída no mês (30d: ${fmtFlow(flow30d)})`
    : `Resgates persistentes — pressão de venda institucional (30d: ${fmtFlow(flow30d)})`;
  factors.push({
    key: "etf_flow",
    label: "Fluxo ETF BTC",
    value: `${fmtFlow(flowDay)} hoje · 7d ${fmtFlow(flow7d)} · 30d ${fmtFlow(flow30d)}`,
    rawValue: flow30d,
    direction: dirOf(flow7d, history && history.length > 7 ? sumRecent(history.slice(7), "btc_etf_flow_usd" as any, 7) : undefined),
    impact: flowSignalImpact,
    weight: 0.10,
    contribution: Math.max(-10, Math.min(10, Math.round(flow30d / 500e6))),
    intensity: norm(Math.abs(flow30d), 0, 10e9),
    reading: flowReading,
  });

  // 7. Stress de Crédito — escala nativa 0..100
  const credit = Number(s.credit_stress_score ?? 30);
  factors.push({
    key: "credit",
    label: "Stress Crédito",
    value: credit.toFixed(0),
    rawValue: credit,
    direction: dirOf(credit, prev ? Number(prev.credit_stress_score) : undefined, true),
    impact: credit < 35 ? "positive" : credit < 60 ? "neutral" : "negative",
    weight: 0.10,
    contribution: Math.round(((40 - credit) / 40) * 10),
    intensity: norm(credit, 0, 100),
    reading: credit < 35 ? "Crédito saudável" : credit < 60 ? "Stress contido" : "Crédito sob pressão — risco sistêmico",
  });

  // 8. Risco Geopolítico (GPR) — escala nativa 0..100
  const geo = Number(s.geopolitical_risk_score ?? 40);
  factors.push({
    key: "geopolitical",
    label: "Risco Geopolítico",
    value: geo.toFixed(0),
    rawValue: geo,
    direction: dirOf(geo, prev ? Number(prev.geopolitical_risk_score) : undefined, true),
    impact: geo < 35 ? "positive" : geo < 60 ? "neutral" : "negative",
    weight: 0.10,
    contribution: Math.round(((40 - geo) / 40) * 10),
    intensity: norm(geo, 0, 100),
    reading: geo < 35 ? "Cenário geopolítico calmo, baixo risco de eventos" : geo < 60 ? "Tensões geopolíticas moderadas, monitorar" : "Risco geopolítico elevado — possíveis choques (guerra, sanções, eleições)",
  });

  // 9. Easing Monetário — escala nativa 0..100
  const easing = Number(s.monetary_easing_score ?? 50);
  factors.push({
    key: "monetary_easing",
    label: "Postura BCs",
    value: easing.toFixed(0),
    rawValue: easing,
    direction: dirOf(easing, prev ? Number(prev.monetary_easing_score) : undefined),
    impact: easing > 60 ? "positive" : easing > 40 ? "neutral" : "negative",
    weight: 0.08,
    contribution: Math.round(((easing - 50) / 50) * 8),
    intensity: norm(easing, 0, 100),
    reading: easing > 60 ? "Bancos centrais flexibilizando — combustível para ativos" : easing > 40 ? "Política monetária neutra" : "Aperto monetário pressiona liquidez",
  });

  // 10. MOVE Index — range típico 60..200
  const move = Number(s.move_index ?? 100);
  factors.push({
    key: "move",
    label: "MOVE (vol juros)",
    value: move.toFixed(0),
    rawValue: move,
    direction: dirOf(move, prev ? Number(prev.move_index) : undefined, true),
    impact: move < 90 ? "positive" : move < 130 ? "neutral" : "negative",
    weight: 0.06,
    contribution: Math.round(((110 - move) / 110) * 6),
    intensity: norm(move, 60, 200),
    reading: move < 90 ? "Mercado de juros calmo — ambiente saudável" : move < 130 ? "Volatilidade de juros administrável" : "Estresse no mercado de juros — risco de contágio",
  });

  // 11. UST 10Y — range típico 1..7%
  const ust = Number(s.ust10y_yield ?? 4.2);
  factors.push({
    key: "ust10y",
    label: "Treasury 10Y",
    value: `${ust.toFixed(2)}%`,
    rawValue: ust,
    direction: dirOf(ust, prev ? Number(prev.ust10y_yield) : undefined, true),
    impact: ust < 4 ? "positive" : ust < 4.8 ? "neutral" : "negative",
    weight: 0.06,
    contribution: Math.round(((4.3 - ust) / 0.8) * 6),
    intensity: norm(ust, 1, 7),
    reading: ust < 4 ? "Custo de capital baixo favorece ativos longos" : ust < 4.8 ? "Yields em range neutro" : "Yields altos competem com ativos de risco",
  });

  return factors;
}

function fmtFlow(v: number): string {
  if (Math.abs(v) >= 1e9) return `${v >= 0 ? "+" : ""}$${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `${v >= 0 ? "+" : ""}$${(v / 1e6).toFixed(0)}M`;
  return `${v >= 0 ? "+" : ""}$${v.toLocaleString("en-US")}`;
}

// ============================================================
// 4. Ativos favorecidos por classe
// ============================================================

export function deriveFavoredAssets(s: DailyLiquiditySignal, stance: Stance): FavoredAsset[] {
  const regime = s.liquidity_regime;
  const risk = s.macro_risk_regime;
  const dxy = Number(s.dxy ?? 103);

  const assets: FavoredAsset[] = [
    {
      key: "btc", label: "Bitcoin", emoji: "₿",
      stance: stanceFor(regime, ["expansion_strong", "expansion_moderate"], ["tightening_severe"]),
      rationale: regime === "expansion_strong" ? "Beneficiário direto de liquidez ampla e dólar fraco" :
                 regime === "tightening_severe" ? "Pressionado por aperto e força do dólar" :
                 "Sensível a liquidez — aguardar direção mais clara",
    },
    {
      key: "gold", label: "Ouro", emoji: "🥇",
      stance: risk === "high_stress" ? "favored" : dxy < 102 ? "favored" : "neutral",
      rationale: risk === "high_stress" ? "Hedge clássico em ambientes de stress" :
                 dxy < 102 ? "Dólar fraco favorece commodities" :
                 "Sem catalisador forte, mas defensivo útil",
    },
    {
      key: "cash_usd", label: "Caixa USD / Stables", emoji: "💵",
      stance: stance === "defensive_full" || stance === "defensive_partial" ? "favored" :
              stance === "risk_on_full" ? "avoid" : "neutral",
      rationale: stance.startsWith("defensive") ? "Optionalidade para comprar em quedas" :
                 stance === "risk_on_full" ? "Custo de oportunidade alto em janela ofensiva" :
                 "Reserva tática prudente",
    },
    {
      key: "us_stocks", label: "Ações EUA", emoji: "🇺🇸",
      stance: stanceFor(regime, ["expansion_strong", "expansion_moderate"], ["tightening_severe"]),
      rationale: regime === "expansion_strong" ? "Liquidez beneficia múltiplos e tech" :
                 regime === "tightening_severe" ? "Earnings sob pressão de juros altos" :
                 "Foco em qualidade e dividendos",
    },
    {
      key: "br_stocks", label: "Ações BR", emoji: "🇧🇷",
      stance: dxy < 102 && regime !== "tightening_severe" ? "favored" :
              regime === "tightening_severe" ? "cautious" : "neutral",
      rationale: dxy < 102 ? "Dólar fraco atrai fluxo a emergentes" :
                 regime === "tightening_severe" ? "Beta elevado em ambientes de stress" :
                 "Seletividade em nomes de qualidade",
    },
    {
      key: "rf", label: "Renda Fixa Defensiva", emoji: "🛡️",
      stance: risk === "high_stress" || stance.startsWith("defensive") ? "favored" : "neutral",
      rationale: risk === "high_stress" ? "Pós-fixada protege em stress" :
                 stance.startsWith("defensive") ? "Carrego com baixa volatilidade" :
                 "Núcleo de carteira sem destaque tático",
    },
  ];

  return assets;
}

function stanceFor(regime: string | null, favoredIn: string[], avoidIn: string[]): FavoredAsset["stance"] {
  if (!regime) return "neutral";
  if (favoredIn.includes(regime)) return "favored";
  if (avoidIn.includes(regime)) return "avoid";
  return "cautious";
}

export const ASSET_STANCE_META: Record<FavoredAsset["stance"], { label: string; bg: string; border: string; text: string }> = {
  favored: { label: "Favorecido", bg: "bg-signal-bullish/10", border: "border-signal-bullish/40", text: "text-signal-bullish" },
  neutral: { label: "Neutro", bg: "bg-secondary/40", border: "border-border", text: "text-foreground" },
  cautious: { label: "Cautela", bg: "bg-signal-neutral/10", border: "border-signal-neutral/40", text: "text-signal-neutral" },
  avoid: { label: "Evitar", bg: "bg-signal-bearish/10", border: "border-signal-bearish/40", text: "text-signal-bearish" },
};

// ============================================================
// 5. Histórico de regimes
// ============================================================

export function deriveRegimeChanges(signals: DailyLiquiditySignal[]): RegimeChange[] {
  // signals vem ordenado desc (mais recente primeiro)
  const changes: RegimeChange[] = [];
  const today = new Date();
  for (let i = 0; i < signals.length - 1; i++) {
    const curr = signals[i];
    const next = signals[i + 1];
    if (curr.liquidity_regime !== next.liquidity_regime && curr.liquidity_regime && next.liquidity_regime) {
      const d = new Date(curr.date + "T12:00:00");
      const days = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
      changes.push({
        date: curr.date,
        fromRegime: next.liquidity_regime,
        toRegime: curr.liquidity_regime,
        daysSince: days,
      });
    }
  }
  return changes;
}

export function deriveRegimeStreak(signals: DailyLiquiditySignal[]): RegimeStreak {
  if (signals.length === 0) {
    return { currentRegime: "—", daysInRegime: 0, avgConfidence: 0, daysExpansion: 0, daysFlat: 0, daysTightening: 0, daysHighStress: 0 };
  }
  const current = signals[0].liquidity_regime || "—";
  let daysInRegime = 0;
  for (const s of signals) {
    if (s.liquidity_regime === current) daysInRegime++;
    else break;
  }
  const sum = signals.reduce((acc, s) => acc + Number(s.confidence ?? 0), 0);
  return {
    currentRegime: current,
    daysInRegime,
    avgConfidence: sum / signals.length,
    daysExpansion: signals.filter(s => s.liquidity_regime === "expansion_strong" || s.liquidity_regime === "expansion_moderate").length,
    daysFlat: signals.filter(s => s.liquidity_regime === "flat_to_tightening").length,
    daysTightening: signals.filter(s => s.liquidity_regime === "tightening_severe").length,
    daysHighStress: signals.filter(s => s.macro_risk_regime === "high_stress").length,
  };
}

// ============================================================
// 6. Modo de complexidade (UI)
// ============================================================

export type ComplexityMode = "essential" | "analyst" | "advanced";

const MODE_KEY = "signals_complexity_mode";

export function getStoredMode(): ComplexityMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === "essential" || v === "analyst" || v === "advanced") return v;
  } catch {}
  return "essential";
}

export function setStoredMode(m: ComplexityMode) {
  try { localStorage.setItem(MODE_KEY, m); } catch {}
}

// ============================================================
// 7. Cenários (base / bullish / bearish / invalidação)
// ============================================================

export interface Scenario {
  key: "base" | "bull" | "bear" | "invalidation";
  label: string;
  probability: "Alta" | "Média" | "Baixa";
  condition: string;
  trigger: string;
  btcImpact: string;
  assetsImpact: string;
  posture: string;
}

export function deriveScenarios(s: DailyLiquiditySignal, stance: Stance): Scenario[] {
  const regime = s.liquidity_regime;
  const risk = s.macro_risk_regime;
  const gls = Number(s.global_liquidity_index ?? 50);
  const vix = Number(s.vix ?? 18);

  // BASE — projeção do quadro atual continuar
  let base: Scenario;
  if (regime === "expansion_strong" || regime === "expansion_moderate") {
    base = {
      key: "base", label: "Cenário-base", probability: "Alta",
      condition: "Liquidez se mantém em expansão, VIX estável e fluxos institucionais positivos",
      trigger: "Continuidade dos níveis atuais de GLS e VIX nas próximas 2-3 semanas",
      btcImpact: "BTC em tendência construtiva, com correções administráveis (-8 a -12%)",
      assetsImpact: "Ações líderes e crypto seguem o ciclo; ouro neutro; renda fixa de carrego",
      posture: "Manter exposição a risco com gestão de tamanho",
    };
  } else if (regime === "flat_to_tightening") {
    base = {
      key: "base", label: "Cenário-base", probability: "Alta",
      condition: "Liquidez sem direção clara; mercado lateral com dispersão setorial",
      trigger: "GLS oscilando entre 35-50 e VIX entre 16-22",
      btcImpact: "BTC em range, sem catalisador para rompimento direcional",
      assetsImpact: "Rotação setorial, valor sobre crescimento; ouro como hedge parcial",
      posture: "Caixa estratégico, seletividade alta, evitar posições direcionais grandes",
    };
  } else {
    base = {
      key: "base", label: "Cenário-base", probability: "Alta",
      condition: "Aperto severo persiste; risco macro elevado dominando preços",
      trigger: "GLS abaixo de 35 e VIX acima de 25 sustentados",
      btcImpact: "BTC pressionado, suportes técnicos sob teste constante",
      assetsImpact: "Caixa USD e ouro favorecidos; crédito e small caps sob stress",
      posture: "Defensiva — preservação patrimonial em primeiro lugar",
    };
  }

  // BULL — quebra para o lado positivo
  const bull: Scenario = {
    key: "bull", label: "Cenário bullish", probability: stance.startsWith("risk_on") ? "Média" : "Baixa",
    condition: "Aceleração da liquidez global + queda relevante do VIX",
    trigger: `GLS > ${Math.min(75, Math.round(gls + 12))} e VIX < ${Math.max(13, Math.round(vix - 5))} em 5 sessões`,
    btcImpact: "BTC quebra resistência relevante e busca novas máximas (+20 a +35%)",
    assetsImpact: "Ações de risco lideram; crypto majoritárias e altcoins de qualidade; ouro lateral",
    posture: "Ofensivo — adicionar exposição a líderes em pullbacks rasos",
  };

  // BEAR — invalidação positiva ou stress
  const bear: Scenario = {
    key: "bear", label: "Cenário bearish", probability: stance.startsWith("defensive") ? "Média" : "Baixa",
    condition: "Aperto adicional + evento de stress (geopolítico, crédito ou bancário)",
    trigger: `GLS < ${Math.max(20, Math.round(gls - 12))} ou VIX > ${Math.round(vix + 8)} com fluxos saindo`,
    btcImpact: "BTC perde suporte estrutural com correção forte (-20 a -35%)",
    assetsImpact: "Caixa USD e ouro disparam; ações cíclicas e crypto sofrem juntas",
    posture: "Defensivo total — caixa, ouro e desalavancagem completa",
  };

  // INVALIDAÇÃO — o que muda a leitura
  const invalidation: Scenario = {
    key: "invalidation", label: "Invalidação da leitura", probability: "Baixa",
    condition: "Mudança abrupta de regime que desautoriza a postura atual",
    trigger: risk === "high_stress"
      ? "Queda do VIX para < 14 com GLS subindo > 8 pontos em 1 semana"
      : "VIX > 30 em fechamento ou GLS perde > 10 pontos em 5 sessões",
    btcImpact: "Reavaliar tamanho de posição imediatamente",
    assetsImpact: "Rever toda a alocação tática — sair de posições não-core primeiro",
    posture: "Reduzir risco até nova leitura consistente do modelo",
  };

  return [base, bull, bear, invalidation];
}

// ============================================================
// 8. Alocação orientativa por perfil
// ============================================================

export type RiskProfile = "conservative" | "balanced" | "growth" | "aggressive";

export interface AllocationSlice {
  asset: string;
  emoji: string;
  pct: number;
  rationale: string;
}

export interface ProfileAllocation {
  profile: RiskProfile;
  label: string;
  description: string;
  slices: AllocationSlice[];
  totalRisk: number; // 0-100
}

export const PROFILE_META: Record<RiskProfile, { label: string; description: string }> = {
  conservative: { label: "Conservador", description: "Preservação patrimonial em primeiro lugar" },
  balanced: { label: "Equilibrado", description: "Crescimento moderado com proteção" },
  growth: { label: "Arrojado", description: "Crescimento com tolerância a volatilidade" },
  aggressive: { label: "Agressivo macro", description: "Convicção tática alinhada ao ciclo" },
};

export function deriveProfileAllocations(s: DailyLiquiditySignal, stance: Stance): ProfileAllocation[] {
  // Ajusta caixa/risco conforme stance
  const riskMod =
    stance === "risk_on_full" ? +12 :
    stance === "risk_on_gradual" ? +6 :
    stance === "neutral_constructive" ? +2 :
    stance === "neutral_watchful" ? -2 :
    stance === "defensive_partial" ? -10 :
    -20;

  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const normalize = (slices: AllocationSlice[]): AllocationSlice[] => {
    const total = slices.reduce((a, b) => a + b.pct, 0);
    if (total === 0) return slices;
    return slices.map(sl => ({ ...sl, pct: Math.round((sl.pct / total) * 100) }));
  };

  const conservative = normalize([
    { asset: "Renda fixa pós-fixada", emoji: "🛡️", pct: clamp(55 - riskMod * 0.5), rationale: "Núcleo defensivo" },
    { asset: "Caixa USD / Stables", emoji: "💵", pct: clamp(15 - riskMod * 0.3), rationale: "Optionalidade tática" },
    { asset: "Ouro", emoji: "🥇", pct: clamp(15), rationale: "Hedge clássico" },
    { asset: "Ações de qualidade (BR+EUA)", emoji: "📈", pct: clamp(12 + riskMod * 0.5), rationale: "Dividendos e estabilidade" },
    { asset: "BTC", emoji: "₿", pct: clamp(3 + riskMod * 0.3), rationale: "Pequena assimetria" },
  ]);

  const balanced = normalize([
    { asset: "Renda fixa pós-fixada", emoji: "🛡️", pct: clamp(35 - riskMod * 0.4), rationale: "Núcleo defensivo" },
    { asset: "Ações líderes globais", emoji: "📈", pct: clamp(25 + riskMod * 0.6), rationale: "Crescimento de longo prazo" },
    { asset: "Caixa USD / Stables", emoji: "💵", pct: clamp(15 - riskMod * 0.3), rationale: "Reserva tática" },
    { asset: "Ouro", emoji: "🥇", pct: clamp(12), rationale: "Hedge estrutural" },
    { asset: "BTC", emoji: "₿", pct: clamp(8 + riskMod * 0.4), rationale: "Exposição ao ciclo de liquidez" },
    { asset: "Ações BR seletivas", emoji: "🇧🇷", pct: clamp(5 + riskMod * 0.2), rationale: "Beta emergente" },
  ]);

  const growth = normalize([
    { asset: "Ações líderes globais", emoji: "📈", pct: clamp(35 + riskMod * 0.7), rationale: "Beta de mercado" },
    { asset: "BTC", emoji: "₿", pct: clamp(18 + riskMod * 0.6), rationale: "Convicção macro central" },
    { asset: "Renda fixa", emoji: "🛡️", pct: clamp(20 - riskMod * 0.3), rationale: "Carrego e ballast" },
    { asset: "Ações BR / emergentes", emoji: "🇧🇷", pct: clamp(12 + riskMod * 0.3), rationale: "Beta emergente" },
    { asset: "Ouro", emoji: "🥇", pct: clamp(8), rationale: "Hedge tático" },
    { asset: "Caixa USD / Stables", emoji: "💵", pct: clamp(7 - riskMod * 0.2), rationale: "Munição para quedas" },
  ]);

  const aggressive = normalize([
    { asset: "BTC + crypto líderes", emoji: "₿", pct: clamp(35 + riskMod * 0.8), rationale: "Tese macro principal" },
    { asset: "Ações líderes globais", emoji: "📈", pct: clamp(30 + riskMod * 0.5), rationale: "Beta de mercado alto" },
    { asset: "Ações BR / emergentes", emoji: "🇧🇷", pct: clamp(15 + riskMod * 0.3), rationale: "Beta agressivo" },
    { asset: "Caixa USD / Stables", emoji: "💵", pct: clamp(10 - riskMod * 0.2), rationale: "Pólvora seca" },
    { asset: "Ouro", emoji: "🥇", pct: clamp(5), rationale: "Hedge mínimo" },
    { asset: "Renda fixa", emoji: "🛡️", pct: clamp(5 - riskMod * 0.1), rationale: "Liquidez base" },
  ]);

  const totalRisk = (slices: AllocationSlice[]) => Math.round(
    slices.filter(sl => sl.asset.includes("BTC") || sl.asset.includes("Ações") || sl.asset.includes("crypto"))
      .reduce((a, b) => a + b.pct, 0)
  );

  return [
    { profile: "conservative", ...PROFILE_META.conservative, slices: conservative, totalRisk: totalRisk(conservative) },
    { profile: "balanced", ...PROFILE_META.balanced, slices: balanced, totalRisk: totalRisk(balanced) },
    { profile: "growth", ...PROFILE_META.growth, slices: growth, totalRisk: totalRisk(growth) },
    { profile: "aggressive", ...PROFILE_META.aggressive, slices: aggressive, totalRisk: totalRisk(aggressive) },
  ];
}

// ============================================================
// 9. Backtest determinístico do sinal BTC
// ============================================================

export interface BacktestResult {
  totalDays: number;
  evaluatedDays: number;
  wins: number;
  losses: number;
  neutrals: number;
  winRate: number;            // 0..100
  avgWinPct: number;          // % médio quando acerta
  avgLossPct: number;         // % médio quando erra
  payoff: number;             // |avgWin/avgLoss|
  maxDrawdownPct: number;     // pior queda em janela de sinais
  byRegime: Record<string, { count: number; wins: number; winRate: number }>;
  by7d: number;               // win rate olhando 7d à frente
  by30d: number;              // win rate olhando 30d à frente
}

/**
 * Backtest simples sobre o histórico em memória.
 * Compara sinal BTC do dia D com a direção do preço no dia D+1.
 * - overweight + alta = win
 * - underweight + queda = win
 * - neutral = ignora (não conta)
 */
export function runBacktest(signals: DailyLiquiditySignal[]): BacktestResult {
  // signals: ordem desc (mais recente primeiro). Reordeno asc para iterar.
  const asc = [...signals].sort((a, b) => a.date.localeCompare(b.date));
  let wins = 0, losses = 0, neutrals = 0;
  const winsPct: number[] = [];
  const lossesPct: number[] = [];
  const byRegime: Record<string, { count: number; wins: number; winRate: number }> = {};

  let evaluated = 0;
  let peak = -Infinity, maxDD = 0, equity = 100;

  for (let i = 0; i < asc.length - 1; i++) {
    const today = asc[i];
    const tomorrow = asc[i + 1];
    const sig = today.btc_signal;
    const p0 = Number(today.btc_price_usd);
    const p1 = Number(tomorrow.btc_price_usd);
    if (!p0 || !p1 || !sig) continue;
    const change = ((p1 - p0) / p0) * 100;

    const regime = today.liquidity_regime || "unknown";
    if (!byRegime[regime]) byRegime[regime] = { count: 0, wins: 0, winRate: 0 };

    if (sig === "neutral" || sig === "neutral_plus" || sig === "neutral_minus") {
      neutrals++;
      continue;
    }
    evaluated++;
    byRegime[regime].count++;

    const isWin =
      ((sig === "overweight") && change > 0) ||
      ((sig === "underweight") && change < 0);

    if (isWin) {
      wins++;
      byRegime[regime].wins++;
      winsPct.push(Math.abs(change));
      equity *= (1 + Math.abs(change) / 100);
    } else {
      losses++;
      lossesPct.push(Math.abs(change));
      equity *= (1 - Math.abs(change) / 100);
    }
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDD) maxDD = dd;
  }

  // Janelas 7d / 30d
  const horizonWinRate = (h: number) => {
    let w = 0, n = 0;
    for (let i = 0; i + h < asc.length; i++) {
      const sig = asc[i].btc_signal;
      if (!sig || sig.includes("neutral")) continue;
      const p0 = Number(asc[i].btc_price_usd);
      const ph = Number(asc[i + h].btc_price_usd);
      if (!p0 || !ph) continue;
      n++;
      const ch = ((ph - p0) / p0);
      if ((sig === "overweight" && ch > 0) || (sig === "underweight" && ch < 0)) w++;
    }
    return n > 0 ? Math.round((w / n) * 100) : 0;
  };

  const avgWin = winsPct.length > 0 ? winsPct.reduce((a, b) => a + b, 0) / winsPct.length : 0;
  const avgLoss = lossesPct.length > 0 ? lossesPct.reduce((a, b) => a + b, 0) / lossesPct.length : 0;

  Object.keys(byRegime).forEach(k => {
    byRegime[k].winRate = byRegime[k].count > 0 ? Math.round((byRegime[k].wins / byRegime[k].count) * 100) : 0;
  });

  return {
    totalDays: signals.length,
    evaluatedDays: evaluated,
    wins, losses, neutrals,
    winRate: evaluated > 0 ? Math.round((wins / evaluated) * 100) : 0,
    avgWinPct: Number(avgWin.toFixed(2)),
    avgLossPct: Number(avgLoss.toFixed(2)),
    payoff: avgLoss > 0 ? Number((avgWin / avgLoss).toFixed(2)) : 0,
    maxDrawdownPct: Number(maxDD.toFixed(1)),
    byRegime,
    by7d: horizonWinRate(7),
    by30d: horizonWinRate(30),
  };
}

// ============================================================
// 10. Backtest customizável (janela / regime / confiança)
// ============================================================

export interface BacktestOptions {
  windowDays?: number;          // janela de avaliação (limita signals analisados)
  horizonDays?: number;         // horizonte forward para win/loss (1, 7, 30)
  regimeFilter?: string | null; // só conta dias nesse regime
  minConfidence?: number;       // 0..1 — só conta dias com confiança >= X
}

export function runBacktestCustom(signals: DailyLiquiditySignal[], opts: BacktestOptions = {}): BacktestResult {
  const win = opts.windowDays ?? signals.length;
  const horizon = Math.max(1, opts.horizonDays ?? 1);
  const minConf = opts.minConfidence ?? 0;
  const regime = opts.regimeFilter ?? null;

  const filtered = signals.slice(0, win);
  const asc = [...filtered].sort((a, b) => a.date.localeCompare(b.date));

  let wins = 0, losses = 0, neutrals = 0;
  const winsPct: number[] = [];
  const lossesPct: number[] = [];
  const byRegime: Record<string, { count: number; wins: number; winRate: number }> = {};
  let evaluated = 0;
  let peak = -Infinity, maxDD = 0, equity = 100;

  for (let i = 0; i + horizon < asc.length; i++) {
    const today = asc[i];
    const future = asc[i + horizon];
    const sig = today.btc_signal;
    const conf = Number(today.confidence ?? 0);
    const reg = today.liquidity_regime || "unknown";
    const p0 = Number(today.btc_price_usd);
    const p1 = Number(future.btc_price_usd);
    if (!p0 || !p1 || !sig) continue;
    if (regime && reg !== regime) continue;
    if (conf < minConf) continue;
    if (sig === "neutral" || sig === "neutral_plus" || sig === "neutral_minus") {
      neutrals++; continue;
    }
    const change = ((p1 - p0) / p0) * 100;
    if (!byRegime[reg]) byRegime[reg] = { count: 0, wins: 0, winRate: 0 };
    evaluated++;
    byRegime[reg].count++;
    const isWin = ((sig === "overweight") && change > 0) || ((sig === "underweight") && change < 0);
    if (isWin) {
      wins++; byRegime[reg].wins++;
      winsPct.push(Math.abs(change));
      equity *= (1 + Math.abs(change) / 100);
    } else {
      losses++;
      lossesPct.push(Math.abs(change));
      equity *= (1 - Math.abs(change) / 100);
    }
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDD) maxDD = dd;
  }

  const avgWin = winsPct.length > 0 ? winsPct.reduce((a, b) => a + b, 0) / winsPct.length : 0;
  const avgLoss = lossesPct.length > 0 ? lossesPct.reduce((a, b) => a + b, 0) / lossesPct.length : 0;
  Object.keys(byRegime).forEach(k => {
    byRegime[k].winRate = byRegime[k].count > 0 ? Math.round((byRegime[k].wins / byRegime[k].count) * 100) : 0;
  });

  // Para custom, by7d/by30d não fazem sentido — devolvemos a winRate do horizonte escolhido
  return {
    totalDays: filtered.length,
    evaluatedDays: evaluated,
    wins, losses, neutrals,
    winRate: evaluated > 0 ? Math.round((wins / evaluated) * 100) : 0,
    avgWinPct: Number(avgWin.toFixed(2)),
    avgLossPct: Number(avgLoss.toFixed(2)),
    payoff: avgLoss > 0 ? Number((avgWin / avgLoss).toFixed(2)) : 0,
    maxDrawdownPct: Number(maxDD.toFixed(1)),
    byRegime,
    by7d: 0,
    by30d: 0,
  };
}

// ============================================================
// 11. Score macro composto e EMA-21 (estilo PricedInBitcoin21+)
// ============================================================

export interface CompositePoint {
  date: string;
  rawScore: number;     // -100..+100 — quanto maior, mais supportive
  ema21: number;        // EMA-21 do raw
  btcPrice: number;
  regime: string | null;
  confidence: number;
  classification: "supportive" | "neutral" | "restrictive";
}

/**
 * Constrói o score macro composto a partir dos fatores principais.
 * Cada fator contribui de -25 a +25; soma = -100..+100.
 */
function dayCompositeScore(s: DailyLiquiditySignal): number {
  const gls = Number(s.global_liquidity_index ?? 50);
  const vix = Number(s.vix ?? 18);
  const dxy = Number(s.dxy ?? 103);
  const credit = Number(s.credit_stress_score ?? 30);

  const glsScore = ((gls - 50) / 50) * 25;          // gls=75 -> +12.5
  const vixScore = ((20 - vix) / 20) * 25;           // vix=14 -> +7.5
  const dxyScore = ((104 - dxy) / 4) * 25;           // dxy=100 -> +25
  const creditScore = ((40 - credit) / 40) * 25;     // credit=20 -> +12.5

  return Math.max(-100, Math.min(100, glsScore + vixScore + dxyScore + creditScore));
}

export function computeCompositeSeries(signals: DailyLiquiditySignal[], emaPeriod = 21): CompositePoint[] {
  // ordem ascendente para EMA correta
  const asc = [...signals].sort((a, b) => a.date.localeCompare(b.date));
  const k = 2 / (emaPeriod + 1);
  let prevEma: number | null = null;
  const out: CompositePoint[] = [];

  for (const s of asc) {
    const raw = dayCompositeScore(s);
    const ema = prevEma === null ? raw : raw * k + prevEma * (1 - k);
    prevEma = ema;
    const classification: CompositePoint["classification"] =
      ema > 15 ? "supportive" : ema < -15 ? "restrictive" : "neutral";
    out.push({
      date: s.date,
      rawScore: Number(raw.toFixed(1)),
      ema21: Number(ema.toFixed(1)),
      btcPrice: Number(s.btc_price_usd ?? 0),
      regime: s.liquidity_regime,
      confidence: Number(s.confidence ?? 0),
      classification,
    });
  }
  return out;
}

// ============================================================
// 12. Análise de viés do diário de teses
// ============================================================

import type { SignalThesis } from "./signal-storage";

export interface BiasFinding {
  key: "overconfidence" | "recency" | "anchoring" | "consistency" | "frequency" | "diversity";
  severity: "low" | "medium" | "high";
  title: string;
  description: string;
  suggestion: string;
}

export interface BiasReport {
  totalTheses: number;
  daysCovered: number;
  findings: BiasFinding[];
  stanceDistribution: Record<string, number>;
  avgConfidence: number;
  consistencyScore: number; // 0..100 — quanto mais consistente, maior
}

export function analyzeBiases(theses: SignalThesis[]): BiasReport {
  if (theses.length === 0) {
    return {
      totalTheses: 0, daysCovered: 0, findings: [],
      stanceDistribution: {}, avgConfidence: 0, consistencyScore: 0,
    };
  }

  const sorted = [...theses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const findings: BiasFinding[] = [];

  // Distribuição de stance
  const dist: Record<string, number> = {};
  sorted.forEach(t => { dist[t.stance] = (dist[t.stance] ?? 0) + 1; });
  const dominantStance = Object.entries(dist).sort((a, b) => b[1] - a[1])[0];
  const dominantPct = (dominantStance[1] / sorted.length) * 100;

  // Confiança média
  const avgConf = sorted.reduce((a, b) => a + b.confidence, 0) / sorted.length;
  const highConf = sorted.filter(t => t.confidence >= 0.75).length;

  // Dias cobertos
  const dates = new Set(sorted.map(t => t.date));
  const daysCovered = dates.size;

  // 1. Overconfidence — muitas teses com alta confiança no mesmo período
  if (highConf / sorted.length > 0.6 && sorted.length >= 5) {
    findings.push({
      key: "overconfidence",
      severity: "high",
      title: "Excesso de confiança",
      description: `${Math.round((highConf / sorted.length) * 100)}% das suas teses foram registradas com confiança ≥ 75%. Mercados macro raramente justificam tanta certeza.`,
      suggestion: "Reserve confiança alta apenas para regimes extremos. Use 50–65% como banda padrão.",
    });
  }

  // 2. Recency bias — todas teses concentradas nos últimos 5 dias
  if (sorted.length >= 8 && daysCovered <= 5) {
    findings.push({
      key: "recency",
      severity: "medium",
      title: "Viés de recência",
      description: `${sorted.length} teses em apenas ${daysCovered} dias. Você pode estar reagindo demais a movimentos curtos.`,
      suggestion: "Aguarde ao menos 2-3 sessões para validar mudanças de leitura macro.",
    });
  }

  // 3. Anchoring — mesma stance dominante em > 80% dos registros
  if (dominantPct > 80 && sorted.length >= 6) {
    findings.push({
      key: "anchoring",
      severity: "high",
      title: "Ancoragem em uma tese",
      description: `${Math.round(dominantPct)}% das teses têm a mesma postura ("${dominantStance[0]}"). Você pode estar ignorando sinais contrários.`,
      suggestion: "Force-se a articular o cenário invalidador da sua tese atual em cada nova entrada.",
    });
  }

  // 4. Consistency check — flips frequentes em dias seguidos
  let flips = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].stance !== sorted[i + 1].stance) flips++;
  }
  const flipRate = sorted.length > 1 ? flips / (sorted.length - 1) : 0;
  if (flipRate > 0.6 && sorted.length >= 5) {
    findings.push({
      key: "consistency",
      severity: "medium",
      title: "Inconsistência tática",
      description: `${Math.round(flipRate * 100)}% das teses consecutivas mudam de postura. Sua leitura macro está oscilando muito.`,
      suggestion: "Defina critérios objetivos para mudar postura (regime, GLS, VIX). Evite mudanças por ruído de preço.",
    });
  }

  // 5. Frequency — muito ou pouco diário
  if (sorted.length >= 30) {
    findings.push({
      key: "frequency",
      severity: "low",
      title: "Cadência elevada de registros",
      description: `${sorted.length} teses no diário — útil para análise estatística, mas verifique se cada entrada agrega valor.`,
      suggestion: "Use o diário para mudanças relevantes ou eventos macro, não como log diário automático.",
    });
  }

  // 6. Diversity — todas teses no mesmo regime
  const uniqueRegimes = new Set(sorted.map(t => t.regime).filter(Boolean));
  if (uniqueRegimes.size === 1 && sorted.length >= 5) {
    findings.push({
      key: "diversity",
      severity: "low",
      title: "Ciclo único registrado",
      description: `Todas as teses foram feitas no regime "${[...uniqueRegimes][0]}". Aguarde mudança de regime para enriquecer sua base.`,
      suggestion: "Continue registrando — a base ficará mais útil com diversidade de cenários.",
    });
  }

  return {
    totalTheses: sorted.length,
    daysCovered,
    findings,
    stanceDistribution: dist,
    avgConfidence: Number(avgConf.toFixed(2)),
    consistencyScore: Math.round((1 - flipRate) * 100),
  };
}
