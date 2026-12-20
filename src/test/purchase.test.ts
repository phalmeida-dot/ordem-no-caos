import { describe, it, expect } from "vitest";
import { evaluatePurchase, NEED_LEVELS } from "@/lib/purchase";

describe("evaluatePurchase", () => {
  it("recommends cash payment when cheaper", () => {
    const result = evaluatePurchase(1000, "essencial", true, true, 0.3, 0.02, 12, 0.1);
    expect(result.total_cost_cash_discount_brl).toBeLessThan(result.total_cost_financing_brl);
    expect(result.tax_estimate_brl).toBeGreaterThan(0);
  });

  it("calculates correct tax estimate", () => {
    const result = evaluatePurchase(10000, "essencial", true, true, 0.3, 0.02, 12, 0.1);
    expect(result.tax_estimate_brl).toBeGreaterThan(2000);
    expect(result.tax_estimate_brl).toBeLessThan(4000);
  });

  it("calculates monthly payment correctly", () => {
    const result = evaluatePurchase(12000, "essencial", false, true, 0.3, 0.02, 12, 0.1);
    expect(result.monthly_payment).toBeGreaterThan(1000);
    expect(result.total_interest_brl).toBeGreaterThan(0);
  });

  it("returns recommendation for non-essential item", () => {
    const result = evaluatePurchase(5000, "não precisa", false, false, 0.3, 0.02, 12, 0.1);
    expect(result.recommendation).toBeTruthy();
    expect(result.recommendation_emoji).toBeTruthy();
  });

  it("handles zero price", () => {
    const result = evaluatePurchase(0, "essencial", true, true, 0.3, 0.02, 12, 0.1);
    expect(result.tax_estimate_brl).toBe(0);
    expect(result.total_cost_financing_brl).toBe(0);
  });
});

describe("NEED_LEVELS", () => {
  it("has 4 levels with labelKey and emoji", () => {
    expect(NEED_LEVELS).toHaveLength(4);
    NEED_LEVELS.forEach((n) => {
      expect(n.value).toBeTruthy();
      expect(n.labelKey).toBeTruthy();
      expect(n.emoji).toBeTruthy();
    });
  });
});
