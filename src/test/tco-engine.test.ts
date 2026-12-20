import { describe, it, expect } from "vitest";
import { computeTCO, computePersonalInflation, compareAlternatives } from "@/lib/tco-engine";

describe("computeTCO", () => {
  it("soma aquisição + custos anuais - revenda", () => {
    const r = computeTCO({ acquisitionPrice: 100000, years: 5, annualCosts: 10000, resaleValue: 60000 });
    expect(r.totalCost).toBe(90000);
    expect(r.annualized).toBe(18000);
    expect(r.monthlyEquivalent).toBe(1500);
    expect(r.effectiveResale).toBe(60000);
  });

  it("deflaciona o custo real pela inflação informada", () => {
    const r = computeTCO({ acquisitionPrice: 100000, years: 2, annualCosts: 0, resaleValue: 100000, inflationRate: 0.1 });
    expect(r.totalCost).toBe(0);
    expect(r.realCost).toBe(0);
  });

  it("aplica depreciação anual quando informada", () => {
    const r = computeTCO({ acquisitionPrice: 100000, years: 2, annualCosts: 0, annualDepreciation: 0.1 });
    expect(r.effectiveResale).toBeCloseTo(81000, 2);
    expect(r.totalCost).toBeCloseTo(19000, 2);
  });

  it("rejeita horizonte inválido", () => {
    expect(() => computeTCO({ acquisitionPrice: 1, years: 0, annualCosts: 0 })).toThrow();
  });
});

describe("computePersonalInflation", () => {
  it("retorna null sem dados — nunca inventa número", () => {
    expect(computePersonalInflation([])).toBeNull();
    expect(computePersonalInflation([{ weight: 0, variation: 0.1 }])).toBeNull();
  });

  it("pondera pela cesta do usuário", () => {
    const v = computePersonalInflation([
      { weight: 50, variation: 0.10 },
      { weight: 50, variation: 0.04 },
    ]);
    expect(v).toBeCloseTo(0.07, 6);
  });
});

describe("compareAlternatives", () => {
  it("escolhe a alternativa de menor custo real", () => {
    const r = compareAlternatives(
      { acquisitionPrice: 100000, years: 5, annualCosts: 12000, resaleValue: 50000 },
      { acquisitionPrice: 80000, years: 5, annualCosts: 8000, resaleValue: 40000 },
    );
    expect(r.winner).toBe("b");
    expect(r.savingsReal).toBeCloseTo(30000, 2);
  });
});
