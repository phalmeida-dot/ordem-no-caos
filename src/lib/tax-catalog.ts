// Complete tax reference tables for BR and US

// ===== BRAZIL - MUNICIPAL =====
export const BR_MUNICIPAL_TAXES = [
  { code: "ISS", name: "Imposto Sobre Serviços", rate: "2% a 5%", base: "Valor do serviço", defaultRate: 0.05, notes: "Varia por município e tipo de serviço" },
  { code: "IPTU", name: "Imposto Predial e Territorial Urbano", rate: "0,5% a 1,5%", base: "Valor venal do imóvel", defaultRate: 0.01, notes: "Anual, alíquota varia por município" },
  { code: "ITBI", name: "Imposto Transmissão Bens Imóveis", rate: "2% a 3%", base: "Valor da transação imobiliária", defaultRate: 0.03, notes: "Pago na compra/venda de imóveis" },
  { code: "Taxa Lixo", name: "Taxa de Coleta de Lixo", rate: "Fixo", base: "Por imóvel", defaultRate: 0, notes: "Valor fixo anual por município" },
  { code: "Contrib. Iluminação", name: "Contribuição de Iluminação Pública", rate: "Fixo", base: "Conta de luz", defaultRate: 0, notes: "Cobrada na conta de energia" },
];

// ===== BRAZIL - ESTADUAL =====
export const BR_STATE_TAXES = [
  { code: "ICMS", name: "Imposto Circulação Mercadorias e Serviços", rate: "7% a 35%", base: "Valor da mercadoria/serviço", defaultRate: 0.18, notes: "Principal imposto estadual, alíquota varia por estado e produto" },
  { code: "IPVA", name: "Imposto Propriedade Veículos Automotores", rate: "1% a 4%", base: "Valor venal do veículo", defaultRate: 0.04, notes: "Anual, varia por estado (SP: 4%, MG: 4%, RJ: 4%)" },
  { code: "ITCMD", name: "Imposto Transmissão Causa Mortis e Doação", rate: "2% a 8%", base: "Valor da herança/doação", defaultRate: 0.04, notes: "Progressivo em alguns estados, teto de 8%" },
  { code: "FECP", name: "Fundo Estadual de Combate à Pobreza", rate: "1% a 2%", base: "Adicionado ao ICMS", defaultRate: 0.02, notes: "Adicional sobre ICMS em produtos específicos" },
];

// ===== BRAZIL - FEDERAL =====
export const BR_FEDERAL_TAXES = [
  { code: "IRPF", name: "Imposto de Renda Pessoa Física", rate: "0% a 27,5%", base: "Renda mensal/anual", defaultRate: 0.275, notes: "Progressivo com 5 faixas" },
  { code: "IRPJ", name: "Imposto de Renda Pessoa Jurídica", rate: "15% + 10%", base: "Lucro da empresa", defaultRate: 0.25, notes: "15% + 10% adicional acima de R$ 20k/mês" },
  { code: "INSS", name: "Contribuição Previdenciária (RGPS)", rate: "7,5% a 14%", base: "Salário (teto R$ 8.510)", defaultRate: 0.14, notes: "Progressivo, empregado + empregador" },
  { code: "IPI", name: "Imposto sobre Produtos Industrializados", rate: "0% a 300%", base: "Valor do produto", defaultRate: 0.10, notes: "Varia muito por produto (cigarro 300%, eletrônicos ~15%)" },
  { code: "PIS", name: "Programa de Integração Social", rate: "0,65% ou 1,65%", base: "Faturamento", defaultRate: 0.0165, notes: "Cumulativo (0,65%) ou não-cumulativo (1,65%)" },
  { code: "COFINS", name: "Contribuição p/ Financiamento Seguridade", rate: "3% ou 7,6%", base: "Faturamento", defaultRate: 0.076, notes: "Cumulativo (3%) ou não-cumulativo (7,6%)" },
  { code: "IOF", name: "Imposto Operações Financeiras", rate: "0,38% a 6,38%", base: "Operação financeira", defaultRate: 0.0638, notes: "Crédito, câmbio, seguros, títulos" },
  { code: "CSLL", name: "Contribuição Social sobre Lucro Líquido", rate: "9% a 20%", base: "Lucro líquido", defaultRate: 0.09, notes: "9% geral, 20% instituições financeiras" },
  { code: "CIDE", name: "Contribuição Intervenção no Domínio Econômico", rate: "Variável", base: "Combustíveis, remessas", defaultRate: 0.10, notes: "Combustíveis e remessas ao exterior" },
  { code: "II", name: "Imposto de Importação", rate: "0% a 35%", base: "Valor CIF do produto", defaultRate: 0.20, notes: "Tarifa externa comum do Mercosul" },
  { code: "IE", name: "Imposto de Exportação", rate: "0% a 150%", base: "Valor FOB", defaultRate: 0, notes: "Raramente aplicado" },
  { code: "ITR", name: "Imposto Territorial Rural", rate: "0,03% a 20%", base: "Valor da terra nua", defaultRate: 0.01, notes: "Progressivo por área e grau de utilização" },
  { code: "FGTS", name: "Fundo de Garantia por Tempo de Serviço", rate: "8%", base: "Salário bruto", defaultRate: 0.08, notes: "Pago pelo empregador, depositado para o empregado" },
];

