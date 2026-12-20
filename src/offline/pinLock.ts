/**
 * Trava local por PIN com derivação PBKDF2-SHA256 (>= 210.000 iterações).
 * Sem servidor e sem recuperação: antes de ativar, o app avisa explicitamente
 * e recomenda gerar um backup .oncbackup.
 */

import { getMeta, setMeta } from "./localDb";

export const PIN_PBKDF2_ITERATIONS = 210_000;
export const PIN_META_KEY = "pin_lock_config";

export interface PinLockConfig {
  enabled: boolean;
  salt: string;
  hash: string;
  iterations: number;
  updatedAt: string;
  lockAfterMinutes: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function derivePinHash(
  pin: string,
  saltBytes: Uint8Array<ArrayBuffer>,
  iterations: number = PIN_PBKDF2_ITERATIONS,
): Promise<Uint8Array<ArrayBuffer>> {
  if (iterations < PIN_PBKDF2_ITERATIONS) {
    throw new Error(`PBKDF2 do PIN exige no mínimo ${PIN_PBKDF2_ITERATIONS} iterações.`);
  }
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

export async function getPinConfig(): Promise<PinLockConfig | null> {
  const cfg = await getMeta<PinLockConfig>(PIN_META_KEY);
  return cfg && cfg.enabled ? cfg : null;
}

export async function isPinEnabled(): Promise<boolean> {
  return (await getPinConfig()) !== null;
}

export async function setPin(
  pin: string,
  lockAfterMinutes: number = 5,
): Promise<PinLockConfig> {
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error("O PIN deve ter entre 4 e 8 dígitos numéricos.");
  }
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const hash = await derivePinHash(pin, salt, PIN_PBKDF2_ITERATIONS);
  const cfg: PinLockConfig = {
    enabled: true,
    salt: bytesToBase64(salt),
    hash: bytesToBase64(hash),
    iterations: PIN_PBKDF2_ITERATIONS,
    updatedAt: new Date().toISOString(),
    lockAfterMinutes: Math.max(1, Math.min(60, lockAfterMinutes)),
  };
  await setMeta(PIN_META_KEY, cfg);
  return cfg;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const cfg = await getPinConfig();
  if (!cfg) return true;
  if (!pin) return false;
  const salt = base64ToBytes(cfg.salt);
  const expected = base64ToBytes(cfg.hash);
  const actual = await derivePinHash(pin, salt, cfg.iterations);
  return constantTimeEqual(actual, expected);
}

export async function disablePin(currentPin: string): Promise<void> {
  const ok = await verifyPin(currentPin);
  if (!ok) {
    throw new Error("PIN atual incorreto.");
  }
  await setMeta(PIN_META_KEY, {
    enabled: false,
    salt: "",
    hash: "",
    iterations: PIN_PBKDF2_ITERATIONS,
    updatedAt: new Date().toISOString(),
    lockAfterMinutes: 5,
  } satisfies PinLockConfig);
}
