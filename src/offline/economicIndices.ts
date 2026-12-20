/**
 * Índices econômicos embutidos para cálculo 100% offline.
 * O usuário pode editar qualquer valor manualmente ou importar um JSON local.
 */

import { getMeta, setMeta } from "./localDb";

export interface EconomicIndicesData {
  referenceMonth: string; // ex: "2026-12"
  sourceNote: string;
  ipca12m: number; // % a.a.
  selicAnual: number; // % a.a.
  cdiAnual: number; // % a.a.
  salarioMinimo: number; // R$
  usdBrl: number; // R$
  manualOverrides?: Partial<Record<"ipca12m" | "selicAnual" | "cdiAnual" | "salarioMinimo" | "usdBrl", boolean>>;
}

export const EMBEDDED_INDICES: EconomicIndicesData = {
  referenceMonth: "2026-12",
  sourceNote: "Tabela embutida no app (offline). Atualize manualmente ou importe um JSON.",
  ipca12m: 4.5,
  selicAnual: 12.25,
  cdiAnual: 12.15,
  salarioMinimo: 1621.0,
  usdBrl: 5.85,
};

const INDICES_META_KEY = "economic_indices_local";

export async function getEconomicIndices(): Promise<EconomicIndicesData> {
  const saved = await getMeta<EconomicIndicesData>(INDICES_META_KEY);
  if (!saved) return { ...EMBEDDED_INDICES };
  return { ...EMBEDDED_INDICES, ...saved };
}

export async function saveEconomicIndices(next: EconomicIndicesData): Promise<EconomicIndicesData> {
  await setMeta(INDICES_META_KEY, next);
  return next;
}

export function validateIndicesJson(rawText: string): EconomicIndicesData {
  const parsed = JSON.parse(rawText) as Partial<EconomicIndicesData>;
  if (
    !parsed ||
    typeof parsed.referenceMonth !== "string" ||
    typeof parsed.ipca12m !== "number" ||
    typeof parsed.selicAnual !== "number" ||
    typeof parsed.cdiAnual !== "number" ||
    typeof parsed.salarioMinimo !== "number" ||
    typeof parsed.usdBrl !== "number"
  ) {
    throw new Error("JSON de índices inválido. Verifique os campos obrigatórios.");
  }
  return {
    referenceMonth: parsed.referenceMonth,
    sourceNote: parsed.sourceNote || "Importado de arquivo local",
    ipca12m: parsed.ipca12m,
    selicAnual: parsed.selicAnual,
    cdiAnual: parsed.cdiAnual,
    salarioMinimo: parsed.salarioMinimo,
    usdBrl: parsed.usdBrl,
    manualOverrides: {},
  };
}
