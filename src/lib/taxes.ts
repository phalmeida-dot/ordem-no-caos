// =====================================================
// IRPF 2026 — Tabela progressiva + Redutor (Lei 14.848/2024)
// A tabela progressiva tradicional é MANTIDA.
// A novidade é o REDUTOR que zera o IR para rendas até R$ 5.000
// e reduz gradualmente até R$ 7.350.
// =====================================================

// Tabela progressiva mensal IRPF 2026 (base de cálculo = bruto − INSS)
export const IRPF_TABLE_2026 = [
  { faixa_max: 2428.80, aliquota: 0, deducao: 0, label: "Isento" },
  { faixa_max: 2826.65, aliquota: 0.075, deducao: 182.16, label: "7,5%" },
  { faixa_max: 3751.05, aliquota: 0.15, deducao: 394.16, label: "15%" },
  { faixa_max: 4664.68, aliquota: 0.225, deducao: 675.49, label: "22,5%" },
  { faixa_max: Infinity, aliquota: 0.275, deducao: 908.73, label: "27,5%" },
];

// Redutor mensal IRPF 2026 (Lei nº 15.270/2025)
// Isenção total até R$ 5.000 + redução gradual até R$ 7.350
// Aplica-se APÓS o cálculo pela tabela progressiva.
// O redutor nunca gera imposto negativo.
export const IRPF_REDUTOR_2026 = {
  faixaIsencaoTotal: 5000.00,    // Renda mensal até este valor: IR zerado
  faixaReducaoMax: 7350.00,      // Acima deste valor: sem redutor
  redutorMaximo: 312.89,         // Redutor máximo (zera IR até R$ 5.000)
  // Fórmula para renda entre R$ 5.000,01 e R$ 7.350,00:
  // redutor = 978,62 − (0,133145 × renda_mensal_tributavel)
  coeficienteA: 978.62,
  coeficienteB: 0.133145,
};

// Redutor ANUAL IRPF 2026 (para declaração 2027, ano-calendário 2026)
export const IRPF_REDUTOR_ANUAL_2026 = {
  faixaIsencaoTotal: 60000.00,   // Renda anual até este valor: IR zerado
  faixaReducaoMax: 88200.00,     // Acima deste valor: sem redutor
  redutorMaximo: 2694.15,        // Redutor máximo anual
  // Fórmula: redutor = 8.429,73 − (0,095575 × renda_anual_tributavel)
  coeficienteA: 8429.73,
  coeficienteB: 0.095575,
};

// Tabela progressiva ANUAL IRPF 2026
export const IRPF_TABLE_ANUAL_2026 = [
  { faixa_max: 28467.20, aliquota: 0, deducao: 0, label: "Isento" },
  { faixa_max: 33919.80, aliquota: 0.075, deducao: 2135.04, label: "7,5%" },
  { faixa_max: 45012.60, aliquota: 0.15, deducao: 4679.03, label: "15%" },
  { faixa_max: 55976.16, aliquota: 0.225, deducao: 8054.97, label: "22,5%" },
  { faixa_max: Infinity, aliquota: 0.275, deducao: 10853.78, label: "27,5%" },
];

// Deduções e limites IRPF 2026 (Lei nº 15.191/2025)
export const IRPF_DEDUCOES_2026 = {
  deducaoDependente: 189.59,           // Mensal por dependente
  descontoSimplificadoMensal: 607.20,  // Limite mensal desconto simplificado
  isentoPrevidenciario65: 1903.98,     // Rendimentos previdenciários isentos 65+
  leiProgressiva: "Lei nº 15.191/2025",
  leiRedutor: "Lei nº 15.270/2025",
};

// INSS 2026 table (progressive, teto atualizado pelo INPC)
export const INSS_TABLE_2026 = [
  { faixa_max: 1583.67, aliquota: 0.075 },
  { faixa_max: 2914.92, aliquota: 0.09 },
  { faixa_max: 4372.06, aliquota: 0.12 },
  { faixa_max: 8510.73, aliquota: 0.14 },
];

// Keep old tables for reference
export const IRPF_TABLE_2025 = [
  { faixa_max: 2259.20, aliquota: 0, deducao: 0, label: "Isento" },
  { faixa_max: 2826.65, aliquota: 0.075, deducao: 169.44, label: "7,5%" },
  { faixa_max: 3751.05, aliquota: 0.15, deducao: 381.44, label: "15%" },
  { faixa_max: 4664.68, aliquota: 0.225, deducao: 662.77, label: "22,5%" },
  { faixa_max: Infinity, aliquota: 0.275, deducao: 896.00, label: "27,5%" },
];

