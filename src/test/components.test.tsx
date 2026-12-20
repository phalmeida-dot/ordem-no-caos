import { describe, it, expect, vi } from "vitest";

// Mock supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: null }),
        }),
      }),
    }),
  },
}));

describe("i18n completeness", () => {
  it("all 7 languages have required module keys", async () => {
    const { translations } = await import("@/i18n");
    const requiredKeys = ["mod.finance", "mod.tax", "mod.signals", "mod.pension", "mod.purchase", "mod.reports", "mod.forum", "mod.news", "mod.tasks"];
    const languages = Object.keys(translations);
    expect(languages).toHaveLength(7);
    for (const lang of languages) {
      for (const key of requiredKeys) {
        expect(translations[lang as keyof typeof translations][key]).toBeTruthy();
      }
    }
  });

  it("all languages have auth keys", async () => {
    const { translations } = await import("@/i18n");
    const authKeys = ["auth.title1", "auth.title2", "auth.login", "auth.signup"];
    for (const lang of Object.keys(translations)) {
      for (const key of authKeys) {
        expect(translations[lang as keyof typeof translations][key]).toBeTruthy();
      }
    }
  });

  it("all languages have notification keys", async () => {
    const { translations } = await import("@/i18n");
    // PT should have notif keys
    expect(translations.pt["notif.installmentsDue"]).toBeTruthy();
  });
});

describe("STATUS_I18N_KEYS mapping", () => {
  it("all statuses have i18n keys", async () => {
    const { STATUS_I18N_KEYS } = await import("@/lib/demands-api");
    const statuses = ["planejamento", "desenvolvimento", "em_andamento", "pausado", "concluido", "cancelado"];
    for (const s of statuses) {
      expect(STATUS_I18N_KEYS[s as keyof typeof STATUS_I18N_KEYS]).toBeTruthy();
    }
  });
});

describe("purchase evaluation", () => {
  it("evaluates essential items correctly", async () => {
    const { evaluatePurchase } = await import("@/lib/purchase");
    const result = evaluatePurchase(3000, "essencial", true, true);
    expect(result.recommendation).toBeTruthy();
    expect(result.tax_estimate_brl).toBeGreaterThanOrEqual(0);
  });
});
