/**
 * Resumo executivo de cada módulo — usado para exportação em PDF
 */

export interface ModuleSummary {
  id: string;
  title: string;
  tagline: string;
  positioning: string;
  competitors: string[];
  /** Comparativo lado a lado vs. principais concorrentes */
  comparison?: {
    headers: string[]; // ["Recurso", "ONC", "Concorrente A", ...]
    rows: string[][];
  };
  features: { group: string; items: string[] }[];
  technical: { label: string; value: string }[];
  /** Métricas quantitativas (cards) */
  metrics: { label: string; value: string; sub?: string }[];
  /** Integrações externas */
  integrations: string[];
  highlights: string[];
  /** Posição no ecossistema ONC: 1-10 */
  complexityScore: number;
}

// ============================================================
// MÉTRICAS GLOBAIS DO SISTEMA (referência cruzada)
// ============================================================
export const ONC_GLOBAL_METRICS = {
  totalLines: "87.500+",
  frontendLines: "77.500+",
  edgeFunctionLines: "9.900+",
  totalFiles: "379",
  edgeFunctions: "75+",
  sqlMigrations: "92",
  sqlTables: "90+",
  modules: "20",
  languages: "7 (PT, EN, ES, FR, IT, ZH, JA)",
  rlsPolicies: "100% das tabelas",
};

