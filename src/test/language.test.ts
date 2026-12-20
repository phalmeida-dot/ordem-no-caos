import { describe, it, expect } from "vitest";
import { translations } from "@/i18n";

const REQUIRED_KEYS = [
  "auth.title1", "auth.title2", "nav.logout",
  "mod.finance", "mod.tax", "mod.signals", "mod.pension",
  "mod.purchase", "mod.reports", "mod.forum", "mod.news", "mod.tasks",
  "acq.title", "acq.newDecision", "acq.history",
  "tasks.home", "tasks.work", "tasks.reports",
  "news.search", "news.history",
  "forum.title", "forum.newTopic",
  "status.planning", "status.development",
  "need.none", "need.want", "need.useful", "need.essential",
];

const LANGUAGES = ["pt", "en", "es", "fr", "it", "zh", "ja"] as const;

describe("i18n translations", () => {
  it("has all 7 languages", () => {
    LANGUAGES.forEach((lang) => {
      expect(translations).toHaveProperty(lang);
      expect(Object.keys(translations[lang]).length).toBeGreaterThan(50);
    });
  });

  it("PT has all required keys", () => {
    REQUIRED_KEYS.forEach((key) => {
      expect(translations.pt).toHaveProperty(key);
      expect(translations.pt[key]).toBeTruthy();
    });
  });

  it("EN has all required keys", () => {
    REQUIRED_KEYS.forEach((key) => {
      expect(translations.en).toHaveProperty(key);
      expect(translations.en[key]).toBeTruthy();
    });
  });

  it("all languages have module keys", () => {
    const moduleKeys = ["mod.finance", "mod.tax", "mod.signals"];
    LANGUAGES.forEach((lang) => {
      moduleKeys.forEach((key) => {
        expect(translations[lang][key]).toBeTruthy();
      });
    });
  });
});