export const INSS_TABLE_2025 = [
  { faixa_max: 1518.00, aliquota: 0.075 },
  { faixa_max: 2793.88, aliquota: 0.09 },
  { faixa_max: 4190.83, aliquota: 0.12 },
  { faixa_max: 8157.41, aliquota: 0.14 },
];

export function calculateINSS(salary: number): number {
  let inss = 0;
  let prev = 0;
  for (const faixa of INSS_TABLE_2026) {
    const base = Math.min(salary, faixa.faixa_max) - prev;
    if (base <= 0) break;
    inss += base * faixa.aliquota;
    prev = faixa.faixa_max;
  }
  return inss;
}

/**
 * Calcula o redutor mensal do IRPF 2026.
 * @param rendaMensalTributavel — renda bruta mensal (antes de INSS), usada para determinar faixa do redutor
 * @param impostoApurado — IR calculado pela tabela progressiva
 * @returns valor do redutor (limitado ao imposto apurado, nunca negativo)
 */
export function calculateRedutorIRPF(rendaMensalTributavel: number, impostoApurado: number): number {
  const r = IRPF_REDUTOR_2026;
  let redutor = 0;
  if (rendaMensalTributavel <= r.faixaIsencaoTotal) {
    redutor = r.redutorMaximo;
  } else if (rendaMensalTributavel <= r.faixaReducaoMax) {
    redutor = r.coeficienteA - (r.coeficienteB * rendaMensalTributavel);
  }
  // Redutor não pode ser negativo nem ultrapassar o imposto apurado
  return Math.max(0, Math.min(redutor, impostoApurado));
}

export function calculateIRPF(baseCalculo: number, rendaBrutaMensal?: number): number {
  const faixa = IRPF_TABLE_2026.find(f => baseCalculo <= f.faixa_max) || IRPF_TABLE_2026[IRPF_TABLE_2026.length - 1];
  const impostoApurado = Math.max(0, baseCalculo * faixa.aliquota - faixa.deducao);
  
  // Aplicar redutor 2026 se renda bruta informada
  const rendaRef = rendaBrutaMensal ?? baseCalculo;
  const redutor = calculateRedutorIRPF(rendaRef, impostoApurado);
  
  return Math.max(0, impostoApurado - redutor);
}

export function calculateNetSalary(grossSalary: number) {
  const inss = calculateINSS(grossSalary);
  const baseIRPF = grossSalary - inss;
  const irpf = calculateIRPF(baseIRPF, grossSalary);
  const netSalary = grossSalary - inss - irpf;
  
  // Calcular imposto SEM redutor para mostrar economia
  const faixa = IRPF_TABLE_2026.find(f => baseIRPF <= f.faixa_max) || IRPF_TABLE_2026[IRPF_TABLE_2026.length - 1];
  const irpfSemReducao = Math.max(0, baseIRPF * faixa.aliquota - faixa.deducao);
  const economiaReducao = irpfSemReducao - irpf;
  
  return {
    grossSalary,
    inss,
    irpf,
    baseIRPF,
    netSalary,
    aliquotaEfetiva: grossSalary > 0 ? ((inss + irpf) / grossSalary) * 100 : 0,
    irpfSemReducao,
    economiaReducao,
  };
}

// Calculate salary breakdown for multiple values (for chart)
export function calculateSalaryRange(salaries: number[]) {
  return salaries.map(s => {
    const calc = calculateNetSalary(s);
    return {
      salario: s,
      liquido: calc.netSalary,
      inss: calc.inss,
      irpf: calc.irpf,
      aliquota: calc.aliquotaEfetiva,
    };
  });
}

export interface TaxRateDaily {
  id: string;
  date: string;
  country: string;
  selic_annual: number | null;
  cdi_annual: number | null;
  ipca_12m: number | null;
  inpc_12m: number | null;
  irpf_table_json: any;
  inss_table_json: any;
  us_fed_funds: number | null;
  us_cpi_12m: number | null;
  us_treasury_10y: number | null;
  icms_media: number | null;
  iof_cambio: number | null;
  notes: string | null;
}