export const MODULE_SUMMARIES: Record<string, ModuleSummary> = {
  "ordem-financeira": {
    id: "ordem-financeira",
    title: "Ordem Financeira",
    tagline: "Sistema de Gestão Patrimonial Familiar",
    positioning:
      "Plataforma completa de gestão financeira pessoal e familiar com 12 sub-módulos integrados, comparável a Mobills + GuiaBolso + Kinvo + Organizze + simuladores fiscais profissionais — em um único hub.",
    competitors: ["Mobills", "GuiaBolso", "Kinvo", "Organizze", "Olivia"],
    comparison: {
      headers: ["Recurso", "ONC", "Mobills", "Organizze", "Kinvo"],
      rows: [
        ["Gestão de transações", "✓", "✓", "✓", "—"],
        ["Importação extrato via IA", "✓", "—", "—", "—"],
        ["Recorrências projetadas editáveis", "✓", "Parcial", "—", "—"],
        ["Carteira de investimentos", "✓", "Parcial", "—", "✓"],
        ["Simulador IRPF 2026", "✓", "—", "—", "—"],
        ["Inflação personalizada", "✓", "—", "—", "—"],
        ["Multi-família com vínculos", "✓", "—", "—", "—"],
        ["Multi-moeda BRL/USD", "✓", "—", "Parcial", "—"],
        ["Vault criptografado", "✓", "—", "—", "—"],
        ["Open-source/self-host", "—", "—", "—", "—"],
      ],
    },
    features: [
      {
        group: "Dashboard & Perfil",
        items: [
          "Dashboard consolidado: investimentos, dividendos, metas, parcelamentos, faturas e ativos",
          "Perfil patrimonial com classificação tripla de riqueza (ONC, percentil global, padrão IBGE)",
          "Enriquecimento por CPF via 7 endpoints do Portal da Transparência",
        ],
      },
      {
        group: "Contas, Transações & Checklist",
        items: [
          "Múltiplas contas bancárias multi-moeda BRL/USD",
          "Saldo automático via trigger SQL e suporte a chaves PIX",
          "Transações com recorrências projetadas e materialização sob demanda",
          "Calendário mensal interativo (date-fns)",
          "Importação de extratos via IA (parse-bank-statement)",
          "Checklist de contas com vínculo bidirecional a transações",
        ],
      },
      {
        group: "Patrimônio & Investimentos",
        items: [
          "Ativos físicos (imóveis, veículos, bens)",
          "Carteira diversificada (ações, FIIs, renda fixa, cripto)",
          "Histórico de dividendos vinculado aos ativos",
          "Metas financeiras com progresso",
        ],
      },
      {
        group: "Parcelamentos, Faturas, IR & Inflação",
        items: [
          "Parse IA de faturas em PDF com detecção de parcelamentos",
          "Assistente IRPF 2026 (legislação atualizada)",
          "Inflação personalizada vs. IPCA oficial",
          "Sincronização semanal de combustíveis (ANP)",
        ],
      },
    ],
    metrics: [
      { label: "Linhas de código", value: "~6.500", sub: "frontend + edge" },
      { label: "Tabelas SQL", value: "11", sub: "dedicadas ao módulo" },
      { label: "Hooks React", value: "12" },
      { label: "Edge Functions", value: "5" },
      { label: "Componentes", value: "15+" },
      { label: "Triggers SQL", value: "3" },
    ],
    technical: [
      { label: "Complexidade", value: "8/10 — Alta" },
      { label: "Modelo de dados", value: "11 tabelas com RLS por usuário" },
      { label: "Stack IA", value: "Gemini Flash (OCR + parse de extratos)" },
      { label: "Triggers", value: "Saldo automático, projeção de recorrentes, vínculo checklist↔transação" },
      { label: "Validações", value: "Zod em todas as edge functions" },
    ],
    integrations: ["Portal da Transparência (CPF)", "ANP (combustíveis)", "IBGE (IPCA)", "Receita Federal (IRPF)", "Processamento local"],
    highlights: [
      "Único concorrente brasileiro a unir gestão financeira + IR + simulação fiscal + IA generativa",
      "Materialização de recorrências projetadas sem afetar a série base",
      "RLS por usuário em 100% das tabelas",
      "Trigger automático que atualiza saldo de conta a cada transação",
    ],
    complexityScore: 8,
  },

  "wonc": {
    id: "wonc",
    title: "WONC — Workflow Office for Notary & Compliance",
    tagline: "Gestão Eletrônica de Documentos e Processos Administrativos",
    positioning:
      "Sistema GED de nível governamental — concorrente direto do SEI! (Governo Federal), 1Doc, ProcessoNet e Fluxo Sankhya, com diferenciais de IA generativa nativa e arquitetura SaaS multi-tenant.",
    competitors: ["SEI! (Gov)", "1Doc", "ProcessoNet", "Fluxo Sankhya", "DocuSign"],
    comparison: {
      headers: ["Recurso", "ONC/WONC", "SEI!", "1Doc", "DocuSign"],
      rows: [
        ["Autuação de processos", "✓", "✓", "✓", "—"],
        ["Tramitação multi-unidade", "✓", "✓", "✓", "—"],
        ["Conformidade CONARQ/e-ARQ", "✓", "✓", "Parcial", "—"],
        ["Tabela de temporalidade", "✓", "✓", "—", "—"],
        ["IA nativa para análise", "✓", "—", "—", "—"],
        ["Insight diário do dashboard", "✓", "—", "—", "—"],
        ["Assinatura eletrônica interna", "✓", "✓", "✓", "✓"],
        ["Assinatura pública sem cadastro", "✓", "—", "—", "Parcial"],
        ["Audit trail bancário", "✓", "Parcial", "Parcial", "✓"],
        ["Multi-tenant SaaS", "✓", "—", "✓", "✓"],
        ["Cadastro só por convite", "✓", "—", "—", "—"],
      ],
    },
    features: [
      {
        group: "Núcleo Operacional",
        items: [
          "Dashboard com KPIs em tempo real e Insight IA diário",
          "Caixa de entrada: notificações, delegações e tarefas",
          "Processos com numeração automática (RPC dedicado)",
          "9 status (rascunho → autuado → ... → arquivado)",
          "4 níveis de sigilo + 5 níveis de prioridade + SLA configurável",
        ],
      },
      {
        group: "Detalhe de Processo (9 painéis)",
        items: [
          "Pasta Digital: cronológica ou em árvore + impressão PDF individual ou completa",
          "Tramitações timeline entre unidades",
          "Editor rico com versionamento e comentários colaborativos",
          "Assinaturas internas e públicas com bloqueio pós-assinatura",
          "Tarefas, reuniões, participantes, genealogia, linha do tempo unificada",
        ],
      },
      {
        group: "Gestão Arquivística (CONARQ)",
        items: [
          "Plano de classificação hierárquico",
          "Tabela de temporalidade (corrente, intermediária, permanente)",
          "Lotes de eliminação com edital + termo",
          "Dashboard de conformidade com prazos legais",
        ],
      },
      {
        group: "IA, Comunicação & Portal Externo",
        items: [
          "Insight diário + análise de processo + chat contextual",
          "Mensagens, notificações realtime, comentários colaborativos",
          "Cadastro exclusivamente por convite (link único)",
          "Audit trail completo (actor, timestamp, antes/depois)",
          "Portal externo: cidadãos assinam sem cadastro",
        ],
      },
    ],
    metrics: [
      { label: "Linhas de código", value: "~18.000", sub: "maior módulo do sistema" },
      { label: "Tabelas SQL", value: "20+" },
      { label: "Hooks React", value: "18" },
      { label: "Edge Functions", value: "5" },
      { label: "Componentes", value: "40+" },
      { label: "Rotas/Páginas", value: "24" },
    ],
    technical: [
      { label: "Complexidade", value: "10/10 — Empresarial" },
      { label: "Conformidade legal", value: "CONARQ + Lei 8.159/91 + e-ARQ Brasil" },
      { label: "Stack IA", value: "Gemini Flash (insights, análise, validação)" },
      { label: "Realtime", value: "Notificações + comentários (Atualização local)" },
      { label: "Multi-tenant", value: "Isolamento por unidade + papel + RLS" },
    ],
    integrations: ["Armazenamento local (anexos)", "Atualização local", "Processamento local", "Edge Functions de email transacional", "Portal de assinatura pública"],
    highlights: [
      "Concorrente direto do SEI! com IA nativa que o SEI! não possui",
      "Conformidade total com CONARQ, Lei 8.159/91 e e-ARQ Brasil",
      "Assinatura pública via link único — sem cadastro do cidadão",
      "Audit trail completo de nível bancário",
      "Único GED brasileiro multi-tenant com IA generativa",
    ],
    complexityScore: 10,
  },

  "imposto-renda": {
    id: "imposto-renda",
    title: "Imposto de Renda PRO",
    tagline: "Vault de documentos e simulador IRPF 2025/2026",
    positioning: "Suite fiscal completa que substitui Contabilizei + simuladores tradicionais, com IA assistente baseada em legislação atualizada de 2026.",
    competitors: ["Contabilizei", "Receitanet", "Simulador RFB"],
    comparison: {
      headers: ["Recurso", "ONC", "Contabilizei", "Receitanet"],
      rows: [
        ["Simulador IRPF 2026", "✓", "✓", "✓"],
        ["Vault criptografado AES-256", "✓", "—", "—"],
        ["Assistente IA conversacional", "✓", "—", "—"],
        ["Gestão de dependentes", "✓", "✓", "✓"],
        ["Legislação atualizada 2026", "✓", "✓", "✓"],
        ["Custo mensal", "Único pagamento", "R$ 50+/mês", "Grátis"],
      ],
    },
    features: [
      { group: "Núcleo", items: [
        "Vault de documentos com criptografia AES-256-GCM",
        "Cadastro de dependentes com vínculos familiares",
        "Simulador IRPF 2025/2026 com tabela atualizada",
        "Assistente IA (ir-assistant) baseado em legislação vigente",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.800" },
      { label: "Edge Functions", value: "1", sub: "ir-assistant" },
      { label: "Integração IA", value: "Gemini Flash" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Média-Alta" },
      { label: "Base legal", value: "Decreto 12.797/2025 (R$ 1.621), teto INSS R$ 8.157,41" },
      { label: "Criptografia", value: "AES-256-GCM client-side" },
    ],
    integrations: ["Receita Federal (tabelas)", "Processamento local", "Vault Seguro (módulo)"],
    highlights: ["Único simulador IRPF brasileiro com IA conversacional", "Vault criptografado para documentos fiscais"],
    complexityScore: 7,
  },

  "tributos-juros": {
    id: "tributos-juros",
    title: "Tributos & Juros",
    tagline: "Calculadora fiscal e monetária completa",
    positioning: "Hub centralizado com IRPF, INSS, Selic, CDI e os efeitos da Reforma Tributária 2026 (EC 132/2023).",
    competitors: ["Calculadoras de bancos", "Sites educação financeira"],
    features: [
      { group: "Cálculos disponíveis", items: [
        "IRPF com tabela atualizada 2026",
        "INSS por faixa contributiva",
        "Selic e CDI em tempo real",
        "Reforma Tributária: PIS/Cofins/ICMS/ISS → CBS+IBS",
        "Simulador de imposto sobre consumo",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~2.200" },
      { label: "Edge Functions", value: "2", sub: "sync-tax-rates, compare-taxes" },
      { label: "Catálogo fiscal", value: "tax-catalog.ts" },
    ],
    technical: [
      { label: "Complexidade", value: "6/10 — Média" },
      { label: "Sincronização", value: "sync-tax-rates (semanal via pg_cron)" },
    ],
    integrations: ["Banco Central (Selic)", "Receita Federal", "EC 132/2023"],
    highlights: ["Detalhamento completo da Reforma Tributária 2026", "Comparador de regimes tributários"],
    complexityScore: 6,
  },

  "sinais-liquidez": {
    id: "sinais-liquidez",
    title: "Sinais de Liquidez",
    tagline: "Inteligência macro para BTC, ouro e USD",
    positioning: "Plataforma de análise macroeconômica que integra 15+ indicadores em tempo real, comparável ao Bloomberg Terminal e TradingView Pro, mas com IA generativa para projeções.",
    competitors: ["Bloomberg Terminal", "TradingView Pro", "CoinGlass", "Alternative.me"],
    comparison: {
      headers: ["Recurso", "ONC", "Bloomberg", "TradingView", "CoinGlass"],
      rows: [
        ["BTC/Gold/USD signals", "✓", "✓", "Parcial", "Parcial"],
        ["Global Liquidity Score", "✓", "Parcial", "—", "—"],
        ["Fear & Greed integrado", "✓", "—", "—", "✓"],
        ["IA Evaluator (projeções 30/90/365d)", "✓", "—", "—", "—"],
        ["Axiomas de Zurique automatizados", "✓", "—", "—", "—"],
        ["Backtest histórico", "✓", "✓", "✓", "Parcial"],
        ["Custo mensal", "Único pagamento", "US$ 2.000+", "US$ 60+", "US$ 30+"],
      ],
    },
    features: [
      { group: "Sinais & Indicadores", items: [
        "BTC, ouro e USD com sinais buy/sell/hold",
        "Global Liquidity Score (GLS) com variações 30d/90d",
        "Fear & Greed Index (Alternative.me)",
        "VIX, MOVE, DXY, UST10Y, ETF flows",
        "Regime de liquidez e regime de risco macro",
      ] },
      { group: "Avaliador IA & Alocação", items: [
        "Projeções 30d/90d/1y via Gemini Flash com 15+ inputs macro",
        "Alocador integrado aos 12 Axiomas de Zurique",
        "Stablecoin Allocator dinâmico",
        "Backtest histórico e accuracy de previsões",
      ] },
      { group: "Pipeline Automatizado", items: [
        "Captura diária via NewsAPI",
        "Classificação de notícias (classify-daily-news)",
        "pg_cron jobs para sincronização contínua",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~12.000" },
      { label: "Indicadores monitorados", value: "15+" },
      { label: "Edge Functions", value: "10+" },
      { label: "Componentes", value: "20+" },
      { label: "Cron jobs", value: "Diário (6h Manaus)" },
    ],
    technical: [
      { label: "Complexidade", value: "9/10 — Empresarial" },
      { label: "Stack IA", value: "Gemini Flash + 15 inputs macro" },
      { label: "Pipeline", value: "pg_cron + NewsAPI + Alternative.me + edge functions" },
    ],
    integrations: ["NewsAPI", "Alternative.me (F&G)", "FRED (USD/macro)", "CoinGecko", "Processamento local"],
    highlights: [
      "Único sistema brasileiro com Axiomas de Zurique automatizados",
      "Confiança dinâmica calculada por regime",
      "Substitui assinaturas de Bloomberg/TradingView por fração do custo",
    ],
    complexityScore: 9,
  },

  "previdencias": {
    id: "previdencias",
    title: "Previdências",
    tagline: "Simulador completo INSS + RPPS + RPC",
    positioning: "Calculadora previdenciária com matriz comparativa entre Pública, Privada e Bolsa.",
    competitors: ["Meu INSS", "Calculadoras bancárias"],
    features: [
      { group: "Simulações", items: [
        "INSS (RGPS) com regras pós-EC 103/2019",
        "RPPS (servidores públicos)",
        "RPC (regimes complementares)",
        "Comparador Pública vs. Privada vs. Bolsa",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.500" },
      { label: "Bases públicas", value: "TSE, CVM, RFB" },
    ],
    technical: [
      { label: "Complexidade", value: "6/10 — Média" },
      { label: "Cálculo central", value: "src/lib/pension.ts" },
    ],
    integrations: ["TSE", "CVM", "Receita Federal"],
    highlights: ["Único simulador que compara três regimes lado a lado", "Cenários personalizáveis por idade e contribuição"],
    complexityScore: 6,
  },

  "vault": {
    id: "vault",
    title: "Vault Seguro",
    tagline: "Cofre AES-256-GCM para dados sensíveis",
    positioning: "Gerenciador de senhas e documentos com criptografia de nível bancário, comparável a 1Password e Bitwarden.",
    competitors: ["1Password", "Bitwarden", "LastPass"],
    comparison: {
      headers: ["Recurso", "ONC", "1Password", "Bitwarden"],
      rows: [
        ["AES-256-GCM client-side", "✓", "✓", "✓"],
        ["Senhas, cartões, documentos", "✓", "✓", "✓"],
        ["Integrado a 19 outros módulos", "✓", "—", "—"],
        ["Custo mensal", "Único pagamento", "US$ 3+", "US$ 1+"],
      ],
    },
    features: [
      { group: "Recursos", items: [
        "Criptografia AES-256-GCM client-side",
        "Senhas, cartões e documentos",
        "Edição com rastreamento de alterações",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.200" },
      { label: "Algoritmo", value: "AES-256-GCM" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Média-Alta" },
      { label: "Biblioteca", value: "Web Crypto API (nativa do browser)" },
      { label: "Modelo zero-knowledge", value: "Servidor nunca vê dados em claro" },
    ],
    integrations: ["Web Crypto API", "Armazenamento local (criptografado)"],
    highlights: ["Criptografia 100% client-side — servidor nunca vê os dados em claro", "Integrado nativamente a IR, Saúde, etc."],
    complexityScore: 7,
  },

  "aquisicoes": {
    id: "aquisicoes",
    title: "Aquisições Racionais",
    tagline: "Decisão de compra à vista vs. parcelado com IA",
    positioning: "Análise fiscal de compras integrando tributos embutidos via IA.",
    competitors: ["Calculadoras de financiamento", "Apps de educação financeira"],
    features: [
      { group: "Análise", items: [
        "Comparativo à vista vs. parcelado com taxa real",
        "Estimativa de tributos embutidos via IA (estimate-price)",
        "Geração de imagens de produto via IA",
        "Cálculo de impacto patrimonial",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.800" },
      { label: "Edge Functions", value: "1", sub: "estimate-price" },
    ],
    technical: [
      { label: "Complexidade", value: "5/10 — Média" },
      { label: "Stack IA", value: "Gemini Flash + geração de imagens" },
    ],
    integrations: ["Processamento local"],
    highlights: ["Único comparador que considera tributos brasileiros embutidos"],
    complexityScore: 5,
  },

  "tarefas": {
    id: "tarefas",
    title: "Organizador de Tarefas",
    tagline: "Demandas, prioridades e gestão documental",
    positioning: "Gestor de demandas com calendário e anexos multimídia, comparável a Todoist + Trello.",
    competitors: ["Todoist", "Trello", "TickTick"],
    features: [
      { group: "Recursos", items: [
        "Demandas com prioridade e status",
        "Visualização lista ou calendário mensal",
        "Anexos: PDF, Word, TXT, vídeos, fotos e links externos",
        "Vínculo opcional a número de processo",
        "ScratchPad para anotações rápidas",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~2.500" },
      { label: "Tabelas SQL", value: "2", sub: "demands, demand_attachments" },
      { label: "Storage", value: "servidor legado + RLS" },
    ],
    technical: [
      { label: "Complexidade", value: "6/10 — Média" },
      { label: "Calendário", value: "date-fns" },
    ],
    integrations: ["Armazenamento local"],
    highlights: ["Gestão documental completa integrada às demandas"],
    complexityScore: 6,
  },

  "lides-processos": {
    id: "lides-processos",
    title: "Lides & Processos PRO",
    tagline: "Acompanhamento processual via DataJud/CNJ",
    positioning: "Plataforma jurídica integrada ao CNJ comparável a Projuris + Astrea + Aurum.",
    competitors: ["Projuris", "Astrea", "Aurum", "ADVBOX"],
    comparison: {
      headers: ["Recurso", "ONC", "Projuris", "Astrea"],
      rows: [
        ["Consulta CNJ unificada", "✓", "✓", "✓"],
        ["Análise IA generativa", "✓", "—", "Parcial"],
        ["Petition builder", "✓", "✓", "—"],
        ["JEC locator (geo)", "✓", "—", "—"],
        ["Decision tree", "✓", "—", "—"],
        ["Custo mensal", "Único pagamento", "R$ 90+", "R$ 70+"],
      ],
    },
    features: [
      { group: "Funcionalidades", items: [
        "Consulta processual unificada via DataJud/CNJ",
        "Cálculo de prazos processuais",
        "Análise IA de processo",
        "Petition builder e template library",
        "JEC locator por geolocalização",
        "Decision tree para escolha de via processual",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~5.500" },
      { label: "Edge Functions", value: "5" },
      { label: "Componentes", value: "12+" },
    ],
    technical: [
      { label: "Complexidade", value: "8/10 — Alta" },
      { label: "Validação", value: "Zod (limite 50.000 chars IA)" },
    ],
    integrations: ["DataJud/CNJ", "Processamento local"],
    highlights: ["Única integração CNJ com IA jurídica generativa", "Suite completa para advogados autônomos"],
    complexityScore: 8,
  },

  "forum": {
    id: "forum",
    title: "Fórum",
    tagline: "Comunidade ONC em tempo real",
    positioning: "Fórum colaborativo com sincronização realtime via servidor legado.",
    competitors: ["Discourse", "Reddit"],
    features: [
      { group: "Recursos", items: ["Tópicos e mensagens em tempo real", "Moderação por papéis", "Pin e lock de tópicos", "Edição e exclusão"] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.000" },
      { label: "Realtime", value: "servidor legado" },
      { label: "Tabelas", value: "3" },
    ],
    technical: [
      { label: "Complexidade", value: "5/10 — Média" },
    ],
    integrations: ["Atualização local"],
    highlights: ["Sincronização realtime nativa"],
    complexityScore: 5,
  },

  "materias": {
    id: "materias",
    title: "Matérias sob Demanda",
    tagline: "Pesquisa IA sob solicitação",
    positioning: "Sistema 'news for views' com geração de artigos por IA.",
    competitors: ["Perplexity", "Bing Chat"],
    features: [
      { group: "Recursos", items: [
        "Solicitação por usuário com acesso completo",
        "Geração de artigo via IA (generate-article)",
        "Vídeos especializados",
        "Histórico de pesquisas",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~1.500" },
      { label: "Edge Functions", value: "1" },
    ],
    technical: [
      { label: "Complexidade", value: "5/10 — Média" },
    ],
    integrations: ["Processamento local"],
    highlights: ["Pesquisa sob demanda com IA generativa"],
    complexityScore: 5,
  },

  "news-flood": {
    id: "news-flood",
    title: "News Flood",
    tagline: "Feed RSS unificado de 7 redes sociais",
    positioning: "Agregador multi-fonte com estratégia RSS-first e deduplicação automática.",
    competitors: ["Feedly", "Inoreader"],
    comparison: {
      headers: ["Recurso", "ONC", "Feedly", "Inoreader"],
      rows: [
        ["RSS multi-fonte", "✓", "✓", "✓"],
        ["YouTube via RSS", "✓", "—", "Parcial"],
        ["Deduplicação automática", "✓", "Parcial", "Parcial"],
        ["Fallback HTML", "✓", "—", "—"],
        ["Custo mensal", "Único pagamento", "US$ 8+", "US$ 5+"],
      ],
    },
    features: [
      { group: "Recursos", items: [
        "7 redes sociais agregadas (incluindo YouTube via RSS)",
        "Deduplicação automática",
        "Filtros por categoria e fonte",
        "Posts salvos para leitura posterior",
        "Sources manager personalizável",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~3.500" },
      { label: "Edge Functions", value: "2" },
      { label: "Estratégia", value: "RSS-first" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Média-Alta" },
      { label: "Fallback", value: "HTML quando RSS indisponível" },
    ],
    integrations: ["RSS feeds", "YouTube RSS", "Public feed proxy"],
    highlights: ["Estratégia RSS-first única no mercado", "Contorno de bloqueios via copy-link"],
    complexityScore: 7,
  },

  "conselho-mestres": {
    id: "conselho-mestres",
    title: "Conselho de Mestres",
    tagline: "Simpósio filosófico com 5 IAs",
    positioning: "Plataforma de debate com personas filosóficas únicas no mercado.",
    competitors: ["Character.AI", "Replika"],
    features: [
      { group: "Personas", items: [
        "Aristócles (linhagem aristotélica)",
        "Tomás (escolástica)",
        "Petersonius (psicologia jungiana)",
        "Georgius (existencialismo)",
        "Olavus (tradicionalismo)",
      ] },
      { group: "Recursos", items: [
        "Chat multi-persona simultâneo",
        "Histórico de debates persistido",
        "Exportação em PDF estilo WhatsApp",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~2.000" },
      { label: "Personas", value: "5" },
      { label: "Validação", value: "Zod 50k chars" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Alta" },
      { label: "Stack IA", value: "Gemini Flash + prompts especializados" },
    ],
    integrations: ["Processamento local"],
    highlights: ["Único simpósio filosófico com 5 personas IA simultâneas", "PDF estilo rede social"],
    complexityScore: 7,
  },

  "viagens": {
    id: "viagens",
    title: "Viagens Inteligentes",
    tagline: "Voos, hotéis e agente IA",
    positioning: "Plataforma de viagem com agente IA, comparável a Hopper + Kayak + Skyscanner.",
    competitors: ["Hopper", "Kayak", "Skyscanner", "Google Travel"],
    features: [
      { group: "Recursos", items: [
        "Roteiros multi-cidades com IA",
        "Live radar de voos (rastreamento)",
        "Cache de voos com preço e atrasos médios",
        "Detalhes de destino (segurança, transporte, custo)",
        "Travel packages e busca avançada",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~4.500" },
      { label: "Tabelas", value: "3" },
      { label: "Edge Functions", value: "1" },
    ],
    technical: [
      { label: "Complexidade", value: "8/10 — Alta" },
      { label: "Cache", value: "flights_cache + flight_tracking" },
    ],
    integrations: ["APIs de voo", "Processamento local"],
    highlights: ["Live radar de voos integrado", "Agente IA personalizado por perfil"],
    complexityScore: 8,
  },

  "raio-x-auto": {
    id: "raio-x-auto",
    title: "Raio-X Automotivo",
    tagline: "FIPE, comparador e TCO de veículos",
    positioning: "Plataforma de análise veicular com TCO real, comparável a iCarros + Webmotors.",
    competitors: ["iCarros", "Webmotors", "Quatro Rodas"],
    features: [
      { group: "Recursos", items: [
        "Explorador FIPE oficial",
        "Comparador de até 4 veículos",
        "Calculadora TCO (combustível regional + IPVA + manutenção)",
        "Análise de propulsão (gasolina, etanol, híbrido, elétrico)",
        "Reviews em vídeo curados por ano do modelo",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~4.000" },
      { label: "Tabelas", value: "3" },
      { label: "Edge Functions", value: "1" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Alta" },
      { label: "Fontes", value: "FIPE oficial + ANP" },
    ],
    integrations: ["FIPE API", "ANP (combustíveis)", "YouTube"],
    highlights: ["Cálculo TCO transparente com fontes oficiais", "Análise técnica de propulsão automática"],
    complexityScore: 7,
  },

  "raio-x-moto": {
    id: "raio-x-moto",
    title: "Raio-X Motociclismo",
    tagline: "FIPE motos e reviews especializados",
    positioning: "Versão motociclismo do Raio-X com particularidades do segmento.",
    competitors: ["MotoNews", "Motonline"],
    features: [
      { group: "Recursos", items: [
        "Explorador FIPE motos",
        "Comparador de modelos",
        "Calculadora TCO específica para motos",
        "Reviews em vídeo curados",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~3.500" },
      { label: "Edge Functions", value: "1" },
    ],
    technical: [
      { label: "Complexidade", value: "7/10 — Média-Alta" },
    ],
    integrations: ["FIPE API motos", "DPVAT", "YouTube"],
    highlights: ["Lógica TCO adaptada para motos (consumo, IPVA, DPVAT)"],
    complexityScore: 7,
  },

  "saude": {
    id: "saude",
    title: "Saúde & Qualidade de Vida",
    tagline: "Pilar integral: corpo, mente e família",
    positioning: "Plataforma holística com nutrição, exercícios, tratamentos, psicológico, espiritualidade e família — comparável a MyFitnessPal + Headspace + Calm + Strava.",
    competitors: ["MyFitnessPal", "Headspace", "Calm", "Strava", "Apple Health"],
    comparison: {
      headers: ["Recurso", "ONC", "MyFitnessPal", "Headspace", "Strava"],
      rows: [
        ["Nutrição (calorias IA)", "✓", "✓", "—", "—"],
        ["Exercícios diários", "✓", "Parcial", "—", "✓"],
        ["MBTI 93 perguntas", "✓", "—", "—", "—"],
        ["Big Five", "✓", "—", "—", "—"],
        ["Tratamentos médicos", "✓", "—", "—", "—"],
        ["Família + interações", "✓", "—", "—", "—"],
        ["Espiritualidade", "✓", "Parcial", "✓", "—"],
        ["Custo mensal", "Único", "US$ 10+", "US$ 13+", "US$ 12+"],
      ],
    },
    features: [
      { group: "Pilares", items: [
        "Nutrição com calorias por IA e jejum",
        "Exercícios diários (steps, duração, intensidade)",
        "Tratamentos médicos (doses, preços, frequência)",
        "Psicológico: Big Five + MBTI completo (93 perguntas)",
        "Espiritualidade",
        "Família: contatos + interações",
        "Metas de vida com horizonte e justificativa",
      ] },
      { group: "IA Saúde", items: [
        "Health Assistant chat",
        "Estimativa de calorias (estimate-calories)",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~9.000" },
      { label: "Tabelas SQL", value: "10+" },
      { label: "Edge Functions", value: "2" },
      { label: "Frameworks psico", value: "Big Five + MBTI" },
    ],
    technical: [
      { label: "Complexidade", value: "9/10 — Empresarial" },
      { label: "MBTI", value: "93 perguntas dicotômicas" },
    ],
    integrations: ["Processamento local"],
    highlights: ["Único app que integra MBTI completo + Big Five + Saúde física + Família", "Gestão de tratamentos com custo"],
    complexityScore: 9,
  },

  "eletronicos": {
    id: "eletronicos",
    title: "Eletrônicos & Informática PRO",
    tagline: "Hub de recomendações com IA",
    positioning: "Comparador de preços e reviews com agente IA, comparável a Buscapé + Zoom.",
    competitors: ["Buscapé", "Zoom", "Tudo Sobre Tecnologia", "Kabum"],
    features: [
      { group: "Recursos", items: [
        "Categorias: eletrônicos, eletrodomésticos, informática",
        "Comparador de preços multi-loja",
        "Reviews YouTube curados por IA",
        "Agente IA para recomendações",
        "Profile analysis com necessidades",
        "Onboarding personalizado",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~5.000" },
      { label: "Tabelas", value: "5" },
      { label: "Edge Functions", value: "2" },
    ],
    technical: [
      { label: "Complexidade", value: "8/10 — Alta" },
    ],
    integrations: ["YouTube API", "Processamento local", "Mercado Livre (links)"],
    highlights: ["Único hub com agente IA conversacional para eletrônicos", "Reviews YouTube sumarizados por IA"],
    complexityScore: 8,
  },

  "consumidor-consciente": {
    id: "consumidor-consciente",
    title: "Consumidor Consciente",
    tagline: "OCR e qualidade nutricional via IA",
    positioning: "Análise de produtos com IA multimodal, único no mercado brasileiro.",
    competitors: ["Yuka (parcialmente)", "Open Food Facts"],
    comparison: {
      headers: ["Recurso", "ONC", "Yuka", "OFF"],
      rows: [
        ["OCR de rótulos via IA", "✓", "Parcial", "—"],
        ["Health Score Badge", "✓", "✓", "—"],
        ["Comparador favoritos", "✓", "—", "—"],
        ["Histórico de preços", "✓", "—", "—"],
        ["Foco mercado BR", "✓", "Parcial", "Parcial"],
        ["Lista de compras", "✓", "—", "—"],
      ],
    },
    features: [
      { group: "Recursos", items: [
        "OCR de rótulos com IA multimodal (Gemini Flash)",
        "Health Score Badge",
        "Comparador favoritos vs. lista de compras",
        "Identificação de 'Vencedor (Mais Saudável)'",
        "Histórico de preços e tendências",
        "Análise de origem (foco BR)",
      ] },
    ],
    metrics: [
      { label: "Linhas de código", value: "~6.500" },
      { label: "Tabelas", value: "5" },
      { label: "Edge Functions", value: "1" },
    ],
    technical: [
      { label: "Complexidade", value: "9/10 — Empresarial" },
      { label: "Stack IA", value: "Gemini Flash multimodal (visão + texto)" },
    ],
    integrations: ["Processamento local", "Armazenamento local"],
    highlights: ["Único concorrente brasileiro do Yuka com OCR + IA generativa", "Foco em produtos do mercado nacional"],
    complexityScore: 9,
  },
};

export function getModuleSummary(moduleId: string): ModuleSummary | null {
  return MODULE_SUMMARIES[moduleId] ?? null;
}
