export type LiquidityRegime =
  | "expansion_strong"
  | "expansion_moderate"
  | "flat_to_tightening"
  | "tightening_severe";

export type MacroRiskRegime = "high_stress" | "medium_stress" | "low_stress";
export type AssetSignal = "overweight" | "neutral_plus" | "neutral" | "neutral_minus" | "underweight";
export type UsdSignal = "overweight" | "neutral_plus" | "neutral" | "underweight";

export interface DailyLiquiditySignal {
  id: string;
  user_id: string;
  date: string;
  btc_price_usd: number;
  btc_vol_30d: number;
  btc_funding_rate: number;
  gold_price_usd: number;
  dxy: number;
  ust10y_yield: number;
  vix: number;
  move_index: number;
  global_liquidity_index: number;
  gls_30d_change: number;
  gls_90d_change: number;
  debt_to_liquidity_ratio: number;
  btc_etf_flow_usd: number;
  gold_etf_flow_usd: number;
  geopolitical_risk_score: number;
  monetary_easing_score: number;
  credit_stress_score: number;
  liquidity_regime: LiquidityRegime;
  macro_risk_regime: MacroRiskRegime;
  btc_signal: AssetSignal;
  usd_signal: UsdSignal;
  confidence: number;
  notes: string[];
  created_at: string;
}

export const REGIME_LABELS: Record<LiquidityRegime, string> = {
  expansion_strong: "Expansão Forte",
  expansion_moderate: "Expansão Moderada",
  flat_to_tightening: "Flat / Aperto",
  tightening_severe: "Aperto Severo",
};

export const RISK_LABELS: Record<MacroRiskRegime, string> = {
  high_stress: "Alto Stress",
  medium_stress: "Stress Médio",
  low_stress: "Baixo Stress",
};

export const SIGNAL_LABELS: Record<string, string> = {
  overweight: "Overweight",
  neutral_plus: "Neutral+",
  neutral: "Neutral",
  neutral_minus: "Neutral−",
  underweight: "Underweight",
};