// ===== US TAXES =====
export const US_FEDERAL_TAXES = [
  { code: "Federal Income Tax", name: "Imposto de Renda Federal", rate: "10% a 37%", base: "Renda tributável", defaultRate: 0.22, notes: "7 faixas progressivas" },
  { code: "Social Security", name: "Seguro Social (OASDI)", rate: "6,2%", base: "Salário (teto ~US$ 168.600)", defaultRate: 0.062, notes: "6,2% empregado + 6,2% empregador" },
  { code: "Medicare", name: "Seguro Saúde Federal", rate: "1,45% + 0,9%", base: "Salário (sem teto)", defaultRate: 0.0145, notes: "1,45% + 0,9% adicional acima US$ 200k" },
  { code: "Corporate Tax", name: "Imposto de Renda Corporativo", rate: "21%", base: "Lucro da empresa", defaultRate: 0.21, notes: "Alíquota fixa federal de 21%" },
  { code: "Capital Gains (LT)", name: "Ganho de Capital Longo Prazo", rate: "0/15/20%", base: "Ganho de capital >1 ano", defaultRate: 0.15, notes: "0% até ~US$ 44k, 15% até ~US$ 492k, 20% acima" },
  { code: "Capital Gains (ST)", name: "Ganho de Capital Curto Prazo", rate: "10-37%", base: "Ganho de capital <1 ano", defaultRate: 0.22, notes: "Tributado como renda ordinária" },
  { code: "Estate Tax", name: "Imposto sobre Herança Federal", rate: "18% a 40%", base: "Patrimônio acima US$ 13,61M", defaultRate: 0.40, notes: "Isenção alta, poucos pagam" },
  { code: "Gift Tax", name: "Imposto sobre Doações", rate: "18% a 40%", base: "Doações acima US$ 18k/ano", defaultRate: 0.40, notes: "Isenção anual US$ 18k por pessoa" },
  { code: "Self-Employment Tax", name: "Imposto Autônomo", rate: "15,3%", base: "Lucro líquido autônomo", defaultRate: 0.153, notes: "12,4% SS + 2,9% Medicare" },
  { code: "NIIT", name: "Imposto sobre Renda de Investimentos", rate: "3,8%", base: "Renda de investimento >US$ 200k", defaultRate: 0.038, notes: "Net Investment Income Tax" },
  { code: "AMT", name: "Imposto Mínimo Alternativo", rate: "26% ou 28%", base: "Renda ajustada alta", defaultRate: 0.26, notes: "Garante tributação mínima para alta renda" },
  { code: "Excise Tax", name: "Imposto Especial (Federal)", rate: "Variável", base: "Combustíveis, tabaco, álcool", defaultRate: 0.10, notes: "Similar ao IPI brasileiro" },
];

