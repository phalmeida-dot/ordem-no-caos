/**
 * Motores financeiros puros e 100% offline do Ordem no Caos.
 * Todas as cotações, yields e taxas são premissas editáveis — nenhuma API externa é chamada.
 */

import { getMeta, setMeta } from "@/offline/localDb";

// ============================================================================
// 1. META DE DIVIDENDOS (US$ 2.000/mês líquidos — carteira real + aportes JEPI/JEPQ)
// ============================================================================

export interface DividendHolding {
  ticker: string;
  name: string;
  shares: number;
  /** Preço unitário em USD (premissa editável) */
  priceUsd: number;
  /** Dividend Yield anual bruto em % (premissa editável) */
  annualYieldPct: number;
  /** Frequência informativa */
  frequency: "mensal" | "trimestral" | "sem-dividendo";
  /** Permite receber novos aportes mensais (regra 15/12/2026: somente JEPI e JEPQ) */
  eligibleForNewContributions?: boolean;
  note?: string;
}

export interface DividendGoalConfig {
  holdings: DividendHolding[];
  /** Meta de renda líquida mensal em USD */
  targetNetMonthlyUsd: number;
  /** Aporte mensal pessoal em USD (aplicado 100% em JEPI e JEPQ) */
  monthlyContributionUsd: number;
  /** % do aporte destinado a JEPI (restante vai para JEPQ) */
  jepiSplitPct: number;
  /** Alíquota de retenção de IR na fonte nos EUA (%) — padrão 30% */
  withholdingTaxPct: number;
  /** Reinvestir dividendos líquidos automaticamente em JEPI/JEPQ */
  reinvestDividends: boolean;
  /** Crescimento anual estimado de dividendos/preço (%) — padrão 0% conservador */
  annualDividendGrowthPct: number;
  /** Câmbio USD/BRL apenas para exibição informativa em reais */
  usdBrlRate: number;
  /** Aporte mensal extra opcional em USD (ex.: vindo da folga pós-quitação HR-V) */
  extraMonthlyUsd: number;
  /** Data base YYYY-MM para projeção */
  startMonth: string;
}

export interface HoldingSnapshot {
  ticker: string;
  name: string;
  shares: number;
  priceUsd: number;
  annualYieldPct: number;
  valueUsd: number;
  grossMonthlyUsd: number;
  taxMonthlyUsd: number;
  netMonthlyUsd: number;
  weightPct: number;
  incomeSharePct: number;
  frequency: DividendHolding["frequency"];
  eligibleForNewContributions: boolean;
}

export interface DividendMonthPoint {
  monthIndex: number;
  dateLabel: string;
  isoMonth: string;
  jepiShares: number;
  jepqShares: number;
  portfolioValueUsd: number;
  grossMonthlyUsd: number;
  netMonthlyUsd: number;
  netMonthlyBrl: number;
  cumulativeContributedUsd: number;
  cumulativeReinvestedUsd: number;
  progressPct: number;
  goalReached: boolean;
}

export interface DividendGoalSimulation {
  current: {
    totalValueUsd: number;
    totalValueBrl: number;
    grossMonthlyUsd: number;
    taxMonthlyUsd: number;
    netMonthlyUsd: number;
    netMonthlyBrl: number;
    weightedGrossYieldPct: number;
    weightedNetYieldPct: number;
    progressPct: number;
    gapNetMonthlyUsd: number;
    holdings: HoldingSnapshot[];
  };
  monthsToGoal: number | null;
  goalDateLabel: string | null;
  goalIsoMonth: string | null;
  /** Meses sem reinvestimento de dividendos (para mostrar o ganho do DRIP) */
  monthsToGoalWithoutDrip: number | null;
  monthsSavedByDrip: number | null;
  series: DividendMonthPoint[];
}

