import { describe, it, expect } from "vitest";
import { STATUS_I18N_KEYS } from "@/lib/demands-api";

describe("STATUS_I18N_KEYS", () => {
  it("has all expected statuses", () => {
    expect(STATUS_I18N_KEYS).toHaveProperty("planejamento");
    expect(STATUS_I18N_KEYS).toHaveProperty("em_andamento");
    expect(STATUS_I18N_KEYS).toHaveProperty("concluido");
  });

  it("maps to i18n keys starting with status.", () => {
    Object.values(STATUS_I18N_KEYS).forEach((key) => {
      expect(key).toMatch(/^status\./);
    });
  });
});