export const US_STATE_TAXES = [
  { code: "State Income Tax", name: "Imposto de Renda Estadual", rate: "0% a 13,3%", base: "Renda tributável", defaultRate: 0.05, notes: "9 estados não cobram (TX, FL, NV...)" },
  { code: "Sales Tax", name: "Imposto sobre Vendas", rate: "0% a 10,25%", base: "Valor da compra", defaultRate: 0.07, notes: "Estadual + local, não incluso no preço" },
  { code: "Property Tax", name: "Imposto sobre Propriedade", rate: "0,5% a 2,5%", base: "Valor de mercado do imóvel", defaultRate: 0.012, notes: "Anual, principal imposto local nos EUA" },
  { code: "State Estate Tax", name: "Imposto Herança Estadual", rate: "0% a 20%", base: "Patrimônio", defaultRate: 0.10, notes: "Apenas alguns estados cobram" },
];

// ===== ITEM CATEGORIES FOR SIMULATION =====
export const ITEM_CATEGORIES = [
  { value: "produto", label: "Produto (mercadoria)", brTaxes: ["ICMS", "IPI", "PIS", "COFINS"], usTaxes: ["Sales Tax"] },
  { value: "servico", label: "Serviço", brTaxes: ["ISS", "PIS", "COFINS"], usTaxes: ["Sales Tax"] },
  { value: "imovel_compra", label: "Compra de Imóvel", brTaxes: ["ITBI", "IRPF"], usTaxes: ["Property Tax"] },
  { value: "veiculo", label: "Veículo", brTaxes: ["ICMS", "IPI", "IPVA"], usTaxes: ["Sales Tax"] },
  { value: "salario", label: "Salário/Renda", brTaxes: ["IRPF", "INSS"], usTaxes: ["Federal Income Tax", "Social Security", "Medicare", "State Income Tax"] },
  { value: "investimento", label: "Ganho de Capital", brTaxes: ["IRPF"], usTaxes: ["Capital Gains (LT)", "NIIT"] },
  { value: "heranca", label: "Herança/Doação", brTaxes: ["ITCMD"], usTaxes: ["Estate Tax"] },
  { value: "importacao", label: "Importação", brTaxes: ["II", "IPI", "ICMS", "PIS", "COFINS"], usTaxes: ["Sales Tax"] },
  { value: "combustivel", label: "Combustível", brTaxes: ["ICMS", "CIDE", "PIS", "COFINS"], usTaxes: ["Excise Tax", "Sales Tax"] },
  { value: "aluguel", label: "Aluguel recebido", brTaxes: ["IRPF"], usTaxes: ["Federal Income Tax", "State Income Tax"] },
];

export interface SimulationItem {
  id: string;
  name: string;
  category: string;
  priceBrl: number;
  priceUsd: number;
}

// Approximate tax rates for simulation
const BR_TAX_RATES: Record<string, number> = {
  "ICMS": 0.18, "IPI": 0.10, "PIS": 0.0165, "COFINS": 0.076, "ISS": 0.05,
  "ITBI": 0.03, "IPVA": 0.04, "ITCMD": 0.04, "IRPF": 0.15, "INSS": 0.11,
  "II": 0.20, "CIDE": 0.10, "IOF": 0.0638, "FGTS": 0.08,
};

const US_TAX_RATES: Record<string, number> = {
  "Sales Tax": 0.07, "Federal Income Tax": 0.22, "Social Security": 0.062,
  "Medicare": 0.0145, "State Income Tax": 0.05, "Capital Gains (LT)": 0.15,
  "NIIT": 0.038, "Property Tax": 0.012, "Estate Tax": 0.40, "Excise Tax": 0.10,
};

export function calculateItemTaxes(item: SimulationItem) {
  const category = ITEM_CATEGORIES.find(c => c.value === item.category);
  if (!category) return { brTotal: 0, usTotal: 0, brDetails: [], usDetails: [] };

  const brDetails = category.brTaxes.map(tax => {
    const rate = BR_TAX_RATES[tax] || 0;
    return { tax, rate, amount: item.priceBrl * rate };
  });

  const usDetails = category.usTaxes.map(tax => {
    const rate = US_TAX_RATES[tax] || 0;
    return { tax, rate, amount: item.priceUsd * rate };
  });

  return {
    brTotal: brDetails.reduce((s, d) => s + d.amount, 0),
    usTotal: usDetails.reduce((s, d) => s + d.amount, 0),
    brDetails,
    usDetails,
  };
}