export const DEFAULT_DIVIDEND_HOLDINGS: DividendHolding[] = [
  {
    ticker: "STRD",
    name: "Strategy 10% Series A Stride Preferred",
    shares: 223.36,
    priceUsd: 85.0,
    annualYieldPct: 10.0,
    frequency: "trimestral",
    eligibleForNewContributions: false,
    note: "Posição real (15/12/2026) · preço/yield são premissas editáveis",
  },
  {
    ticker: "STRC",
    name: "Strategy Variable Rate Series A Stretch",
    shares: 115.66,
    priceUsd: 100.0,
    annualYieldPct: 9.0,
    frequency: "mensal",
    eligibleForNewContributions: false,
    note: "Posição real (15/12/2026) · preço/yield são premissas editáveis",
  },
  {
    ticker: "JEPI",
    name: "JPMorgan Equity Premium Income ETF",
    shares: 309.49,
    priceUsd: 58.0,
    annualYieldPct: 7.5,
    frequency: "mensal",
    eligibleForNewContributions: true,
    note: "Recebe aportes novos (regra 15/12/2026)",
  },
  {
    ticker: "JEPQ",
    name: "JPMorgan Nasdaq Equity Premium Income ETF",
    shares: 99.41,
    priceUsd: 56.0,
    annualYieldPct: 9.5,
    frequency: "mensal",
    eligibleForNewContributions: true,
    note: "Recebe aportes novos (regra 15/12/2026)",
  },
  {
    ticker: "O",
    name: "Realty Income Corp (REIT)",
    shares: 51.95,
    priceUsd: 56.0,
    annualYieldPct: 5.5,
    frequency: "mensal",
    eligibleForNewContributions: false,
    note: "Posição real (15/12/2026) · preço/yield são premissas editáveis",
  },
  {
    ticker: "BTC",
    name: "Bitcoin (reserva de valor · sem dividendo)",
    shares: 0,
    priceUsd: 0,
    annualYieldPct: 0,
    frequency: "sem-dividendo",
    eligibleForNewContributions: false,
    note: "Opcional: informe sua quantidade e cotação se quiser somar ao patrimônio",
  },
  {
    ticker: "SPCX",
    name: "SpaceX / posição sem dividendo",
    shares: 0,
    priceUsd: 0,
    annualYieldPct: 0,
    frequency: "sem-dividendo",
    eligibleForNewContributions: false,
    note: "Opcional: informe sua quantidade e valor se quiser somar ao patrimônio",
  },
];

export const DEFAULT_DIVIDEND_GOAL_CONFIG: DividendGoalConfig = {
  holdings: DEFAULT_DIVIDEND_HOLDINGS,
  targetNetMonthlyUsd: 2000,
  monthlyContributionUsd: 1800,
  jepiSplitPct: 50,
  withholdingTaxPct: 30,
  reinvestDividends: true,
  annualDividendGrowthPct: 0,
  usdBrlRate: 5.85,
  extraMonthlyUsd: 0,
  startMonth: "2026-12",
};

