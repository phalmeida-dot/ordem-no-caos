export function generateSampleSignal(userId: string) {
  const btcPrice = 95000 + Math.random() * 15000;
  const goldPrice = 2300 + Math.random() * 300;
  const gls = 40 + Math.random() * 30;
  const dxy = 102 + Math.random() * 5;
  const vix = 14 + Math.random() * 12;
  const btcVol = 15 + Math.random() * 25;
  const fundingRate = (Math.random() - 0.3) * 0.05;
  const monetaryEasing = 40 + Math.random() * 30;
  const creditStress = 25 + Math.random() * 35;
  const dateStr = new Date().toISOString().split("T")[0];

  // Dynamic confidence based on multiple inputs (mirrors edge function logic)
  const confBase: Record<string, number> = { expansion_strong: 0.80, expansion_moderate: 0.70, flat_to_tightening: 0.55, tightening_severe: 0.65 };
  const regime = gls > 65 ? "expansion_strong" : gls > 50 ? "expansion_moderate" : gls > 35 ? "flat_to_tightening" : "tightening_severe";
  const base = confBase[regime] || 0.6;
  const vixPenalty = vix / 100;
  const volPenalty = Math.min(btcVol / 200, 0.15);
  const fundingBonus = Math.abs(fundingRate) < 0.01 ? 0.05 : -0.02;
  const confidence = Math.min(0.95, Math.max(0.3, base * (1 - vixPenalty) + fundingBonus - volPenalty));

  return [{
    user_id: userId, date: dateStr,
    btc_price_usd: Math.round(btcPrice), btc_vol_30d: btcVol,
    btc_funding_rate: fundingRate, gold_price_usd: Math.round(goldPrice),
    dxy: Number(dxy.toFixed(1)), ust10y_yield: 4.0 + Math.random() * 0.8,
    vix: Number(vix.toFixed(1)), move_index: 85 + Math.random() * 40,
    global_liquidity_index: Number(gls.toFixed(1)),
    gls_30d_change: (Math.random() - 0.3) * 8, gls_90d_change: (Math.random() - 0.2) * 15,
    debt_to_liquidity_ratio: 0.8 + Math.random() * 0.6,
    btc_etf_flow_usd: (Math.random() - 0.3) * 500e6,
    gold_etf_flow_usd: (Math.random() - 0.4) * 200e6,
    geopolitical_risk_score: 30 + Math.random() * 40,
    monetary_easing_score: monetaryEasing,
    credit_stress_score: creditStress,
    confidence: Math.round(confidence * 100) / 100,
    btc_signal: gls > 60 ? "overweight" : gls < 40 ? "underweight" : "neutral",
    usd_signal: dxy > 106 ? "overweight" : dxy < 101 ? "underweight" : "neutral",
    liquidity_regime: regime,
    macro_risk_regime: vix > 25 ? "high_stress" : vix > 18 ? "medium_stress" : "low_stress",
    notes: JSON.stringify([`Sinal gerado automaticamente.`, `GLS: ${gls.toFixed(1)} | VIX: ${vix.toFixed(1)} | DXY: ${dxy.toFixed(1)}`]),
  }];
}
