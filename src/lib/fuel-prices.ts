/**
 * Preços médios de combustíveis por estado (R$/litro) e energia (R$/kWh).
 * Fonte: ANP (combustíveis) e ANEEL (energia).
 * Atualizar periodicamente.
 */

export interface FuelPrices {
  gasolina: number;
  etanol: number;
  diesel: number;
  kwh: number;
}

// Data de referência dos preços abaixo
export const FUEL_PRICES_REFERENCE_DATE = "21/03/2026";
// Período da pesquisa semanal ANP usada como fonte
export const ANP_SURVEY_PERIOD = "15/03 a 21/03/2026";

// Preço médio do barril de petróleo Brent (USD) – referência do dia
export const BRENT_USD = 70.89;

// Preços médios por estado – Fonte: ANP Edição 12/2026 (semana 15-21/mar/2026) + ANEEL mar/2026
export const FUEL_PRICES_BY_STATE: Record<string, FuelPrices> = {
  AC: { gasolina: 7.33, etanol: 5.38, diesel: 7.79, kwh: 0.95 },
  AL: { gasolina: 6.58, etanol: 5.18, diesel: 6.51, kwh: 0.88 },
  AM: { gasolina: 7.09, etanol: 5.57, diesel: 7.06, kwh: 0.93 },
  AP: { gasolina: 6.59, etanol: 5.38, diesel: 7.17, kwh: 0.91 },
  BA: { gasolina: 6.99, etanol: 5.07, diesel: 7.61, kwh: 0.85 },
  CE: { gasolina: 6.51, etanol: 5.02, diesel: 6.62, kwh: 0.86 },
  DF: { gasolina: 6.58, etanol: 5.19, diesel: 7.68, kwh: 0.81 },
  ES: { gasolina: 6.56, etanol: 4.96, diesel: 6.55, kwh: 0.83 },
  GO: { gasolina: 6.25, etanol: 4.47, diesel: 7.50, kwh: 0.82 },
  MA: { gasolina: 7.44, etanol: 5.05, diesel: 6.94, kwh: 0.89 },
  MG: { gasolina: 6.36, etanol: 4.79, diesel: 6.86, kwh: 0.86 },
  MS: { gasolina: 6.19, etanol: 4.28, diesel: 6.90, kwh: 0.84 },
  MT: { gasolina: 6.51, etanol: 4.66, diesel: 7.21, kwh: 0.85 },
  PA: { gasolina: 6.68, etanol: 5.51, diesel: 7.02, kwh: 0.90 },
  PB: { gasolina: 6.33, etanol: 4.55, diesel: 6.74, kwh: 0.87 },
  PE: { gasolina: 6.45, etanol: 5.84, diesel: 6.71, kwh: 0.86 },
  PI: { gasolina: 6.62, etanol: 5.01, diesel: 7.10, kwh: 0.89 },
  PR: { gasolina: 6.93, etanol: 5.01, diesel: 7.24, kwh: 0.79 },
  RJ: { gasolina: 6.37, etanol: 5.05, diesel: 6.85, kwh: 0.92 },
  RN: { gasolina: 7.47, etanol: 5.95, diesel: 7.47, kwh: 0.87 },
  RO: { gasolina: 7.40, etanol: 5.54, diesel: 7.09, kwh: 0.91 },
  RR: { gasolina: 7.55, etanol: 5.51, diesel: 7.66, kwh: 0.96 },
  RS: { gasolina: 6.34, etanol: 5.08, diesel: 6.97, kwh: 0.80 },
  SC: { gasolina: 6.75, etanol: 5.11, diesel: 7.32, kwh: 0.78 },
  SE: { gasolina: 7.29, etanol: 5.03, diesel: 6.79, kwh: 0.87 },
  SP: { gasolina: 6.55, etanol: 4.58, diesel: 7.42, kwh: 0.81 },
  TO: { gasolina: 7.29, etanol: 5.01, diesel: 7.59, kwh: 0.89 },
};

export function getFuelPrices(estado: string): FuelPrices {
  return FUEL_PRICES_BY_STATE[estado] || FUEL_PRICES_BY_STATE["SP"];
}