const PT_MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function addMonthsToIso(startIsoMonth: string, offset: number): { isoMonth: string; label: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(startIsoMonth);
  const baseYear = match ? Number(match[1]) : 2026;
  const baseMonth = match ? Number(match[2]) - 1 : 11;
  const total = baseYear * 12 + baseMonth + offset;
  const year = Math.floor(total / 12);
  const monthIdx = ((total % 12) + 12) % 12;
  const mm = String(monthIdx + 1).padStart(2, "0");
  return {
    isoMonth: `${year}-${mm}`,
    label: `${PT_MONTHS[monthIdx]}/${year}`,
  };
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function runDividendProjection(
  config: DividendGoalConfig,
  reinvestOverride: boolean,
  maxMonths = 240,
): { series: DividendMonthPoint[]; monthsToGoal: number | null; goalDateLabel: string | null; goalIsoMonth: string | null } {
  const taxRate = clamp(config.withholdingTaxPct, 0, 100) / 100;
  const jepiSplit = clamp(config.jepiSplitPct, 0, 100) / 100;
  const jepqSplit = 1 - jepiSplit;
  const target = Math.max(1, config.targetNetMonthlyUsd);
  const monthlyContrib = Math.max(0, config.monthlyContributionUsd) + Math.max(0, config.extraMonthlyUsd);
  const monthlyGrowthFactor = Math.pow(1 + clamp(config.annualDividendGrowthPct, -20, 30) / 100, 1 / 12);
  const usdBrl = Math.max(0.01, config.usdBrlRate);

  // Separa JEPI, JEPQ e demais ativos (regra: novos aportes vão SOMENTE para JEPI e JEPQ)
  const jepiHolding = config.holdings.find((h) => h.ticker.toUpperCase() === "JEPI");
  const jepqHolding = config.holdings.find((h) => h.ticker.toUpperCase() === "JEPQ");
  const otherHoldings = config.holdings.filter(
    (h) => h.ticker.toUpperCase() !== "JEPI" && h.ticker.toUpperCase() !== "JEPQ",
  );

  let jepiShares = Math.max(0, jepiHolding?.shares ?? 0);
  let jepqShares = Math.max(0, jepqHolding?.shares ?? 0);
  const jepiPrice = Math.max(0.01, jepiHolding?.priceUsd ?? 58);
  const jepqPrice = Math.max(0.01, jepqHolding?.priceUsd ?? 56);
  const jepiYield = Math.max(0, jepiHolding?.annualYieldPct ?? 7.5) / 100;
  const jepqYield = Math.max(0, jepqHolding?.annualYieldPct ?? 9.5) / 100;

  const otherValueBase = otherHoldings.reduce(
    (sum, h) => sum + Math.max(0, h.shares) * Math.max(0, h.priceUsd),
    0,
  );
  const otherGrossMonthlyBase = otherHoldings.reduce(
    (sum, h) => sum + (Math.max(0, h.shares) * Math.max(0, h.priceUsd) * (Math.max(0, h.annualYieldPct) / 100)) / 12,
    0,
  );

  const series: DividendMonthPoint[] = [];
  let cumulativeContributedUsd = 0;
  let cumulativeReinvestedUsd = 0;
  let monthsToGoal: number | null = null;
  let goalDateLabel: string | null = null;
  let goalIsoMonth: string | null = null;

  for (let m = 0; m <= maxMonths; m++) {
    const growthMult = Math.pow(monthlyGrowthFactor, m);
    const jepiGross = (jepiShares * jepiPrice * jepiYield * growthMult) / 12;
    const jepqGross = (jepqShares * jepqPrice * jepqYield * growthMult) / 12;
    const otherGross = otherGrossMonthlyBase * growthMult;
    const grossMonthlyUsd = jepiGross + jepqGross + otherGross;
    const netMonthlyUsd = grossMonthlyUsd * (1 - taxRate);
    const portfolioValueUsd = otherValueBase + jepiShares * jepiPrice + jepqShares * jepqPrice;
    const { isoMonth, label } = addMonthsToIso(config.startMonth, m);
    const goalReached = netMonthlyUsd >= target;

    if (goalReached && monthsToGoal === null) {
      monthsToGoal = m;
      goalDateLabel = label;
      goalIsoMonth = isoMonth;
    }

    series.push({
      monthIndex: m,
      dateLabel: label,
      isoMonth,
      jepiShares,
      jepqShares,
      portfolioValueUsd,
      grossMonthlyUsd,
      netMonthlyUsd,
      netMonthlyBrl: netMonthlyUsd * usdBrl,
      cumulativeContributedUsd,
      cumulativeReinvestedUsd,
      progressPct: Math.min(999, (netMonthlyUsd / target) * 100),
      goalReached,
    });

    // Se já passou 12 meses após bater a meta e já temos pelo menos 24 meses de curva, para
    if (monthsToGoal !== null && m >= Math.max(24, monthsToGoal + 12)) {
      break;
    }

    // Aporte no fim do mês m (para valer no mês m+1)
    const reinvested = reinvestOverride ? netMonthlyUsd : 0;
    const totalToInvest = monthlyContrib + reinvested;
    jepiShares += (totalToInvest * jepiSplit) / jepiPrice;
    jepqShares += (totalToInvest * jepqSplit) / jepqPrice;
    cumulativeContributedUsd += monthlyContrib;
    cumulativeReinvestedUsd += reinvested;
  }

  return { series, monthsToGoal, goalDateLabel, goalIsoMonth };
}

export function simulateDividendGoal(config: DividendGoalConfig, maxMonths = 240): DividendGoalSimulation {
  const taxRate = clamp(config.withholdingTaxPct, 0, 100) / 100;
  const usdBrl = Math.max(0.01, config.usdBrlRate);
  const target = Math.max(1, config.targetNetMonthlyUsd);

  const rawSnapshots = config.holdings.map((h) => {
    const shares = Math.max(0, h.shares);
    const priceUsd = Math.max(0, h.priceUsd);
    const annualYieldPct = Math.max(0, h.annualYieldPct);
    const valueUsd = shares * priceUsd;
    const grossMonthlyUsd = (valueUsd * (annualYieldPct / 100)) / 12;
    const taxMonthlyUsd = grossMonthlyUsd * taxRate;
    const netMonthlyUsd = grossMonthlyUsd - taxMonthlyUsd;
    return {
      ticker: h.ticker,
      name: h.name,
      shares,
      priceUsd,
      annualYieldPct,
      valueUsd,
      grossMonthlyUsd,
      taxMonthlyUsd,
      netMonthlyUsd,
      frequency: h.frequency,
      eligibleForNewContributions: Boolean(h.eligibleForNewContributions),
    };
  });

  const totalValueUsd = rawSnapshots.reduce((s, h) => s + h.valueUsd, 0);
  const grossMonthlyUsd = rawSnapshots.reduce((s, h) => s + h.grossMonthlyUsd, 0);
  const taxMonthlyUsd = rawSnapshots.reduce((s, h) => s + h.taxMonthlyUsd, 0);
  const netMonthlyUsd = rawSnapshots.reduce((s, h) => s + h.netMonthlyUsd, 0);

  const holdings: HoldingSnapshot[] = rawSnapshots.map((h) => ({
    ...h,
    weightPct: totalValueUsd > 0 ? (h.valueUsd / totalValueUsd) * 100 : 0,
    incomeSharePct: netMonthlyUsd > 0 ? (h.netMonthlyUsd / netMonthlyUsd) * 100 : 0,
  }));

  const weightedGrossYieldPct = totalValueUsd > 0 ? ((grossMonthlyUsd * 12) / totalValueUsd) * 100 : 0;
  const weightedNetYieldPct = totalValueUsd > 0 ? ((netMonthlyUsd * 12) / totalValueUsd) * 100 : 0;

  const mainRun = runDividendProjection(config, config.reinvestDividends, maxMonths);
  const noDripRun = config.reinvestDividends
    ? runDividendProjection(config, false, maxMonths)
    : mainRun;

  const monthsSavedByDrip =
    config.reinvestDividends && mainRun.monthsToGoal !== null && noDripRun.monthsToGoal !== null
      ? Math.max(0, noDripRun.monthsToGoal - mainRun.monthsToGoal)
      : null;

  return {
    current: {
      totalValueUsd,
      totalValueBrl: totalValueUsd * usdBrl,
      grossMonthlyUsd,
      taxMonthlyUsd,
      netMonthlyUsd,
      netMonthlyBrl: netMonthlyUsd * usdBrl,
      weightedGrossYieldPct,
      weightedNetYieldPct,
      progressPct: (netMonthlyUsd / target) * 100,
      gapNetMonthlyUsd: Math.max(0, target - netMonthlyUsd),
      holdings,
    },
    monthsToGoal: mainRun.monthsToGoal,
    goalDateLabel: mainRun.goalDateLabel,
    goalIsoMonth: mainRun.goalIsoMonth,
    monthsToGoalWithoutDrip: noDripRun.monthsToGoal,
    monthsSavedByDrip,
    series: mainRun.series,
  };
}

// ============================================================================
// 2. COMPARADOR RESERVA BRL × USD (Caixinha Mercado Pago vs. Wise Rende+)
// ============================================================================

export interface ReserveComparisonConfig {
  /** Valor inicial já reservado (BRL) */
  initialBrl: number;
  /** Aporte mensal em BRL (padrão R$ 10.000) */
  monthlyContributionBrl: number;
  /** Meta de reserva em BRL (padrão R$ 100.000) */
  targetReserveBrl: number;
  /** Horizonte de simulação em meses (padrão 12 meses) */
  horizonMonths: number;
  /** Taxa CDI anual (% a.a., puxada de economicIndices.ts por padrão) */
  cdiAnnualPct: number;
  /** Percentual do CDI da Caixinha Mercado Pago (ex.: 100% ou 105%) */
  mpPercentOfCdi: number;
  /** Cotação inicial do dólar (R$/US$) */
  initialUsdBrl: number;
  /** Variação cambial anual projetada do dólar frente ao real (% a.a.) */
  annualFxAppreciationPct: number;
  /** Rendimento anual em USD do Wise Rende+ (% a.a.) */
  wiseAnnualUsdYieldPct: number;
  /** IOF na remessa para conta em dólar (%) — padrão 1,1% */
  wiseIofPct: number;
  /** Spread/taxa operacional da Wise na conversão (%) — padrão 0,85% */
  wiseSpreadPct: number;
  /** IR sobre rendimentos no exterior (%) — padrão 15% (Lei 14.754/2023) */
  wiseForeignTaxPct: number;
  /** Data base YYYY-MM */
  startMonth: string;
}

export interface ReserveMonthPoint {
  monthIndex: number;
  dateLabel: string;
  totalContributedBrl: number;
  fxRate: number;
  mpGrossBrl: number;
  mpTaxBrl: number;
  mpNetBrl: number;
  wiseBalanceUsd: number;
  wiseNetUsd: number;
  wiseNetBrl: number;
  diffWiseMinusMpBrl: number;
}

export interface ReserveSensitivityRow {
  finalFxRate: number;
  fxChangePct: number;
  mpNetBrl: number;
  wiseNetBrl: number;
  diffBrl: number;
  winner: "wise" | "mp" | "empate";
}

export interface ReserveComparisonResult {
  horizonMonths: number;
  totalContributedBrl: number;
  finalFxRate: number;
  mercadoPago: {
    grossBrl: number;
    taxBrl: number;
    netBrl: number;
    netYieldBrl: number;
    effectiveAnnualReturnPct: number;
    equivalentUsd: number;
    monthsToTarget: number | null;
  };
  wise: {
    totalRemittedUsd: number;
    grossUsd: number;
    taxUsd: number;
    netUsd: number;
    netBrl: number;
    netYieldBrl: number;
    effectiveAnnualReturnBrlPct: number;
    remittanceCostBrl: number;
    monthsToTarget: number | null;
  };
  winner: "wise" | "mp" | "empate";
  advantageBrl: number;
  /** Cotação final do dólar (R$/US$) a partir da qual Wise vence Mercado Pago */
  breakevenFinalFxRate: number;
  /** Variação percentual acumulada do dólar necessária para empate */
  breakevenFxChangePct: number;
  /** Variação anualizada do dólar necessária para empate */
  breakevenAnnualFxPct: number;
  sensitivity: ReserveSensitivityRow[];
  series: ReserveMonthPoint[];
}

export const DEFAULT_RESERVE_CONFIG: ReserveComparisonConfig = {
  initialBrl: 0,
  monthlyContributionBrl: 10000,
  targetReserveBrl: 100000,
  horizonMonths: 12,
  cdiAnnualPct: 12.15,
  mpPercentOfCdi: 100,
  initialUsdBrl: 5.85,
  annualFxAppreciationPct: 6.0,
  wiseAnnualUsdYieldPct: 4.0,
  wiseIofPct: 1.1,
  wiseSpreadPct: 0.85,
  wiseForeignTaxPct: 15.0,
  startMonth: "2026-12",
};

/** Tabela regressiva de IR para renda fixa no Brasil conforme dias corridos */
export function brazilFixedIncomeTaxRate(days: number): number {
  if (days <= 180) return 0.225;
  if (days <= 360) return 0.20;
  if (days <= 720) return 0.175;
  return 0.15;
}

function evaluateReserveAtHorizon(
  config: ReserveComparisonConfig,
  horizon: number,
  overrideFinalFx?: number,
): {
  mpGrossBrl: number;
  mpTaxBrl: number;
  mpNetBrl: number;
  wiseGrossUsd: number;
  wiseTaxUsd: number;
  wiseNetUsd: number;
  wiseNetBrl: number;
  totalRemittedUsd: number;
  remittanceCostBrl: number;
  totalContributedBrl: number;
  finalFx: number;
} {
  const initialBrl = Math.max(0, config.initialBrl);
  const monthlyBrl = Math.max(0, config.monthlyContributionBrl);
  const mpAnnualRate = (Math.max(0, config.cdiAnnualPct) / 100) * (Math.max(0, config.mpPercentOfCdi) / 100);
  const mpMonthlyRate = Math.pow(1 + mpAnnualRate, 1 / 12) - 1;

  const wiseAnnualRate = Math.max(0, config.wiseAnnualUsdYieldPct) / 100;
  const wiseMonthlyRate = Math.pow(1 + wiseAnnualRate, 1 / 12) - 1;
  const remittanceFeeRate = clamp(config.wiseIofPct + config.wiseSpreadPct, 0, 25) / 100;
  const wiseTaxRate = clamp(config.wiseForeignTaxPct, 0, 50) / 100;
  const fx0 = Math.max(0.1, config.initialUsdBrl);
  const fxMonthlyFactor =
    overrideFinalFx !== undefined && horizon > 0
      ? Math.pow(Math.max(0.1, overrideFinalFx) / fx0, 1 / horizon)
      : Math.pow(1 + clamp(config.annualFxAppreciationPct, -50, 200) / 100, 1 / 12);

  // Lotes de aporte: mês 0 (initialBrl) + meses 0..horizon-1 (monthlyBrl aplicados no início de cada mês)
  interface Lot {
    month: number;
    brl: number;
  }
  const lots: Lot[] = [];
  if (initialBrl > 0) lots.push({ month: 0, brl: initialBrl });
  for (let m = 0; m < horizon; m++) {
    if (monthlyBrl > 0) lots.push({ month: m, brl: monthlyBrl });
  }

  let mpGrossBrl = 0;
  let mpTaxBrl = 0;
  let wiseGrossUsd = 0;
  let wiseTaxUsd = 0;
  let totalRemittedUsd = 0;
  let remittanceCostBrl = 0;
  let totalContributedBrl = 0;

  for (const lot of lots) {
    const monthsInvested = Math.max(0, horizon - lot.month);
    const daysInvested = Math.round(monthsInvested * 30.4375);
    totalContributedBrl += lot.brl;

    // Mercado Pago (BRL) — IR regressivo lote a lote
    const mpLotGross = lot.brl * Math.pow(1 + mpMonthlyRate, monthsInvested);
    const mpLotGain = Math.max(0, mpLotGross - lot.brl);
    const mpLotTax = mpLotGain * brazilFixedIncomeTaxRate(daysInvested);
    mpGrossBrl += mpLotGross;
    mpTaxBrl += mpLotTax;

    // Wise Rende+ (USD) — converte no câmbio do mês do aporte descontando IOF + spread
    const fxAtLot = fx0 * Math.pow(fxMonthlyFactor, lot.month);
    const feeBrl = lot.brl * remittanceFeeRate;
    const netBrlConverted = lot.brl - feeBrl;
    const lotUsd = netBrlConverted / fxAtLot;
    const wiseLotGrossUsd = lotUsd * Math.pow(1 + wiseMonthlyRate, monthsInvested);
    const wiseLotGainUsd = Math.max(0, wiseLotGrossUsd - lotUsd);
    const wiseLotTaxUsd = wiseLotGainUsd * wiseTaxRate;

    remittanceCostBrl += feeBrl;
    totalRemittedUsd += lotUsd;
    wiseGrossUsd += wiseLotGrossUsd;
    wiseTaxUsd += wiseLotTaxUsd;
  }

  const finalFx = overrideFinalFx !== undefined ? Math.max(0.1, overrideFinalFx) : fx0 * Math.pow(fxMonthlyFactor, horizon);
  const mpNetBrl = mpGrossBrl - mpTaxBrl;
  const wiseNetUsd = wiseGrossUsd - wiseTaxUsd;
  const wiseNetBrl = wiseNetUsd * finalFx;

  return {
    mpGrossBrl,
    mpTaxBrl,
    mpNetBrl,
    wiseGrossUsd,
    wiseTaxUsd,
    wiseNetUsd,
    wiseNetBrl,
    totalRemittedUsd,
    remittanceCostBrl,
    totalContributedBrl,
    finalFx,
  };
}

export function simulateReserveComparison(config: ReserveComparisonConfig): ReserveComparisonResult {
  const horizon = Math.max(1, Math.min(120, Math.round(config.horizonMonths)));
  const target = Math.max(1, config.targetReserveBrl);
  const fx0 = Math.max(0.1, config.initialUsdBrl);

  const series: ReserveMonthPoint[] = [];
  let mpMonthsToTarget: number | null = null;
  let wiseMonthsToTarget: number | null = null;

  // Avalia mês a mês (até o maior entre horizonte e 60 meses para detectar meta de R$ 100k se o horizonte for curto)
  for (let m = 0; m <= horizon; m++) {
    const snap = evaluateReserveAtHorizon(config, m);
    const { label } = addMonthsToIso(config.startMonth, m);
    if (mpMonthsToTarget === null && snap.mpNetBrl >= target) mpMonthsToTarget = m;
    if (wiseMonthsToTarget === null && snap.wiseNetBrl >= target) wiseMonthsToTarget = m;

    series.push({
      monthIndex: m,
      dateLabel: label,
      totalContributedBrl: snap.totalContributedBrl,
      fxRate: snap.finalFx,
      mpGrossBrl: snap.mpGrossBrl,
      mpTaxBrl: snap.mpTaxBrl,
      mpNetBrl: snap.mpNetBrl,
      wiseBalanceUsd: snap.wiseGrossUsd,
      wiseNetUsd: snap.wiseNetUsd,
      wiseNetBrl: snap.wiseNetBrl,
      diffWiseMinusMpBrl: snap.wiseNetBrl - snap.mpNetBrl,
    });
  }

  // Se ainda não atingiu a meta dentro do horizonte, procura até 120 meses
  if (mpMonthsToTarget === null || wiseMonthsToTarget === null) {
    for (let m = horizon + 1; m <= 120; m++) {
      const snap = evaluateReserveAtHorizon(config, m);
      if (mpMonthsToTarget === null && snap.mpNetBrl >= target) mpMonthsToTarget = m;
      if (wiseMonthsToTarget === null && snap.wiseNetBrl >= target) wiseMonthsToTarget = m;
      if (mpMonthsToTarget !== null && wiseMonthsToTarget !== null) break;
    }
  }

  const finalSnap = evaluateReserveAtHorizon(config, horizon);
  const diff = finalSnap.wiseNetBrl - finalSnap.mpNetBrl;
  const winner: "wise" | "mp" | "empate" =
    Math.abs(diff) < 1 ? "empate" : diff > 0 ? "wise" : "mp";

  // Busca binária exata para encontrar a cotação final do dólar onde Wise == Mercado Pago
  let lo = fx0 * 0.5;
  let hi = fx0 * 3.0;
  for (let iter = 0; iter < 50; iter++) {
    const mid = (lo + hi) / 2;
    const test = evaluateReserveAtHorizon(config, horizon, mid);
    if (test.wiseNetBrl < test.mpNetBrl) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const breakevenFinalFxRate = (lo + hi) / 2;
  const breakevenFxChangePct = ((breakevenFinalFxRate / fx0) - 1) * 100;
  const years = horizon / 12;
  const breakevenAnnualFxPct =
    years > 0 ? (Math.pow(breakevenFinalFxRate / fx0, 1 / years) - 1) * 100 : 0;

  // Tabela de sensibilidade com 6 cenários de dólar final
  const stepBase = Math.round(fx0 * 2) / 2; // arredonda para múltiplo de 0,50
  const candidateRates = [
    Math.max(3.5, stepBase - 0.5),
    stepBase,
    stepBase + 0.5,
    stepBase + 1.0,
    stepBase + 1.5,
    stepBase + 2.0,
  ];
  const sensitivity: ReserveSensitivityRow[] = candidateRates.map((rate) => {
    const s = evaluateReserveAtHorizon(config, horizon, rate);
    const d = s.wiseNetBrl - s.mpNetBrl;
    return {
      finalFxRate: rate,
      fxChangePct: ((rate / fx0) - 1) * 100,
      mpNetBrl: s.mpNetBrl,
      wiseNetBrl: s.wiseNetBrl,
      diffBrl: d,
      winner: Math.abs(d) < 1 ? "empate" : d > 0 ? "wise" : "mp",
    };
  });

  const mpNetYieldBrl = finalSnap.mpNetBrl - finalSnap.totalContributedBrl;
  const wiseNetYieldBrl = finalSnap.wiseNetBrl - finalSnap.totalContributedBrl;
  const mpEffectiveAnnual =
    finalSnap.totalContributedBrl > 0 && years > 0
      ? (Math.pow(finalSnap.mpNetBrl / finalSnap.totalContributedBrl, 1 / years) - 1) * 100
      : 0;
  const wiseEffectiveAnnual =
    finalSnap.totalContributedBrl > 0 && years > 0
      ? (Math.pow(finalSnap.wiseNetBrl / finalSnap.totalContributedBrl, 1 / years) - 1) * 100
      : 0;

  return {
    horizonMonths: horizon,
    totalContributedBrl: finalSnap.totalContributedBrl,
    finalFxRate: finalSnap.finalFx,
    mercadoPago: {
      grossBrl: finalSnap.mpGrossBrl,
      taxBrl: finalSnap.mpTaxBrl,
      netBrl: finalSnap.mpNetBrl,
      netYieldBrl: mpNetYieldBrl,
      effectiveAnnualReturnPct: mpEffectiveAnnual,
      equivalentUsd: finalSnap.mpNetBrl / finalSnap.finalFx,
      monthsToTarget: mpMonthsToTarget,
    },
    wise: {
      totalRemittedUsd: finalSnap.totalRemittedUsd,
      grossUsd: finalSnap.wiseGrossUsd,
      taxUsd: finalSnap.wiseTaxUsd,
      netUsd: finalSnap.wiseNetUsd,
      netBrl: finalSnap.wiseNetBrl,
      netYieldBrl: wiseNetYieldBrl,
      effectiveAnnualReturnBrlPct: wiseEffectiveAnnual,
      remittanceCostBrl: finalSnap.remittanceCostBrl,
      monthsToTarget: wiseMonthsToTarget,
    },
    winner,
    advantageBrl: Math.abs(diff),
    breakevenFinalFxRate,
    breakevenFxChangePct,
    breakevenAnnualFxPct,
    sensitivity,
    series,
  };
}

// ============================================================================
// 3. VISÃO PÓS-QUITAÇÃO HR-V (Folga mensal liberada em 20/12/2026)
// ============================================================================

export interface PostPayoffConfig {
  /** Descrição do bem quitado */
  assetLabel: string;
  /** Data da quitação */
  payoffDate: string;
  /** Parcela mensal liberada em BRL (HR-V EXL 2026: R$ 3.455,18) */
  freedMonthlyBrl: number;
  /** Outra folga/ajuste opcional informada pelo usuário (padrão 0 — nunca inventa salário/despesas) */
  optionalOtherSurplusBrl: number;
  /** % da folga mensal destinada à Reserva (o restante vai para aportes em dólar JEPI/JEPQ) */
  allocationToReservePct: number;
  /** Câmbio USD/BRL para conversão da parcela destinada a dividendos */
  usdBrlRate: number;
  /** Custo de remessa (%) ao converter parte da folga para USD */
  remittanceCostPct: number;
}

export interface PostPayoffSimulation {
  totalFreedMonthlyBrl: number;
  toReserveMonthlyBrl: number;
  toDividendsMonthlyBrl: number;
  toDividendsMonthlyUsd: number;
  accumulated12mBrl: number;
  accumulated24mBrl: number;
  accumulated36mBrl: number;
  reserveBaseMonthsToTarget: number | null;
  reserveWithSurplusMonthsToTarget: number | null;
  reserveMonthsSaved: number | null;
  dividendsBaseMonthsToGoal: number | null;
  dividendsWithSurplusMonthsToGoal: number | null;
  dividendsMonthsSaved: number | null;
  dividendsNewGoalDateLabel: string | null;
}

export const DEFAULT_POST_PAYOFF_CONFIG: PostPayoffConfig = {
  assetLabel: "Honda HR-V EXL 2026 — Banco Honda",
  payoffDate: "2026-12-20",
  freedMonthlyBrl: 3455.18,
  optionalOtherSurplusBrl: 0,
  allocationToReservePct: 50,
  usdBrlRate: 5.85,
  remittanceCostPct: 1.95,
};

export function simulatePostPayoffSurplus(
  payoff: PostPayoffConfig,
  reserveConfig: ReserveComparisonConfig,
  dividendConfig: DividendGoalConfig,
): PostPayoffSimulation {
  const totalFreedMonthlyBrl = Math.max(0, payoff.freedMonthlyBrl) + Math.max(0, payoff.optionalOtherSurplusBrl);
  const reserveShare = clamp(payoff.allocationToReservePct, 0, 100) / 100;
  const divShare = 1 - reserveShare;

  const toReserveMonthlyBrl = totalFreedMonthlyBrl * reserveShare;
  const toDividendsMonthlyBrl = totalFreedMonthlyBrl * divShare;
  const feeMult = 1 - clamp(payoff.remittanceCostPct, 0, 25) / 100;
  const fx = Math.max(0.1, payoff.usdBrlRate);
  const toDividendsMonthlyUsd = (toDividendsMonthlyBrl * feeMult) / fx;

  const baseReserve = simulateReserveComparison(reserveConfig);
  const boostedReserve = simulateReserveComparison({
    ...reserveConfig,
    monthlyContributionBrl: reserveConfig.monthlyContributionBrl + toReserveMonthlyBrl,
  });

  const baseDiv = simulateDividendGoal({ ...dividendConfig, extraMonthlyUsd: 0 });
  const boostedDiv = simulateDividendGoal({
    ...dividendConfig,
    extraMonthlyUsd: toDividendsMonthlyUsd,
  });

  const reserveMonthsSaved =
    baseReserve.mercadoPago.monthsToTarget !== null && boostedReserve.mercadoPago.monthsToTarget !== null
      ? Math.max(0, baseReserve.mercadoPago.monthsToTarget - boostedReserve.mercadoPago.monthsToTarget)
      : null;

  const dividendsMonthsSaved =
    baseDiv.monthsToGoal !== null && boostedDiv.monthsToGoal !== null
      ? Math.max(0, baseDiv.monthsToGoal - boostedDiv.monthsToGoal)
      : null;

  return {
    totalFreedMonthlyBrl,
    toReserveMonthlyBrl,
    toDividendsMonthlyBrl,
    toDividendsMonthlyUsd,
    accumulated12mBrl: totalFreedMonthlyBrl * 12,
    accumulated24mBrl: totalFreedMonthlyBrl * 24,
    accumulated36mBrl: totalFreedMonthlyBrl * 36,
    reserveBaseMonthsToTarget: baseReserve.mercadoPago.monthsToTarget,
    reserveWithSurplusMonthsToTarget: boostedReserve.mercadoPago.monthsToTarget,
    reserveMonthsSaved,
    dividendsBaseMonthsToGoal: baseDiv.monthsToGoal,
    dividendsWithSurplusMonthsToGoal: boostedDiv.monthsToGoal,
    dividendsMonthsSaved,
    dividendsNewGoalDateLabel: boostedDiv.goalDateLabel,
  };
}

// ============================================================================
// Persistência local (IndexedDB meta) — 100% no aparelho do usuário
// ============================================================================

const KEY_DIVIDEND_GOAL = "onc_planner_dividend_goal_v1";
const KEY_RESERVE_COMP = "onc_planner_reserve_comparison_v1";
const KEY_POST_PAYOFF = "onc_planner_post_payoff_v1";

export async function loadDividendGoalConfig(): Promise<DividendGoalConfig> {
  const saved = await getMeta<Partial<DividendGoalConfig>>(KEY_DIVIDEND_GOAL);
  if (!saved) return { ...DEFAULT_DIVIDEND_GOAL_CONFIG, holdings: DEFAULT_DIVIDEND_HOLDINGS.map((h) => ({ ...h })) };
  return {
    ...DEFAULT_DIVIDEND_GOAL_CONFIG,
    ...saved,
    holdings: Array.isArray(saved.holdings) && saved.holdings.length > 0
      ? saved.holdings
      : DEFAULT_DIVIDEND_HOLDINGS.map((h) => ({ ...h })),
  };
}

export async function saveDividendGoalConfig(config: DividendGoalConfig): Promise<void> {
  await setMeta(KEY_DIVIDEND_GOAL, config);
}

export async function loadReserveComparisonConfig(): Promise<ReserveComparisonConfig> {
  const saved = await getMeta<Partial<ReserveComparisonConfig>>(KEY_RESERVE_COMP);
  if (!saved) return { ...DEFAULT_RESERVE_CONFIG };
  return { ...DEFAULT_RESERVE_CONFIG, ...saved };
}

export async function saveReserveComparisonConfig(config: ReserveComparisonConfig): Promise<void> {
  await setMeta(KEY_RESERVE_COMP, config);
}

export async function loadPostPayoffConfig(): Promise<PostPayoffConfig> {
  const saved = await getMeta<Partial<PostPayoffConfig>>(KEY_POST_PAYOFF);
  if (!saved) return { ...DEFAULT_POST_PAYOFF_CONFIG };
  return { ...DEFAULT_POST_PAYOFF_CONFIG, ...saved };
}

export async function savePostPayoffConfig(config: PostPayoffConfig): Promise<void> {
  await setMeta(KEY_POST_PAYOFF, config);
}
