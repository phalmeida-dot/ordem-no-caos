import { describe, expect, it } from "vitest";
import {
  DEFAULT_DIVIDEND_GOAL_CONFIG,
  DEFAULT_POST_PAYOFF_CONFIG,
  DEFAULT_RESERVE_CONFIG,
  addMonthsToIso,
  brazilFixedIncomeTaxRate,
  simulateDividendGoal,
  simulatePostPayoffSurplus,
  simulateReserveComparison,
} from "@/lib/financial-planners";

describe("Meta de Dividendos (US$ 2.000/mês líquidos)", () => {
  it("calcula corretamente a renda bruta, retenção 30% EUA e renda líquida da carteira real", () => {
    const res = simulateDividendGoal(DEFAULT_DIVIDEND_GOAL_CONFIG);
    // Verifica quantidades reais iniciais
    const byTicker = Object.fromEntries(res.current.holdings.map((h) => [h.ticker, h]));
    expect(byTicker.STRD.shares).toBeCloseTo(223.36, 2);
    expect(byTicker.STRC.shares).toBeCloseTo(115.66, 2);
    expect(byTicker.JEPI.shares).toBeCloseTo(309.49, 2);
    expect(byTicker.JEPQ.shares).toBeCloseTo(99.41, 2);
    expect(byTicker.O.shares).toBeCloseTo(51.95, 2);

    // Retenção de 30% exata
    expect(res.current.taxMonthlyUsd).toBeCloseTo(res.current.grossMonthlyUsd * 0.3, 6);
    expect(res.current.netMonthlyUsd).toBeCloseTo(res.current.grossMonthlyUsd * 0.7, 6);
    expect(res.current.progressPct).toBeCloseTo((res.current.netMonthlyUsd / 2000) * 100, 4);
  });

  it("aplica novos aportes exclusivamente em JEPI e JEPQ e atinge a meta mais rápido com DRIP", () => {
    const withDrip = simulateDividendGoal({ ...DEFAULT_DIVIDEND_GOAL_CONFIG, reinvestDividends: true });
    const withoutDrip = simulateDividendGoal({ ...DEFAULT_DIVIDEND_GOAL_CONFIG, reinvestDividends: false });

    expect(withDrip.monthsToGoal).not.toBeNull();
    expect(withoutDrip.monthsToGoal).not.toBeNull();
    expect(withDrip.monthsToGoal!).toBeLessThan(withoutDrip.monthsToGoal!);
    expect(withDrip.monthsSavedByDrip).toBe(withoutDrip.monthsToGoal! - withDrip.monthsToGoal!);

    // Verifica que JEPI e JEPQ crescem mês a mês com split 50/50
    const m0 = withDrip.series[0];
    const m1 = withDrip.series[1];
    expect(m1.jepiShares).toBeGreaterThan(m0.jepiShares);
    expect(m1.jepqShares).toBeGreaterThan(m0.jepqShares);
    expect(m1.netMonthlyUsd).toBeGreaterThan(m0.netMonthlyUsd);
  });

  it("respeita split 100% JEPI ou 100% JEPQ", () => {
    const onlyJepi = simulateDividendGoal({ ...DEFAULT_DIVIDEND_GOAL_CONFIG, jepiSplitPct: 100 });
    expect(onlyJepi.series[1].jepqShares).toBeCloseTo(onlyJepi.series[0].jepqShares, 6);
    expect(onlyJepi.series[1].jepiShares).toBeGreaterThan(onlyJepi.series[0].jepiShares);

    const onlyJepq = simulateDividendGoal({ ...DEFAULT_DIVIDEND_GOAL_CONFIG, jepiSplitPct: 0 });
    expect(onlyJepq.series[1].jepiShares).toBeCloseTo(onlyJepq.series[0].jepiShares, 6);
    expect(onlyJepq.series[1].jepqShares).toBeGreaterThan(onlyJepq.series[0].jepqShares);
  });

  it("formata meses futuros corretamente a partir de 2026-12", () => {
    expect(addMonthsToIso("2026-12", 0)).toEqual({ isoMonth: "2026-12", label: "Dez/2026" });
    expect(addMonthsToIso("2026-12", 1)).toEqual({ isoMonth: "2027-01", label: "Jan/2027" });
    expect(addMonthsToIso("2026-12", 14)).toEqual({ isoMonth: "2028-02", label: "Fev/2028" });
  });
});

