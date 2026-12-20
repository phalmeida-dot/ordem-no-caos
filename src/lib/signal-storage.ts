/**
 * Persistência local (per-user) para alertas e teses do módulo Sinais de Liquidez.
 * Armazenado em localStorage — leve, sem migration de DB. Pode evoluir para Supabase depois.
 */
import type { Stance } from "./signal-intelligence";

const ALERTS_KEY = "onc_signal_alerts";
const THESES_KEY = "onc_signal_theses";

export type AlertTriggerType =
  | "regime_change"
  | "stance_change"
  | "confidence_drop"
  | "vix_above"
  | "vix_below"
  | "gls_above"
  | "gls_below"
  | "btc_signal_change";

export interface SignalAlert {
  id: string;
  createdAt: string;
  type: AlertTriggerType;
  label: string;
  threshold?: number;
  active: boolean;
  notes?: string;
}

export interface SignalThesis {
  id: string;
  createdAt: string;
  date: string;          // data do snapshot capturado
  stance: Stance;
  headline: string;
  regime: string | null;
  risk: string | null;
  confidence: number;
  btcPrice: number;
  vix: number;
  gls: number;
  userNote: string;      // interpretação livre do usuário
  factorsSummary: string;
}

// ============ Alerts ============

export function loadAlerts(): SignalAlert[] {
  try { return JSON.parse(localStorage.getItem(ALERTS_KEY) || "[]"); }
  catch { return []; }
}

export function saveAlerts(alerts: SignalAlert[]): void {
  localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
}

export function addAlert(alert: Omit<SignalAlert, "id" | "createdAt">): SignalAlert {
  const newAlert: SignalAlert = {
    ...alert,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const all = loadAlerts();
  all.unshift(newAlert);
  saveAlerts(all);
  return newAlert;
}

export function removeAlert(id: string): void {
  saveAlerts(loadAlerts().filter(a => a.id !== id));
}

export function toggleAlert(id: string): void {
  saveAlerts(loadAlerts().map(a => a.id === id ? { ...a, active: !a.active } : a));
}

export const ALERT_TYPE_META: Record<AlertTriggerType, { label: string; needsThreshold: boolean; placeholder?: string }> = {
  regime_change:     { label: "Mudança de regime de liquidez", needsThreshold: false },
  stance_change:     { label: "Mudança de postura sugerida", needsThreshold: false },
  confidence_drop:   { label: "Queda de confiança abaixo de…", needsThreshold: true, placeholder: "ex: 50" },
  vix_above:         { label: "VIX acima de…", needsThreshold: true, placeholder: "ex: 25" },
  vix_below:         { label: "VIX abaixo de…", needsThreshold: true, placeholder: "ex: 15" },
  gls_above:         { label: "GLS acima de…", needsThreshold: true, placeholder: "ex: 70" },
  gls_below:         { label: "GLS abaixo de…", needsThreshold: true, placeholder: "ex: 35" },
  btc_signal_change: { label: "Mudança de sinal BTC (overweight/underweight)", needsThreshold: false },
};

// ============ Theses ============

export function loadTheses(): SignalThesis[] {
  try { return JSON.parse(localStorage.getItem(THESES_KEY) || "[]"); }
  catch { return []; }
}

export function saveTheses(theses: SignalThesis[]): void {
  localStorage.setItem(THESES_KEY, JSON.stringify(theses));
}

export function addThesis(thesis: Omit<SignalThesis, "id" | "createdAt">): SignalThesis {
  const newThesis: SignalThesis = {
    ...thesis,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const all = loadTheses();
  all.unshift(newThesis);
  // Mantém só as últimas 50 teses para evitar lotar localStorage
  saveTheses(all.slice(0, 50));
  return newThesis;
}

export function removeThesis(id: string): void {
  saveTheses(loadTheses().filter(t => t.id !== id));
}
