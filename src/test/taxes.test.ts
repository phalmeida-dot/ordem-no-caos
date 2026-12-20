import { describe, it, expect } from "vitest";
import {
  calculateINSS,
  calculateIRPF,
  calculateNetSalary,
  IRPF_TABLE_2026,
  INSS_TABLE_2026,
} from "@/lib/taxes";

describe("calculateINSS", () => {
  it("returns 0 for zero salary", () => {
    expect(calculateINSS(0)).toBe(0);
  });

  it("calculates first bracket correctly", () => {
    const result = calculateINSS(1500);
    expect(result).toBeCloseTo(1500 * 0.075, 2);
  });

  it("has a ceiling", () => {
    const low = calculateINSS(10000);
    const high = calculateINSS(50000);
    // INSS has a ceiling, so very high salaries should not pay proportionally more
    expect(high).toBe(low);
  });
});

describe("calculateIRPF", () => {
  it("returns 0 for income below exemption", () => {
    expect(calculateIRPF(1000)).toBe(0);
  });

  it("calculates tax for mid-range income", () => {
    const result = calculateIRPF(5000);
    expect(result).toBeGreaterThan(0);
  });
});

describe("calculateNetSalary", () => {
  it("returns correct structure", () => {
    const result = calculateNetSalary(10000);
    expect(result).toHaveProperty("grossSalary", 10000);
    expect(result).toHaveProperty("inss");
    expect(result).toHaveProperty("irpf");
    expect(result).toHaveProperty("netSalary");
    expect(result).toHaveProperty("aliquotaEfetiva");
    expect(result.netSalary).toBeLessThan(10000);
    expect(result.netSalary).toBeGreaterThan(0);
  });

  it("net salary decreases with higher gross", () => {
    const low = calculateNetSalary(3000);
    const high = calculateNetSalary(30000);
    expect(high.aliquotaEfetiva).toBeGreaterThan(low.aliquotaEfetiva);
  });
});

describe("Tax tables", () => {
  it("IRPF 2026 has progressive brackets", () => {
    expect(IRPF_TABLE_2026.length).toBeGreaterThan(1);
    for (let i = 1; i < IRPF_TABLE_2026.length; i++) {
      expect(IRPF_TABLE_2026[i].faixa_max).toBeGreaterThanOrEqual(IRPF_TABLE_2026[i - 1].faixa_max);
    }
  });

  it("INSS 2026 has progressive brackets", () => {
    expect(INSS_TABLE_2026.length).toBeGreaterThan(1);
  });
});