describe("Comparador Reserva BRL × USD (Mercado Pago vs. Wise Rende+)", () => {
  it("aplica a tabela regressiva de IR brasileira corretamente", () => {
    expect(brazilFixedIncomeTaxRate(90)).toBe(0.225);
    expect(brazilFixedIncomeTaxRate(180)).toBe(0.225);
    expect(brazilFixedIncomeTaxRate(181)).toBe(0.20);
    expect(brazilFixedIncomeTaxRate(360)).toBe(0.20);
    expect(brazilFixedIncomeTaxRate(500)).toBe(0.175);
    expect(brazilFixedIncomeTaxRate(721)).toBe(0.15);
  });

  it("calcula IR lote a lote no Mercado Pago e desconta IOF + spread no Wise", () => {
    const res = simulateReserveComparison(DEFAULT_RESERVE_CONFIG);
    expect(res.totalContributedBrl).toBe(120000);
    expect(res.mercadoPago.grossBrl).toBeGreaterThan(120000);
    expect(res.mercadoPago.taxBrl).toBeGreaterThan(0);
    expect(res.mercadoPago.netBrl).toBeCloseTo(res.mercadoPago.grossBrl - res.mercadoPago.taxBrl, 6);
    expect(res.wise.remittanceCostBrl).toBeCloseTo(120000 * 0.0195, 2);
    expect(res.mercadoPago.monthsToTarget).toBeLessThanOrEqual(10);
  });

  it("encontra o ponto de equilíbrio cambial exato (break-even)", () => {
    const res = simulateReserveComparison(DEFAULT_RESERVE_CONFIG);
    expect(res.breakevenFinalFxRate).toBeGreaterThan(DEFAULT_RESERVE_CONFIG.initialUsdBrl);

    // Acima do break-even, Wise vence; abaixo, Mercado Pago vence
    const below = res.sensitivity.find((s) => s.finalFxRate < res.breakevenFinalFxRate - 0.1);
    const above = res.sensitivity.find((s) => s.finalFxRate > res.breakevenFinalFxRate + 0.1);
    if (below) expect(below.winner).toBe("mp");
    if (above) expect(above.winner).toBe("wise");
  });

  it("com câmbio parado (0% a.a.), Mercado Pago vence Wise devido ao CDI alto + custo de remessa", () => {
    const flatFx = simulateReserveComparison({ ...DEFAULT_RESERVE_CONFIG, annualFxAppreciationPct: 0 });
    expect(flatFx.winner).toBe("mp");
    expect(flatFx.mercadoPago.netBrl).toBeGreaterThan(flatFx.wise.netBrl);
  });

  it("com forte desvalorização do Real (+20% a.a.), Wise vence Mercado Pago", () => {
    const highFx = simulateReserveComparison({ ...DEFAULT_RESERVE_CONFIG, annualFxAppreciationPct: 20 });
    expect(highFx.winner).toBe("wise");
    expect(highFx.wise.netBrl).toBeGreaterThan(highFx.mercadoPago.netBrl);
  });
});

describe("Visão Pós-Quitação HR-V (Folga Mensal)", () => {
  it("parte dos R$ 3.455,18/mês liberados em 20/12/2026 sem inventar salário/despesas", () => {
    const res = simulatePostPayoffSurplus(
      DEFAULT_POST_PAYOFF_CONFIG,
      DEFAULT_RESERVE_CONFIG,
      DEFAULT_DIVIDEND_GOAL_CONFIG,
    );
    expect(res.totalFreedMonthlyBrl).toBeCloseTo(3455.18, 2);
    expect(res.accumulated12mBrl).toBeCloseTo(3455.18 * 12, 2);
    expect(res.toReserveMonthlyBrl + res.toDividendsMonthlyBrl).toBeCloseTo(3455.18, 2);
    expect(res.toDividendsMonthlyUsd).toBeGreaterThan(0);
    expect(res.dividendsMonthsSaved).not.toBeNull();
    expect(res.dividendsMonthsSaved!).toBeGreaterThan(0);
  });

  it("alocando 100% da folga em dividendos, acelera mais a meta de US$ 2.000/mês", () => {
    const half = simulatePostPayoffSurplus(
      { ...DEFAULT_POST_PAYOFF_CONFIG, allocationToReservePct: 50 },
      DEFAULT_RESERVE_CONFIG,
      DEFAULT_DIVIDEND_GOAL_CONFIG,
    );
    const allDiv = simulatePostPayoffSurplus(
      { ...DEFAULT_POST_PAYOFF_CONFIG, allocationToReservePct: 0 },
      DEFAULT_RESERVE_CONFIG,
      DEFAULT_DIVIDEND_GOAL_CONFIG,
    );
    expect(allDiv.dividendsWithSurplusMonthsToGoal!).toBeLessThan(half.dividendsWithSurplusMonthsToGoal!);
  });
});
