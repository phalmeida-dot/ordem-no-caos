/**
 * Motor comum de TCO (Custo Total de Propriedade) — Upgrade 02, E2-2.
 * Fonte única de cálculo para Raio-X Auto/Moto, Aquisições Racionais e
 * Central de Decisões. Funções puras, sem efeitos colaterais, testáveis.
 *
 * Convenções:
 * - Valores em BRL, taxas em fração (0.06 = 6% a.a.).
 * - Inflação pessoal: quando informada, o custo real é deflacionado por ela;
 *   caso contrário, usa-se a inflação de referência informada pelo chamador
 *   (o app nunca inventa um número — sem fallback fictício).
 */

export interface TcoInput {
  /** Preço de aquisição (BRL) */
  acquisitionPrice: number;
  /** Horizonte de posse em anos */
  years: number;
  /** Custos recorrentes anuais (manutenção, seguro, impostos, energia...) */
  annualCosts: number;
  /** Valor estimado de revenda ao fim do horizonte (BRL). Padrão: 0 */
  resaleValue?: number;
  /** Taxa de inflação anual (fração). Se ausente, custo real = custo nominal */
  inflationRate?: number;
  /** Depreciação anual estimada (fração). Se informada, sobrepõe resaleValue */
  annualDepreciation?: number;
}

export interface TcoResult {
  /** Custo total nominal de propriedade no período (BRL) */
  totalCost: number;
  /** Custo anualizado médio (BRL/ano) */
  annualized: number;
  /** Equivalente mensal médio (BRL/mês) */
  monthlyEquivalent: number;
  /** Custo total em valores de hoje, deflacionado pela inflação (BRL) */
  realCost: number;
  /** Valor de revenda efetivamente considerado */
  effectiveResale: number;
}

export function computeTCO(input: TcoInput): TcoResult {
  const { acquisitionPrice, years, annualCosts, inflationRate = 0 } = input;
  if (years <= 0) throw new Error("TCO: horizonte deve ser maior que zero");

  const effectiveResale =
    input.annualDepreciation != null
      ? Math.max(0, acquisitionPrice * Math.pow(1 - input.annualDepreciation, years))
      : Math.max(0, input.resaleValue ?? 0);

  const totalCost = acquisitionPrice + annualCosts * years - effectiveResale;
  const deflator = Math.pow(1 + inflationRate, years);

  return {
    totalCost,
    annualized: totalCost / years,
    monthlyEquivalent: totalCost / (years * 12),
    realCost: totalCost / deflator,
    effectiveResale,
  };
}

/**
 * Inflação pessoal: compara a cesta do usuário (pesos + variações) com o
 * índice oficial. Retorna null quando não há dados suficientes — nunca
 * inventa um número.
 */
export function computePersonalInflation(
  basket: { weight: number; variation: number }[],
): number | null {
  const totalWeight = basket.reduce((s, i) => s + i.weight, 0);
  if (basket.length === 0 || totalWeight <= 0) return null;
  return basket.reduce((s, i) => s + i.weight * i.variation, 0) / totalWeight;
}

/**
 * Compara duas alternativas de aquisição pelo TCO. Retorna a de menor custo
 * real e a economia estimada em valores de hoje.
 */
export function compareAlternatives(a: TcoInput, b: TcoInput) {
  const ra = computeTCO(a);
  const rb = computeTCO(b);
  const winner = ra.realCost <= rb.realCost ? "a" : "b";
  return {
    a: ra,
    b: rb,
    winner,
    savingsReal: Math.abs(ra.realCost - rb.realCost),
  };
}
