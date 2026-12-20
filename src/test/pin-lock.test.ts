import { beforeEach, describe, expect, it } from "vitest";
import {
  PIN_PBKDF2_ITERATIONS,
  disablePin,
  getPinConfig,
  isPinEnabled,
  setPin,
  verifyPin,
} from "@/offline/pinLock";
import { resetOfflineStore } from "@/offline/localDb";

describe("pinLock (PBKDF2 >= 210.000 iterações)", () => {
  beforeEach(async () => {
    await resetOfflineStore();
  });

  it("usa PBKDF2 com no mínimo 210.000 iterações e valida PIN corretamente", async () => {
    expect(PIN_PBKDF2_ITERATIONS).toBeGreaterThanOrEqual(210_000);
    expect(await isPinEnabled()).toBe(false);

    const cfg = await setPin("2580");
    expect(cfg.iterations).toBeGreaterThanOrEqual(210_000);
    expect(await isPinEnabled()).toBe(true);
    expect(await verifyPin("2580")).toBe(true);
    expect(await verifyPin("9999")).toBe(false);

    await expect(disablePin("0000")).rejects.toThrow(/incorreto/i);
    await disablePin("2580");
    expect(await getPinConfig()).toBeNull();
  });

  it("rejeita PIN fora do padrão numérico de 4 a 8 dígitos", async () => {
    await expect(setPin("123")).rejects.toThrow();
    await expect(setPin("abcd")).rejects.toThrow();
  });
});
