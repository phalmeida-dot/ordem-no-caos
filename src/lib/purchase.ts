export interface PurchaseDecision {
  id: string;
  user_id: string;
  item_name: string;
  price_brl: number;
  need_level: NeedLevel;
  can_pay_cash: boolean;
  need_now: boolean;
  financing_options: string | null;
  tax_estimate_brl: number;
  total_interest_brl: number;
  total_cost_financing_brl: number;
  total_cost_cash_discount_brl: number;
  recommendation: string | null;
  created_at: string;
}

export type NeedLevel = 'não precisa' | 'gostaria' | 'útil' | 'essencial';

export const NEED_LEVELS: { value: NeedLevel; labelKey: string; emoji: string; color: string }[] = [
  { value: 'não precisa', labelKey: 'need.none', emoji: '🚫', color: 'text-destructive' },
  { value: 'gostaria', labelKey: 'need.want', emoji: '💭', color: 'text-muted-foreground' },
  { value: 'útil', labelKey: 'need.useful', emoji: '👍', color: 'text-module-liquidity' },
  { value: 'essencial', labelKey: 'need.essential', emoji: '⚡', color: 'text-module-tax' },
];

export interface EvaluationResult {
  tax_estimate_brl: number;
  total_interest_brl: number;
  total_cost_financing_brl: number;
  total_cost_cash_discount_brl: number;
  monthly_payment: number;
  recommendation: string;
  recommendation_color: string;
  recommendation_emoji: string;
  explanation: string;
}

/**
 * Avalia uma decisão de compra.
 * 
 * IMPORTANTE: O preço base pesquisado/sugerido pela IA já INCLUI impostos embutidos 
 * (ICMS, IPI, PIS/COFINS). O campo "impostos estimados" representa os impostos que
 * JÁ ESTÃO dentro do preço, para fins de transparência.
 * 
 * Portanto:
 * - Custo total à vista = preço base × (1 - desconto)
 * - Custo total financiado = PMT × parcelas (sobre o preço base, com juros)
 * - Impostos são informativos: mostram quanto do preço é imposto
 */
export function evaluatePurchase(
  priceBrl: number,
  needLevel: NeedLevel,
  canPayCash: boolean,
  needNow: boolean,
  taxRate: number = 0.30,
  interestRateMonthly: number = 0.02,
  months: number = 12,
  cashDiscount: number = 0.10,
): EvaluationResult {
  // Impostos já embutidos no preço (transparência)
  const taxInsidePrice = priceBrl * taxRate / (1 + taxRate);

  // Custo à vista: preço com desconto
  const totalCash = priceBrl * (1 - cashDiscount);

  // Financiamento: sobre o preço cheio (sem desconto)
  let monthlyPayment = 0;
  let totalFinancing = 0;
  if (interestRateMonthly > 0 && months > 0) {
    const r = interestRateMonthly;
    const factor = Math.pow(1 + r, months);
    monthlyPayment = priceBrl * (r * factor) / (factor - 1);
    totalFinancing = monthlyPayment * months;
  } else {
    monthlyPayment = priceBrl / Math.max(months, 1);
    totalFinancing = priceBrl;
  }

  const interestTotal = totalFinancing - priceBrl;

  let recommendation = 'não comprar';
  let recommendation_color = 'text-destructive';
  let recommendation_emoji = '🚫';

  if (needLevel === 'essencial' && needNow) {
    if (canPayCash) {
      recommendation = 'comprar à vista';
      recommendation_color = 'text-module-tax';
      recommendation_emoji = '✅';
    } else {
      recommendation = 'comprar financiado curto';
      recommendation_color = 'text-module-liquidity';
      recommendation_emoji = '⚠️';
    }
  } else if (needLevel === 'essencial' && !needNow) {
    recommendation = 'juntar e comprar à vista';
    recommendation_color = 'text-module-finance';
    recommendation_emoji = '🐢';
  } else if (needLevel === 'útil' && canPayCash) {
    recommendation = 'comprar à vista se couber no orçamento';
    recommendation_color = 'text-module-finance';
    recommendation_emoji = '🤔';
  } else if (needLevel === 'útil') {
    recommendation = 'esperar e juntar';
    recommendation_color = 'text-muted-foreground';
    recommendation_emoji = '⏳';
  }

  const explanation = [
    `📊 Como calculamos:`,
    ``,
    `• Impostos (~${(taxRate * 100).toFixed(0)}%): Os impostos brasileiros (ICMS, IPI, PIS/COFINS) já estão embutidos no preço de venda. Estimamos que ~${formatBRL(taxInsidePrice)} do preço são impostos. Isso é apenas informativo — não é adicionado ao preço.`,
    ``,
    `• Juros mensal (${(interestRateMonthly * 100).toFixed(1)}%): Taxa média de mercado para financiamento/cartão de crédito. Em ${months}x, você paga ${formatBRL(interestTotal)} de juros, totalizando ${formatBRL(totalFinancing)}.`,
    ``,
    `• Desconto à vista (${(cashDiscount * 100).toFixed(0)}%): Desconto médio praticado no mercado para pagamento à vista (Pix, dinheiro). Preço à vista: ${formatBRL(totalCash)}.`,
    ``,
    `• Economia à vista vs financiado: ${formatBRL(totalFinancing - totalCash)}.`,
  ].join('\n');

  return {
    tax_estimate_brl: taxInsidePrice,
    total_interest_brl: interestTotal,
    total_cost_financing_brl: totalFinancing,
    total_cost_cash_discount_brl: totalCash,
    monthly_payment: monthlyPayment,
    recommendation,
    recommendation_color,
    recommendation_emoji,
    explanation,
  };
}

function formatBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}
