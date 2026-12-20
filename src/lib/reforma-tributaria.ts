// Reforma Tributária sobre o Consumo — EC 132/2023 + LC 214/2025
// Comparador estruturado Brasil (antes/depois) × EUA

export interface TributoConsumoModelo {
  nome: string;
  tipo: "IVA" | "PIS/COFINS" | "ICMS" | "ISS" | "IPI" | "SalesTax" | "IncomeTax" | "Outros";
  base: string;
  enteFederativo: string;
  observacoes: string;
}

export interface ReformaTributariaConsumo {
  descricaoGeral: string;
  referenciaLegal: string;
  dataVigenciaPrevista: string;
  tributosSubstituidos: TributoConsumoModelo[];
  novosTributos: TributoConsumoModelo[];
  principios: string[];
  reflexosCargaEfetiva: string;
  reflexosComplexidade: string;
  reflexosSetoriais: string;
}

export const reformaTributariaBR: ReformaTributariaConsumo = {
  descricaoGeral:
    "A Reforma Tributária sobre o consumo (EC 132/2023, regulamentada pela LC 214/2025) substitui múltiplos tributos cumulativos e não cumulativos (PIS, Cofins, IPI, ICMS, ISS) por um modelo de IVA dual — CBS federal e IBS subnacional — além de um Imposto Seletivo sobre bens prejudiciais à saúde e ao meio ambiente.",
  referenciaLegal: "Emenda Constitucional 132/2023 · Lei Complementar 214/2025",
  dataVigenciaPrevista:
    "Transição escalonada a partir de 2026, com convivência entre o sistema antigo e o novo IVA dual.",
  tributosSubstituidos: [
    {
      nome: "PIS/Pasep",
      tipo: "PIS/COFINS",
      base: "Receita / faturamento",
      enteFederativo: "União",
      observacoes: "Tributo federal sobre receitas, com regimes cumulativos e não cumulativos; será substituído pela CBS.",
    },
    {
      nome: "Cofins",
      tipo: "PIS/COFINS",
      base: "Receita / faturamento",
      enteFederativo: "União",
      observacoes: "Contribuição sobre o faturamento, complexa e com múltiplos regimes especiais; substituída pela CBS.",
    },
    {
      nome: "IPI",
      tipo: "IPI",
      base: "Produtos industrializados",
      enteFederativo: "União",
      observacoes: "Tributo seletivo sobre produtos industrializados; terá incidência reduzida ou substituída pelo Imposto Seletivo.",
    },
    {
      nome: "ICMS",
      tipo: "ICMS",
      base: "Mercadorias, transporte e comunicação",
      enteFederativo: "Estados e DF",
      observacoes: "Principal imposto estadual, com forte guerra fiscal e complexidade interestadual; substituído pelo IBS.",
    },
    {
      nome: "ISS",
      tipo: "ISS",
      base: "Prestação de serviços",
      enteFederativo: "Municípios",
      observacoes: "Tributo municipal com grande heterogeneidade de alíquotas; substituído pelo IBS.",
    },
  ],
  novosTributos: [
    {
      nome: "CBS (Contribuição sobre Bens e Serviços)",
      tipo: "IVA",
      base: "Operações com bens e serviços",
      enteFederativo: "União",
      observacoes: "IVA federal não cumulativo, com crédito amplo, substituindo PIS/Cofins.",
    },
    {
      nome: "IBS (Imposto sobre Bens e Serviços)",
      tipo: "IVA",
      base: "Consumo de bens e serviços",
      enteFederativo: "Estados, DF e Municípios (Comitê Gestor)",
      observacoes: "IVA subnacional que unifica ICMS e ISS, com gestão centralizada por Comitê Gestor.",
    },
    {
      nome: "Imposto Seletivo",
      tipo: "Outros",
      base: "Bens prejudiciais à saúde / meio ambiente",
      enteFederativo: "União",
      observacoes: "Tributo extrafiscal com alíquotas elevadas para desestimular consumo de produtos específicos (tabaco, bebidas, combustíveis fósseis etc.).",
    },
  ],
  principios: [
    "Neutralidade — não aumentar a carga global, mas redistribuir entre setores com regras mais uniformes.",
    "Não cumulatividade plena — créditos amplos ao longo de toda a cadeia, eliminando cascata.",
    "Tributação no destino — alinhamento com padrões internacionais de IVA, reduzindo guerra fiscal.",
    "Simplificação — menos tributos, legislação unificada e menor custo de conformidade.",
  ],
  reflexosCargaEfetiva:
    "A meta é manter a carga global sobre o consumo próxima ao patamar anterior, porém com redistribuição setorial: setores hoje favorecidos por regimes especiais podem ter aumento de carga, enquanto atividades impactadas por cumulatividade podem ter alívio.",
  reflexosComplexidade:
    "Espera-se significativa redução de litígios e de custos de conformidade, pela unificação de legislação, simplificação de créditos e centralização da arrecadação/fiscalização do IBS.",
  reflexosSetoriais:
    "Serviços intensivos em mão de obra (hoje sujeitos ao ISS) podem enfrentar elevação de alíquota efetiva, enquanto cadeias industriais longas tendem a se beneficiar da não cumulatividade plena.",
};

export interface ComparadorTributosJuros {
  pais: "Brasil" | "EUA";
  cargaTributariaConsumo: string;
  modeloConsumo: string;
  observacoesModelo: string;
}

export const comparadorTributosJuros: ComparadorTributosJuros[] = [
  {
    pais: "Brasil",
    cargaTributariaConsumo:
      "Alta participação de tributos sobre o consumo na arrecadação total. Transição de um modelo fragmentado (PIS/Cofins, IPI, ICMS, ISS) para IVA dual (CBS + IBS) + Imposto Seletivo.",
    modeloConsumo:
      "IVA dual nacional (CBS federal + IBS subnacional), tributos cobrados no destino, créditos amplos e gestão cooperativa entre entes federativos.",
    observacoesModelo:
      "Período de transição com convivência de sistemas. Comitê Gestor do IBS será responsável por arrecadação, rateio e fiscalização.",
  },
  {
    pais: "EUA",
    cargaTributariaConsumo:
      "Menor participação relativa de tributos sobre o consumo. Maior peso de income tax pessoal e corporativo; sales taxes variam por estado/município.",
    modeloConsumo:
      "Sistema descentralizado de sales tax, sem IVA nacional, com alíquotas e bases heterogêneas entre estados e localidades.",
    observacoesModelo:
      "A inexistência de IVA nacional e a autonomia dos estados geram diversidade de regimes, porém com estrutura jurídica menos complexa que o antigo modelo brasileiro de ICMS + ISS.",
  },
];
