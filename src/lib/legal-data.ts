// Legal data for Lides & Processos module
import { fmtBRL, SM_40 } from '@/lib/salario-minimo';

export type LegalBranch = 'civel' | 'criminal' | 'consumerista';
export type CaseStatus = 'rascunho' | 'protocolado' | 'conciliacao' | 'julgamento' | 'recurso' | 'encerrado';

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  rascunho: 'Rascunho',
  protocolado: 'Protocolado',
  conciliacao: 'Conciliação',
  julgamento: 'Julgamento',
  recurso: 'Recurso',
  encerrado: 'Encerrado',
};

export const CASE_STATUS_COLORS: Record<CaseStatus, string> = {
  rascunho: 'bg-muted text-muted-foreground',
  protocolado: 'bg-primary/10 text-primary',
  conciliacao: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  julgamento: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  recurso: 'bg-destructive/10 text-destructive',
  encerrado: 'bg-muted text-muted-foreground',
};

export interface DecisionNode {
  id: string;
  question: string;
  options: { label: string; nextId: string | null; templateKey?: string; tooltip?: string }[];
}

export const DECISION_TREE: Record<string, DecisionNode> = {
  root: {
    id: 'root',
    question: 'Qual o tipo da sua lide?',
    options: [
      { label: '⚖️ Cível (JEC)', nextId: 'civel_1', tooltip: `Ações até ${fmtBRL(SM_40)}: cobranças indevidas, contratos, danos, divórcios, despejos. Gratuito e rápido.` },
      { label: '🚨 Criminal (JECRIM)', nextId: 'criminal_1', tooltip: 'Crimes menores com pena até 2 anos: injúria, difamação, ameaça, furto leve, lesão corporal leve.' },
      { label: '🛒 Consumerista (CDC)', nextId: 'consumidor_1', tooltip: 'Proteção contra defeitos, cobranças abusivas, publicidade enganosa. Inclui aéreas, telecom, bancos.' },
    ],
  },
  // CÍVEL
  civel_1: {
    id: 'civel_1',
    question: 'Qual a natureza do problema cível?',
    options: [
      { label: 'Cobrança indevida', nextId: 'civel_cobranca' },
      { label: 'Contrato não cumprido', nextId: 'civel_contrato' },
      { label: 'Danos materiais', nextId: 'civel_danos' },
      { label: 'Despejo / Locação', nextId: null, templateKey: 'civel_despejo' },
    ],
  },
  civel_cobranca: {
    id: 'civel_cobranca',
    question: 'Qual tipo de cobrança indevida?',
    options: [
      { label: 'Energia elétrica', nextId: null, templateKey: 'civel_energia' },
      { label: 'Água / Saneamento', nextId: null, templateKey: 'civel_agua' },
      { label: 'Telecom / Internet', nextId: null, templateKey: 'civel_telecom' },
      { label: 'IPVA / Tributo', nextId: null, templateKey: 'civel_ipva' },
    ],
  },
  civel_contrato: {
    id: 'civel_contrato',
    question: 'Que tipo de contrato?',
    options: [
      { label: 'Consórcio', nextId: null, templateKey: 'civel_consorcio' },
      { label: 'Plano de Saúde', nextId: null, templateKey: 'civel_plano_saude' },
      { label: 'Financiamento', nextId: null, templateKey: 'civel_financiamento' },
    ],
  },
  civel_danos: {
    id: 'civel_danos',
    question: 'Que tipo de dano?',
    options: [
      { label: 'Dano a veículo', nextId: null, templateKey: 'civel_dano_veiculo' },
      { label: 'Dano a propriedade', nextId: null, templateKey: 'civel_dano_propriedade' },
    ],
  },
  // CRIMINAL
  criminal_1: {
    id: 'criminal_1',
    question: 'Qual o tipo de crime sofrido?',
    options: [
      { label: 'Ameaça (art. 147 CP)', nextId: null, templateKey: 'criminal_ameaca' },
      { label: 'Lesão corporal leve (art. 129)', nextId: null, templateKey: 'criminal_lesao' },
      { label: 'Crimes contra a honra', nextId: 'criminal_honra' },
      { label: 'Furto / Crimes digitais / Stalking', nextId: 'criminal_outros' },
    ],
  },
  criminal_honra: {
    id: 'criminal_honra',
    question: 'Qual crime contra a honra?',
    options: [
      { label: 'Calúnia (art. 138)', nextId: null, templateKey: 'criminal_calunia' },
      { label: 'Difamação (art. 139)', nextId: null, templateKey: 'criminal_difamacao' },
      { label: 'Injúria (art. 140)', nextId: null, templateKey: 'criminal_injuria' },
    ],
  },
  criminal_outros: {
    id: 'criminal_outros',
    question: 'Qual a situação?',
    options: [
      { label: 'Furto simples (art. 155)', nextId: null, templateKey: 'criminal_furto' },
      { label: 'Estelionato digital / Golpe PIX', nextId: null, templateKey: 'criminal_estelionato_digital' },
      { label: 'Perseguição / Stalking (art. 147-A)', nextId: null, templateKey: 'criminal_stalking' },
      { label: 'Invasão de dispositivo (art. 154-A)', nextId: null, templateKey: 'criminal_invasao_dispositivo' },
    ],
  },
  // CONSUMERISTA
  consumidor_1: {
    id: 'consumidor_1',
    question: 'Qual o problema de consumo?',
    options: [
      { label: '✈️ Viagem / Passagem Aérea', nextId: 'consumidor_aereo' },
      { label: '💳 Cartão de Crédito / Banco', nextId: 'consumidor_cartao' },
      { label: '📱 Telefonia / Internet', nextId: 'consumidor_telecom' },
      { label: '🛒 Produto / Serviço / Outros', nextId: 'consumidor_geral' },
    ],
  },
  consumidor_aereo: {
    id: 'consumidor_aereo',
    question: '✈️ Qual o problema com a viagem aérea?',
    options: [
      { label: 'Voo atrasado (>4h)', nextId: null, templateKey: 'cdc_voo_atraso' },
      { label: 'Voo cancelado (<14 dias)', nextId: null, templateKey: 'cdc_voo_cancelado' },
      { label: 'Bagagem extraviada', nextId: null, templateKey: 'cdc_bagagem_extraviada' },
      { label: 'Bagagem danificada', nextId: null, templateKey: 'cdc_bagagem_danificada' },
    ],
  },
  consumidor_cartao: {
    id: 'consumidor_cartao',
    question: '💳 Qual o problema com cartão/banco?',
    options: [
      { label: 'Fraude / Clonagem', nextId: null, templateKey: 'cdc_cartao_fraude' },
      { label: 'Cobrança não autorizada', nextId: null, templateKey: 'cdc_cartao_nao_autorizado' },
      { label: 'Empréstimo consignado não contratado', nextId: null, templateKey: 'cdc_emprestimo_consignado' },
      { label: 'Tarifas bancárias abusivas', nextId: null, templateKey: 'cdc_tarifas_bancarias' },
    ],
  },
  consumidor_telecom: {
    id: 'consumidor_telecom',
    question: '📱 Qual o problema com telefonia/internet?',
    options: [
      { label: 'Plano abusivo / Fidelização ilegal', nextId: null, templateKey: 'cdc_telefonia_plano' },
      { label: 'Cobrança de pacote não contratado', nextId: null, templateKey: 'cdc_telefonia_pacote' },
      { label: 'Portabilidade negada', nextId: null, templateKey: 'cdc_telefonia_portabilidade' },
    ],
  },
  consumidor_geral: {
    id: 'consumidor_geral',
    question: '🛒 Qual o tipo de problema?',
    options: [
      { label: 'Produto defeituoso / garantia', nextId: 'consumidor_produto' },
      { label: 'Serviço não prestado / publicidade enganosa', nextId: 'consumidor_servico' },
      { label: 'Negativação indevida (SPC/Serasa)', nextId: null, templateKey: 'cdc_negativacao_indevida' },
      { label: '🏛️ Serviço público (Água/Energia/IPTU)', nextId: 'consumidor_servpub' },
    ],
  },
  consumidor_produto: {
    id: 'consumidor_produto',
    question: 'Qual o problema com o produto?',
    options: [
      { label: 'Produto defeituoso (garantia)', nextId: null, templateKey: 'cdc_produto_defeito' },
      { label: 'Produto não entregue (e-commerce)', nextId: null, templateKey: 'cdc_ecommerce_entrega' },
      { label: 'Publicidade enganosa', nextId: null, templateKey: 'cdc_publicidade' },
      { label: 'Cobrança abusiva', nextId: null, templateKey: 'cdc_cobranca' },
    ],
  },
  consumidor_servico: {
    id: 'consumidor_servico',
    question: 'Qual o problema com o serviço?',
    options: [
      { label: 'Serviço não prestado / mal prestado', nextId: null, templateKey: 'cdc_servico' },
      { label: 'Publicidade enganosa', nextId: null, templateKey: 'cdc_publicidade' },
      { label: 'Cobrança abusiva', nextId: null, templateKey: 'cdc_cobranca' },
    ],
  },
  consumidor_servpub: {
    id: 'consumidor_servpub',
    question: '🏛️ Qual o serviço público?',
    options: [
      { label: 'Água/Energia cortada indevidamente', nextId: null, templateKey: 'cdc_corte_indevido' },
      { label: 'IPTU/ISS cobrança ilegal', nextId: null, templateKey: 'cdc_iptu_ilegal' },
      { label: 'Transporte público (acidente/superlotação)', nextId: null, templateKey: 'cdc_transporte_publico' },
      { label: 'Creche/Escola municipal (vaga negada)', nextId: null, templateKey: 'cdc_escola_vaga' },
    ],
  },
};

export interface PetitionTemplate {
  key: string;
  title: string;
  branch: LegalBranch;
  articles: string[];
  successRate: number;
  avgDays: number;
  description: string;
  template: string;
}

export const PETITION_TEMPLATES: Record<string, PetitionTemplate> = {
  civel_energia: {
    key: 'civel_energia',
    title: 'Cobrança Indevida — Energia Elétrica',
    branch: 'civel',
    articles: ['Art. 42 CDC', 'Art. 940 CC'],
    successRate: 82,
    avgDays: 45,
    description: 'Petição para cobrança indevida de energia elétrica com pedido de devolução em dobro.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL DA COMARCA DE [COMARCA] — [UF]

[NOME COMPLETO], brasileiro(a), [ESTADO CIVIL], portador(a) do CPF nº [CPF], residente e domiciliado(a) em [ENDEREÇO COMPLETO], vem, respeitosamente, à presença de Vossa Excelência propor

AÇÃO DE REPETIÇÃO DE INDÉBITO c/c DANOS MORAIS

em face de [CONCESSIONÁRIA DE ENERGIA], pessoa jurídica de direito privado, CNPJ [CNPJ], com sede em [ENDEREÇO DA RÉ], pelos fatos e fundamentos a seguir expostos:

I — DOS FATOS
[Descreva os fatos: data da cobrança, valor cobrado indevidamente, tentativas de resolução administrativa]

II — DO DIREITO
A cobrança indevida configura violação ao art. 42, parágrafo único, do CDC, que assegura ao consumidor o direito à repetição do indébito em dobro. Ademais, o art. 940 do Código Civil reforça tal entendimento.

III — DOS PEDIDOS
a) A citação da ré para comparecer à audiência de conciliação;
b) A condenação da ré à devolução em dobro do valor cobrado indevidamente (R$ [VALOR]);
c) A condenação em danos morais no valor de R$ [VALOR_MORAL];
d) A concessão dos benefícios da justiça gratuita.

Dá-se à causa o valor de R$ [VALOR_CAUSA].

Nestes termos, pede deferimento.

[CIDADE], [DATA]

[ASSINATURA]`,
  },
  criminal_ameaca: {
    key: 'criminal_ameaca',
    title: 'Queixa-Crime — Ameaça (Art. 147 CP)',
    branch: 'criminal',
    articles: ['Art. 147 CP', 'Art. 30 CPP', 'Lei 9.099/95'],
    successRate: 67,
    avgDays: 60,
    description: 'Queixa-crime para casos de ameaça com provas de áudio, vídeo ou testemunhas.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CRIMINAL DA COMARCA DE [COMARCA] — [UF]

[NOME COMPLETO], brasileiro(a), CPF nº [CPF], residente em [ENDEREÇO], vem, por meio desta QUEIXA-CRIME, nos termos do art. 30 do CPP c/c art. 147 do Código Penal, em face de

[NOME DO QUERELADO], [QUALIFICAÇÃO SE CONHECIDA], residente em [ENDEREÇO DO QUERELADO],

pelos fatos e fundamentos a seguir:

I — DOS FATOS
Em [DATA], por volta das [HORÁRIO], o(a) querelado(a) ameaçou o(a) querelante com as seguintes palavras: "[TRANSCRIÇÃO DA AMEAÇA]".
[Descreva o contexto: local, presença de testemunhas, meio utilizado (pessoalmente, WhatsApp, telefone)]

II — DA TIPICIDADE
A conduta do(a) querelado(a) amolda-se perfeitamente ao tipo penal descrito no art. 147 do CP: "Ameaçar alguém, por palavra, escrito ou gesto, ou qualquer outro meio simbólico, de causar-lhe mal injusto e grave". Pena: detenção de 1 a 6 meses ou multa.

III — DAS PROVAS
[  ] Boletim de Ocorrência nº [NÚMERO]
[  ] Gravação de áudio/vídeo (mídia anexa)
[  ] Prints de mensagens (anexo)
[  ] Testemunhas: [NOME 1] — Tel. [TEL1]; [NOME 2] — Tel. [TEL2]

IV — DOS PEDIDOS
a) O recebimento da presente queixa-crime;
b) A citação do(a) querelado(a) para audiência;
c) A condenação nos termos do art. 147 do CP;
d) Subsidiariamente, a transação penal nos termos do art. 76 da Lei 9.099/95.

⚠️ PRAZO DECADENCIAL: 6 meses a partir do conhecimento da autoria (art. 38 CPP).

Dá-se à causa o valor de R$ [VALOR_CAUSA].

[CIDADE], [DATA]

[ASSINATURA]`,
  },
  criminal_lesao: {
    key: 'criminal_lesao',
    title: 'Queixa-Crime — Lesão Corporal Leve (Art. 129 CP)',
    branch: 'criminal',
    articles: ['Art. 129 CP', 'Art. 88 Lei 9.099/95'],
    successRate: 70,
    avgDays: 75,
    description: 'Representação para lesão corporal leve com laudo médico.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CRIMINAL — [COMARCA/UF]

REPRESENTAÇÃO CRIMINAL — LESÃO CORPORAL LEVE (Art. 129, §9º, CP)

VÍTIMA: [NOME], CPF [CPF]
AGRESSOR(A): [NOME DO AGRESSOR]

I — DOS FATOS
Em [DATA], o(a) agressor(a) causou lesões corporais de natureza leve no(a) representante, consistentes em [DESCREVER LESÕES].

II — DO LAUDO MÉDICO
Conforme atestado/laudo em anexo, as lesões resultaram em [DIAS] dias de incapacidade.

III — PROVAS ANEXAS
[  ] Boletim de Ocorrência
[  ] Laudo/Atestado médico com CID
[  ] Fotos das lesões
[  ] Testemunhas

IV — PEDIDO
Representação criminal nos termos do art. 88 da Lei 9.099/95.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_calunia: {
    key: 'criminal_calunia',
    title: 'Queixa-Crime — Calúnia (Art. 138 CP)',
    branch: 'criminal',
    articles: ['Art. 138 CP'],
    successRate: 55,
    avgDays: 90,
    description: 'Queixa-crime por imputação falsa de fato definido como crime.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CRIMINAL — [COMARCA/UF]

QUEIXA-CRIME — CALÚNIA (Art. 138 CP)

QUERELANTE: [NOME], CPF [CPF]
QUERELADO(A): [NOME]

I — DOS FATOS
O(a) querelado(a) imputou falsamente ao querelante fato definido como crime, afirmando que [DESCREVER A IMPUTAÇÃO FALSA].

II — DA FALSIDADE
A imputação é comprovadamente falsa, conforme [PROVAS].

III — PROVAS
[  ] Prints de publicações/mensagens
[  ] Testemunhas
[  ] Documentos que comprovam a falsidade

IV — PEDIDOS
Condenação nos termos do art. 138 CP. Pena: detenção de 6 meses a 2 anos e multa.

⚠️ PRAZO DECADENCIAL: 6 meses (art. 38 CPP)

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_difamacao: {
    key: 'criminal_difamacao',
    title: 'Queixa-Crime — Difamação (Art. 139 CP)',
    branch: 'criminal',
    articles: ['Art. 139 CP'],
    successRate: 52,
    avgDays: 90,
    description: 'Queixa-crime por imputação de fato ofensivo à reputação.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CRIMINAL — [COMARCA/UF]

QUEIXA-CRIME — DIFAMAÇÃO (Art. 139 CP)

QUERELANTE: [NOME COMPLETO], brasileiro(a), CPF nº [CPF], residente em [ENDEREÇO]
QUERELADO(A): [NOME DO QUERELADO], [QUALIFICAÇÃO SE CONHECIDA], residente em [ENDEREÇO DO QUERELADO]

I — DOS FATOS
Em [DATA], o(a) querelado(a) imputou ao(à) querelante fato ofensivo à sua reputação, afirmando perante terceiros que [DESCREVA O FATO OFENSIVO IMPUTADO].

A difamação ocorreu [pessoalmente / por meio de redes sociais / em grupo de WhatsApp / em reunião de condomínio / em ambiente de trabalho], na presença de [TESTEMUNHAS OU PÚBLICO].

II — DA TIPICIDADE
Art. 139 do Código Penal: "Difamar alguém, imputando-lhe fato ofensivo à sua reputação." Pena: detenção de 3 meses a 1 ano e multa.

Diferente da calúnia, na difamação o fato imputado NÃO precisa ser definido como crime — basta ser ofensivo à reputação. E diferente da injúria, há imputação de fato concreto (e não mera opinião ofensiva).

III — DAS PROVAS
[  ] Boletim de Ocorrência nº [NÚMERO]
[  ] Prints de mensagens / publicações em redes sociais
[  ] Gravações de áudio/vídeo
[  ] Testemunhas: [NOME 1] — Tel. [TEL1]; [NOME 2] — Tel. [TEL2]

IV — DOS PEDIDOS
a) O recebimento da presente queixa-crime;
b) A citação do(a) querelado(a) para responder;
c) A condenação nas penas do art. 139 do CP;
d) A fixação de valor mínimo para reparação dos danos morais (art. 387, IV, CPP).

⚠️ PRAZO DECADENCIAL: 6 meses a partir do conhecimento da autoria (art. 38 CPP).

Dá-se à causa o valor de R$ [VALOR_CAUSA].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_injuria: {
    key: 'criminal_injuria',
    title: 'Queixa-Crime — Injúria (Art. 140 CP)',
    branch: 'criminal',
    articles: ['Art. 140 CP'],
    successRate: 50,
    avgDays: 60,
    description: 'Queixa-crime por ofensa à dignidade ou decoro.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CRIMINAL — [COMARCA/UF]

QUEIXA-CRIME — INJÚRIA (Art. 140 CP)

QUERELANTE: [NOME COMPLETO], brasileiro(a), CPF nº [CPF], residente em [ENDEREÇO]
QUERELADO(A): [NOME DO QUERELADO], [QUALIFICAÇÃO SE CONHECIDA], residente em [ENDEREÇO DO QUERELADO]

I — DOS FATOS
Em [DATA], por volta das [HORÁRIO], o(a) querelado(a) ofendeu a dignidade e o decoro do(a) querelante, proferindo as seguintes palavras: "[TRANSCRIÇÃO DA OFENSA]".

O fato ocorreu [pessoalmente / por telefone / por WhatsApp / em rede social], no contexto de [DESCREVA O CONTEXTO DA OFENSA].

II — DA TIPICIDADE
Art. 140 do Código Penal: "Injuriar alguém, ofendendo-lhe a dignidade ou o decoro." Pena: detenção de 1 a 6 meses ou multa.

§3º — Se a injúria consiste na utilização de elementos referentes a raça, cor, etnia, religião, origem ou condição de pessoa idosa ou portadora de deficiência (INJÚRIA RACIAL): reclusão de 1 a 3 anos e multa.

III — DAS PROVAS
[  ] Boletim de Ocorrência nº [NÚMERO]
[  ] Prints de mensagens / publicações
[  ] Gravação de áudio/vídeo (mídia anexa)
[  ] Testemunhas: [NOME 1] — Tel. [TEL1]; [NOME 2] — Tel. [TEL2]

IV — DOS PEDIDOS
a) O recebimento da presente queixa-crime;
b) A citação do(a) querelado(a);
c) A condenação nas penas do art. 140 do CP;
d) A fixação de valor mínimo para reparação dos danos morais.

⚠️ PRAZO DECADENCIAL: 6 meses (art. 38 CPP).

Dá-se à causa o valor de R$ [VALOR_CAUSA].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_furto: {
    key: 'criminal_furto',
    title: 'Representação — Furto Simples (Art. 155 CP)',
    branch: 'criminal',
    articles: ['Art. 155 CP'],
    successRate: 45,
    avgDays: 120,
    description: 'Representação para furto simples com valor inferior a 3 salários mínimos.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) DELEGADO(A) DE POLÍCIA

REPRESENTAÇÃO CRIMINAL — FURTO SIMPLES (Art. 155 CP)

VÍTIMA: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
SUSPEITO(A): [NOME DO QUERELADO] (se conhecido)

I — DOS FATOS
Em [DATA], por volta das [HORÁRIO], na [LOCAL DO FATO], foi subtraído o seguinte bem pertencente à vítima: [OBJETO], avaliado em R$ [VALOR].

As circunstâncias do furto foram: [DESCREVA COMO OCORREU O FURTO].

II — DA TIPICIDADE
Art. 155 do Código Penal: "Subtrair, para si ou para outrem, coisa alheia móvel." Pena: reclusão de 1 a 4 anos e multa.

§2º: Se o criminoso é primário e o valor da coisa furtada não excede 1 salário mínimo, aplica-se furto privilegiado (substituição por multa).

III — PROVAS ANEXAS
[  ] Boletim de Ocorrência
[  ] Nota fiscal / Comprovante de propriedade e valor do bem
[  ] Imagens de câmera de segurança (se disponíveis)
[  ] Dados de testemunhas

IV — PEDIDOS
a) Instauração de inquérito policial;
b) Diligências para identificação do(a) autor(a);
c) Recuperação do bem subtraído.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_estelionato_digital: {
    key: 'criminal_estelionato_digital',
    title: 'Representação — Estelionato Digital / Golpe PIX (Art. 171 CP)',
    branch: 'criminal',
    articles: ['Art. 171, §2º-A CP', 'Lei 14.155/2021'],
    successRate: 55,
    avgDays: 90,
    description: 'Representação para golpe PIX, phishing, ou fraude digital.',
    template: `REPRESENTAÇÃO CRIMINAL — ESTELIONATO DIGITAL (Art. 171, §2º-A CP)

VÍTIMA: [NOME], CPF [CPF]
SUSPEITO: [DADOS CONHECIDOS: nome, perfil, chave PIX, telefone]

I — DOS FATOS
Em [DATA], o(a) representante foi vítima de [golpe PIX / phishing / falso leilão / falso empréstimo], transferindo R$ [VALOR] via PIX para a chave [CHAVE PIX].

O golpe ocorreu da seguinte forma: [DESCREVER MODUS OPERANDI: link falso, WhatsApp clonado, falso funcionário de banco, etc.]

II — DA TIPICIDADE
Art. 171, §2º-A CP (incluído pela Lei 14.155/2021): fraude eletrônica. Pena MAJORADA: reclusão de 4 a 8 anos + multa (quando por meio de rede social, contato telefônico ou envio de e-mail fraudulento).

III — PROVAS
[  ] Boletim de Ocorrência (delegacia eletrônica)
[  ] Comprovante da transferência PIX
[  ] Prints de conversas (WhatsApp, SMS, e-mail)
[  ] Dados do destinatário da transferência
[  ] Protocolo de contestação no banco

IV — PEDIDOS
Instauração de inquérito policial e medidas de rastreamento dos valores.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_stalking: {
    key: 'criminal_stalking',
    title: 'Representação — Perseguição / Stalking (Art. 147-A CP)',
    branch: 'criminal',
    articles: ['Art. 147-A CP', 'Lei 14.132/2021'],
    successRate: 62,
    avgDays: 60,
    description: 'Representação para perseguição reiterada (stalking), incluindo cyberstalking.',
    template: `REPRESENTAÇÃO CRIMINAL — PERSEGUIÇÃO / STALKING (Art. 147-A CP)

VÍTIMA: [NOME], CPF [CPF]
PERSEGUIDOR(A): [NOME / DADOS CONHECIDOS]

I — DOS FATOS
O(a) representado(a) vem, de forma reiterada, perseguindo a vítima por meio de [atos de perseguição: seguir na rua, aparecer no trabalho, mensagens constantes, criar perfis falsos, monitorar redes sociais], causando [medo, restrição de liberdade, perturbação da privacidade].

Cronologia dos fatos:
- [DATA]: [FATO]
- [DATA]: [FATO]
- [DATA]: [FATO]

II — DA TIPICIDADE
Art. 147-A CP (Lei 14.132/2021): "Perseguir alguém, reiteradamente e por qualquer meio, ameaçando-lhe a integridade física ou psicológica, restringindo-lhe a capacidade de locomoção ou, de qualquer forma, invadindo ou perturbando sua esfera de liberdade ou privacidade." Pena: reclusão de 6 meses a 2 anos + multa.

III — PROVAS
[  ] Boletim de Ocorrência
[  ] Prints de mensagens / redes sociais
[  ] Vídeos de câmera de segurança
[  ] Testemunhas
[  ] Registros de ligações

IV — PEDIDOS
a) Medida protetiva de urgência (afastamento);
b) Instauração de inquérito policial.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  criminal_invasao_dispositivo: {
    key: 'criminal_invasao_dispositivo',
    title: 'Representação — Invasão de Dispositivo (Art. 154-A CP)',
    branch: 'criminal',
    articles: ['Art. 154-A CP', 'Lei 12.737/2012', 'Lei 14.155/2021'],
    successRate: 50,
    avgDays: 90,
    description: 'Representação para invasão de celular, computador, contas de redes sociais ou e-mail.',
    template: `REPRESENTAÇÃO CRIMINAL — INVASÃO DE DISPOSITIVO INFORMÁTICO (Art. 154-A CP)

VÍTIMA: [NOME], CPF [CPF]

I — DOS FATOS
Em [DATA], o dispositivo [celular/computador/conta de e-mail/rede social] da vítima foi invadido sem autorização, resultando em [acesso a dados pessoais / alteração de senhas / publicações indevidas / roubo de informações / extorsão].

II — DA TIPICIDADE
Art. 154-A CP (Lei 12.737/2012, alterado pela Lei 14.155/2021): "Invadir dispositivo informático de uso alheio, conectado ou não à rede de computadores, com o fim de obter, adulterar ou destruir dados ou informações." Pena: reclusão de 1 a 4 anos + multa.

§3º: Pena aumentada de 1/3 a 2/3 se houver obtenção de conteúdo de comunicações privadas, dados financeiros ou segredos comerciais.

III — PROVAS
[  ] Boletim de Ocorrência
[  ] Prints de atividade não autorizada
[  ] Logs de acesso (IP, horários)
[  ] E-mails de notificação de acesso suspeito

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_produto_defeito: {
    key: 'cdc_produto_defeito',
    title: 'Ação — Produto Defeituoso (CDC)',
    branch: 'consumerista',
    articles: ['Art. 18 CDC', 'Art. 26 CDC'],
    successRate: 78,
    avgDays: 45,
    description: 'Ação para troca ou reembolso de produto com defeito dentro da garantia.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE OBRIGAÇÃO DE FAZER c/c DANOS MORAIS — PRODUTO DEFEITUOSO

AUTOR: [NOME], CPF [CPF]
RÉU: [LOJA/FABRICANTE], CNPJ [CNPJ]

I — DOS FATOS
Em [DATA DA COMPRA], adquiri o produto [PRODUTO] pelo valor de R$ [VALOR]. Após [DIAS] dias de uso, o produto apresentou o seguinte defeito: [DESCREVER DEFEITO].

II — DO DIREITO
O art. 18 do CDC estabelece prazo de 30 dias para reparo. Ultrapassado, cabe ao consumidor escolher: substituição, restituição ou abatimento proporcional. O art. 26 garante prazo de reclamação de 30 dias (não duráveis) ou 90 dias (duráveis).

III — PEDIDOS
a) Substituição do produto ou restituição integral (R$ [VALOR]);
b) Danos morais de R$ [VALOR_MORAL];
c) Inversão do ônus da prova (art. 6º, VIII, CDC).

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_servico: {
    key: 'cdc_servico',
    title: 'Ação — Serviço Não Prestado (CDC)',
    branch: 'consumerista',
    articles: ['Art. 20 CDC', 'Art. 35 CDC'],
    successRate: 75,
    avgDays: 40,
    description: 'Ação para reembolso de serviço não prestado ou mal prestado.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO — SERVIÇO NÃO PRESTADO / MAL PRESTADO

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [NOME DA EMPRESA], CNPJ [CNPJ]

I — DOS FATOS
Em [DATA], o(a) autor(a) contratou o serviço de [DESCREVA O SERVIÇO CONTRATADO] junto à ré, pelo valor de R$ [VALOR].

Entretanto, a ré [não prestou o serviço / prestou de forma inadequada / não cumpriu o prazo combinado], conforme detalhado: [DESCREVA O QUE ACONTECEU].

O(a) autor(a) tentou resolver administrativamente em [DATA], protocolo nº [NÚMERO], sem sucesso.

II — DO DIREITO
Art. 20 do CDC: o fornecedor de serviços responde pelos vícios de qualidade que os tornem impróprios ao consumo ou lhes diminuam o valor. Art. 35 do CDC: diante do descumprimento da oferta, o consumidor pode exigir: (I) cumprimento forçado; (II) aceitar outro serviço equivalente; (III) rescindir o contrato com restituição + perdas e danos.

III — DOS PEDIDOS
a) Restituição integral do valor pago: R$ [VALOR];
b) Danos morais: R$ [VALOR_MORAL];
c) Inversão do ônus da prova (art. 6º, VIII, CDC);
d) Benefícios da justiça gratuita.

PROVAS ANEXAS:
[  ] Contrato / Comprovante de pagamento
[  ] Prints de conversas / e-mails com a empresa
[  ] Fotos do serviço mal executado (se aplicável)
[  ] Protocolo de reclamação administrativa

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_publicidade: {
    key: 'cdc_publicidade',
    title: 'Ação — Publicidade Enganosa (CDC)',
    branch: 'consumerista',
    articles: ['Art. 37 CDC', 'Art. 67 CDC'],
    successRate: 72,
    avgDays: 50,
    description: 'Ação contra publicidade enganosa ou abusiva.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO — PUBLICIDADE ENGANOSA

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [NOME DA EMPRESA], CNPJ [CNPJ]

I — DOS FATOS
Em [DATA], o(a) autor(a) adquiriu [PRODUTO OU SERVIÇO] pelo valor de R$ [VALOR], motivado(a) pela propaganda veiculada pela ré que anunciava [DESCREVA O QUE FOI ANUNCIADO NA PROPAGANDA].

Contudo, ao receber o produto/utilizar o serviço, constatou que [DESCREVA A DIFERENÇA ENTRE O ANUNCIADO E O RECEBIDO].

II — DO DIREITO
Art. 37 do CDC: "É proibida toda publicidade enganosa ou abusiva." §1º: "É enganosa qualquer modalidade de informação ou comunicação capaz de induzir em erro o consumidor."
Art. 30 do CDC: toda informação veiculada pelo fornecedor obriga-o e integra o contrato.
Art. 35 do CDC: descumprimento da oferta autoriza cumprimento forçado, produto equivalente ou rescisão com restituição.
Art. 67 do CDC (tipificação criminal): promover publicidade enganosa é contravenção penal.

III — DAS PROVAS
[  ] Print/foto do anúncio/propaganda (site, rede social, folheto)
[  ] Foto do produto recebido / comprovante do serviço prestado
[  ] Nota fiscal / Comprovante de pagamento
[  ] Prints de tentativa de resolução com a empresa

IV — DOS PEDIDOS
a) Rescisão do contrato com restituição integral: R$ [VALOR];
b) Danos morais: R$ [VALOR_MORAL];
c) Inversão do ônus da prova.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_cobranca: {
    key: 'cdc_cobranca',
    title: 'Ação — Cobrança Abusiva (CDC)',
    branch: 'consumerista',
    articles: ['Art. 42 CDC', 'Art. 71 CDC'],
    successRate: 80,
    avgDays: 35,
    description: 'Ação contra cobrança abusiva com pedido de devolução em dobro.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE REPETIÇÃO DE INDÉBITO c/c DANOS MORAIS — COBRANÇA ABUSIVA

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [NOME DA EMPRESA], CNPJ [CNPJ]

I — DOS FATOS
A ré vem cobrando do(a) autor(a) o valor de R$ [VALOR COBRADO] referente a [DESCREVA O QUE ESTÁ SENDO COBRADO].

O(a) autor(a) [já pagou a dívida em DATA / nunca contratou o serviço / o valor correto é R$ VALOR CORRETO]. Apesar de diversas tentativas de resolução (protocolo nº [NÚMERO]), a ré mantém a cobrança e [inscreveu/ameaça inscrever] o nome do(a) autor(a) nos cadastros de inadimplentes (SPC/Serasa).

II — DO DIREITO
Art. 42, parágrafo único, CDC: "O consumidor cobrado em quantia indevida tem direito à repetição do indébito, por valor igual ao DOBRO do que pagou em excesso."
Art. 42, caput: proibição de cobrança com ameaça, constrangimento ou exposição ao ridículo.
Súmula 385 STJ: negativação indevida gera dano moral presumido.

III — DOS PEDIDOS
a) Cessação imediata das cobranças;
b) Exclusão do nome do(a) autor(a) de cadastros de inadimplentes (SPC/Serasa);
c) Devolução em dobro do valor cobrado/pago indevidamente;
d) Danos morais: R$ [VALOR_MORAL];
e) Tutela de urgência para exclusão imediata da negativação.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_agua: {
    key: 'civel_agua',
    title: 'Cobrança Indevida — Água/Saneamento',
    branch: 'civel',
    articles: ['Art. 42 CDC', 'Lei 11.445/2007'],
    successRate: 79,
    avgDays: 45,
    description: 'Petição para cobrança indevida de água ou saneamento.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL DA COMARCA DE [COMARCA] — [UF]

[NOME COMPLETO], brasileiro(a), [ESTADO CIVIL], portador(a) do CPF nº [CPF], residente e domiciliado(a) em [ENDEREÇO COMPLETO], vem, respeitosamente, à presença de Vossa Excelência propor

AÇÃO DE REPETIÇÃO DE INDÉBITO c/c DANOS MORAIS

em face de [CONCESSIONÁRIA], pessoa jurídica de direito privado, CNPJ [CNPJ], com sede em [ENDEREÇO DA RÉ], pelos fatos e fundamentos a seguir expostos:

I — DOS FATOS
A concessionária ré vem cobrando valores indevidos nas faturas de água/esgoto do(a) autor(a), referentes ao período de [PERÍODO DAS COBRANÇAS]. O valor cobrado foi de R$ [VALOR COBRADO], quando o consumo real do imóvel corresponde a aproximadamente R$ [VALOR CORRETO].

[DESCREVA OS FATOS: hidrômetro com defeito, cobrança por estimativa sem medição, taxa de esgoto sem rede coletora, cobrança após mudança de titularidade, etc.]

O(a) autor(a) tentou resolver administrativamente pelo protocolo nº [NÚMERO], sem êxito.

II — DO DIREITO
A Lei 11.445/2007 (Marco do Saneamento) assegura a prestação adequada e a cobrança justa. O CDC, art. 42, parágrafo único, garante a devolução em dobro do valor cobrado indevidamente. Art. 22 CDC: serviços essenciais devem ser contínuos e adequados.

III — DOS PEDIDOS
a) A citação da ré para comparecer à audiência de conciliação;
b) A condenação da ré à devolução em dobro do valor cobrado indevidamente;
c) A condenação em danos morais no valor de R$ [VALOR_MORAL];
d) A concessão dos benefícios da justiça gratuita.

Dá-se à causa o valor de R$ [VALOR_CAUSA].

Nestes termos, pede deferimento.

[CIDADE], [DATA]

[ASSINATURA]`,
  },
  civel_telecom: {
    key: 'civel_telecom',
    title: 'Cobrança Indevida — Telecom/Internet',
    branch: 'civel',
    articles: ['Art. 42 CDC', 'Resolução ANATEL 632/2014'],
    successRate: 81,
    avgDays: 40,
    description: 'Petição contra operadora de telecomunicações por cobrança indevida.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL DA COMARCA DE [COMARCA] — [UF]

[NOME COMPLETO], brasileiro(a), [ESTADO CIVIL], portador(a) do CPF nº [CPF], residente e domiciliado(a) em [ENDEREÇO COMPLETO], vem, respeitosamente, à presença de Vossa Excelência propor

AÇÃO DE REPETIÇÃO DE INDÉBITO c/c DANOS MORAIS

em face de [OPERADORA], pessoa jurídica de direito privado, CNPJ [CNPJ], com sede em [ENDEREÇO DA RÉ], pelos fatos e fundamentos a seguir expostos:

I — DOS FATOS
O(a) autor(a) é cliente da ré no plano [PLANO CONTRATADO], pelo valor mensal de R$ [VALOR CONTRATADO]. Ocorre que a ré passou a cobrar R$ [VALOR COBRADO], referente a [DESCREVA O MOTIVO DA COBRANÇA INDEVIDA].

O(a) autor(a) reclamou na central de atendimento (protocolo nº [NÚMERO]), mas não obteve solução.

II — DO DIREITO
Art. 42, parágrafo único, CDC: devolução em dobro. Art. 39, III, CDC: vedação de enviar serviço sem solicitação prévia. Resolução ANATEL 632/2014: transparência nas cobranças e direito à informação clara sobre valores.

III — DOS PEDIDOS
a) Cessação imediata da cobrança indevida;
b) Devolução em dobro dos valores cobrados a mais;
c) Danos morais: R$ [VALOR_MORAL];
d) Justiça gratuita.

Dá-se à causa o valor de R$ [VALOR_CAUSA].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_ipva: {
    key: 'civel_ipva',
    title: 'Cobrança Indevida — IPVA/Tributo',
    branch: 'civel',
    articles: ['Art. 165 CTN', 'Art. 150 CF/88'],
    successRate: 70,
    avgDays: 60,
    description: 'Petição para repetição de indébito tributário (IPVA, taxa, contribuição).',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL DA FAZENDA PÚBLICA — [COMARCA/UF]

AÇÃO DE REPETIÇÃO DE INDÉBITO TRIBUTÁRIO

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: FAZENDA PÚBLICA DO ESTADO DE [UF]

I — DOS FATOS
O(a) autor(a) foi cobrado(a) e pagou o valor de R$ [VALOR COBRADO] referente a [TRIBUTO — IPVA, taxa de licenciamento, etc.] do exercício [EXERCÍCIO], incidente sobre o veículo [MARCA/MODELO DO VEÍCULO], placa [PLACA], ano [ANO DO VEÍCULO].

Ocorre que a cobrança é indevida porque [DESCREVA O MOTIVO: veículo vendido antes do fato gerador, isenção por deficiência, base de cálculo acima da tabela FIPE, bitributação por mudança de estado, veículo roubado/furtado, etc.].

II — DO DIREITO
Art. 165, I, CTN: o sujeito passivo tem direito à restituição total ou parcial do tributo pago indevidamente. Art. 150, §7º, CF/88: restituição imediata e preferencial quando o fato gerador presumido não se realizar. Prescrição: 5 anos (art. 168 CTN).

III — DAS PROVAS
[  ] Comprovante de pagamento do tributo
[  ] DUT / CRV do veículo
[  ] Comprovante de venda / transferência (se aplicável)
[  ] Laudo médico / documento de isenção (se aplicável)

IV — DOS PEDIDOS
a) Declaração de inexigibilidade do tributo;
b) Restituição do valor pago indevidamente: R$ [VALOR COBRADO];
c) Correção monetária + juros SELIC desde o pagamento indevido.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_consorcio: {
    key: 'civel_consorcio',
    title: 'Ação — Consórcio Não Cumprido',
    branch: 'civel',
    articles: ['Lei 11.795/2008', 'Art. 53 CDC'],
    successRate: 74,
    avgDays: 55,
    description: 'Ação para restituição de valores em consórcio.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE RESTITUIÇÃO DE VALORES — CONSÓRCIO

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [ADMINISTRADORA DO CONSÓRCIO], CNPJ [CNPJ]

I — DOS FATOS
O(a) autor(a) aderiu ao consórcio administrado pela ré para aquisição de [BEM — veículo, imóvel, etc.], com parcelas de R$ [VALOR] mensais.

Após [QUANTIDADE DE PARCELAS PAGAS] parcelas pagas (totalizando R$ [VALOR TOTAL PAGO]), o(a) autor(a) [desistiu do consórcio / foi excluído(a) do grupo / o grupo foi encerrado sem contemplação], e a ré [não devolveu os valores / aplicou retenção abusiva / não informou previsão de devolução].

II — DO DIREITO
Lei 11.795/2008, art. 22: o consorciado excluído tem direito à restituição dos valores pagos ao fundo comum. Art. 53 CDC: nos contratos com pagamento parcelado, nulidade de cláusula de perda total das parcelas pagas.
STJ (REsp 1.119.300/RS): a restituição deve ocorrer em até 30 dias após o encerramento do grupo, com correção monetária.

III — DOS PEDIDOS
a) Restituição de R$ [VALOR TOTAL PAGO], descontada a taxa de administração proporcional;
b) Correção monetária desde cada pagamento;
c) Danos morais: R$ [VALOR_MORAL] (se houver atraso injustificado);
d) Justiça gratuita.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_plano_saude: {
    key: 'civel_plano_saude',
    title: 'Ação — Plano de Saúde',
    branch: 'civel',
    articles: ['Art. 35-C Lei 9.656/98', 'Art. 14 CDC', 'Lei 14.454/2022'],
    successRate: 85,
    avgDays: 30,
    description: 'Ação contra plano de saúde por negativa de cobertura.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE OBRIGAÇÃO DE FAZER c/c DANOS MORAIS — PLANO DE SAÚDE

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [OPERADORA DE PLANO DE SAÚDE], CNPJ [CNPJ]

I — DOS FATOS
O(a) autor(a) é beneficiário(a) do plano de saúde administrado pela ré, desde [DATA DE ADESÃO], com pagamento mensal de R$ [VALOR].

Em [DATA], o médico assistente solicitou a realização de [PROCEDIMENTO / EXAME / CIRURGIA / INTERNAÇÃO] com diagnóstico de [DIAGNÓSTICO / CID].

A ré NEGOU a cobertura alegando [MOTIVO DA NEGATIVA], conforme protocolo de negativa nº [NÚMERO].

II — DO DIREITO
Lei 9.656/98, art. 35-C: cobertura obrigatória para atendimento de urgência e emergência. Art. 10: o plano-referência inclui cobertura de todas as doenças listadas na CID. Art. 14 CDC: responsabilidade objetiva.
Lei 14.454/2022: o rol da ANS é EXEMPLIFICATIVO (não taxativo), garantindo cobertura de tratamentos com comprovação científica.
Súmula 102 TJSP: havendo indicação médica, é abusiva a negativa de cobertura sob argumento de procedimento não previsto no rol da ANS.

III — DOS PEDIDOS
a) TUTELA DE URGÊNCIA: obrigar a ré a autorizar e custear o procedimento em 24 horas, sob pena de multa diária de R$ [VALOR];
b) Confirmação da tutela em sentença;
c) Danos morais: R$ [VALOR_MORAL];
d) Justiça gratuita.

PROVAS ANEXAS:
[  ] Carteirinha do plano / contrato
[  ] Relatório / pedido médico
[  ] Carta de negativa da operadora
[  ] Exames e laudos anteriores

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_financiamento: {
    key: 'civel_financiamento',
    title: 'Ação — Financiamento Abusivo',
    branch: 'civel',
    articles: ['Art. 51 CDC', 'Súmula 297 STJ', 'Súmula 382 STJ'],
    successRate: 68,
    avgDays: 60,
    description: 'Ação revisional de contrato de financiamento.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO REVISIONAL DE CONTRATO DE FINANCIAMENTO

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉ: [BANCO / FINANCEIRA], CNPJ [CNPJ]

I — DOS FATOS
O(a) autor(a) firmou contrato de financiamento junto à ré em [DATA], no valor de R$ [VALOR FINANCIADO], para aquisição de [BEM FINANCIADO], em [QUANTIDADE DE PARCELAS] parcelas de R$ [VALOR DA PARCELA].

Ocorre que o contrato contém as seguintes abusividades: [DESCREVA AS CLÁUSULAS ABUSIVAS — juros acima da média de mercado, capitalização indevida, tarifas não informadas (TAC, TEC), seguro prestamista obrigatório, etc.].

II — DO DIREITO
Art. 51 CDC: nulidade de cláusulas abusivas que coloquem o consumidor em desvantagem exagerada. Súmula 297 STJ: "O CDC é aplicável às instituições financeiras." Súmula 382 STJ: juros abusivos quando muito acima da média de mercado do Banco Central (STJ REsp 1.061.530).

III — DOS PEDIDOS
a) Revisão das cláusulas contratuais abusivas;
b) Adequação da taxa de juros à média do Banco Central;
c) Exclusão de tarifas indevidas;
d) Recálculo das parcelas;
e) Restituição/compensação dos valores pagos a mais;
f) Manutenção na posse do bem durante o processo.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_dano_veiculo: {
    key: 'civel_dano_veiculo',
    title: 'Ação — Dano a Veículo',
    branch: 'civel',
    articles: ['Art. 927 CC', 'Art. 186 CC'],
    successRate: 75,
    avgDays: 50,
    description: 'Ação de indenização por danos a veículo.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO POR DANOS MATERIAIS — DANO A VEÍCULO

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉU: [NOME DO RESPONSÁVEL PELO DANO], CPF/CNPJ [CPF/CNPJ DO RÉU]

I — DOS FATOS
Em [DATA], o veículo do(a) autor(a), [MARCA/MODELO DO VEÍCULO], placa [PLACA], ano [ANO DO VEÍCULO], sofreu danos causados por [DESCREVA O QUE ACONTECEU — colisão, queda de objeto, buraco na via, estacionamento, vandalismo, etc.], no endereço [LOCAL DO FATO].

Os danos constatados foram: [DESCREVA OS DANOS — amassado, para-choque quebrado, vidro trincado, etc.].

O custo de reparo, conforme orçamentos em anexo, é de R$ [VALOR DO REPARO].

II — DO DIREITO
Art. 186 CC: "Aquele que, por ação ou omissão voluntária, negligência ou imprudência, violar direito e causar dano a outrem, ainda que exclusivamente moral, comete ato ilícito."
Art. 927 CC: "Aquele que, por ato ilícito, causar dano a outrem, fica obrigado a repará-lo."

III — DAS PROVAS
[  ] Boletim de Ocorrência
[  ] Fotos do veículo danificado
[  ] 3 orçamentos de oficinas
[  ] Documento do veículo (CRV/CRLV)

IV — DOS PEDIDOS
a) Danos materiais (reparo): R$ [VALOR DO REPARO];
b) Danos morais: R$ [VALOR_MORAL] (se aplicável).

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_dano_propriedade: {
    key: 'civel_dano_propriedade',
    title: 'Ação — Dano a Propriedade',
    branch: 'civel',
    articles: ['Art. 927 CC', 'Art. 1.277 CC'],
    successRate: 72,
    avgDays: 55,
    description: 'Ação de indenização por danos a propriedade.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO POR DANOS MATERIAIS — DANO A PROPRIEDADE

AUTOR: [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉU: [NOME DO RESPONSÁVEL], CPF/CNPJ [CPF/CNPJ DO RÉU]

I — DOS FATOS
O(a) autor(a) é proprietário(a) do imóvel situado em [ENDEREÇO DO IMÓVEL]. Em [DATA], o imóvel sofreu danos causados por [DESCREVA O QUE ACONTECEU — infiltração do vizinho, obra irregular, queda de árvore, vandalismo, falha de serviço público, etc.].

Os danos foram: [DESCREVA OS DANOS — parede com mofo, piso danificado, fiação comprometida, etc.].

O custo de reparo foi orçado em R$ [VALOR DO REPARO], conforme orçamentos em anexo.

II — DO DIREITO
Art. 1.277 CC: "O proprietário ou possuidor de um prédio tem o direito de fazer cessar as interferências prejudiciais à segurança, ao sossego e à saúde dos que o habitam."
Art. 927 CC: obrigação de reparar o dano causado por ato ilícito.

III — DAS PROVAS
[  ] Fotos do dano
[  ] 3 orçamentos de reparo
[  ] Laudo técnico / vistoria (se houver)
[  ] Notificação extrajudicial ao réu (se houve)

IV — DOS PEDIDOS
a) Obrigação de fazer: cessar a causa do dano;
b) Danos materiais: R$ [VALOR DO REPARO];
c) Danos morais: R$ [VALOR_MORAL] (se aplicável);
d) Multa diária por descumprimento.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_despejo: {
    key: 'civel_despejo',
    title: 'Ação — Despejo/Locação',
    branch: 'civel',
    articles: ['Lei 8.245/91'],
    successRate: 77,
    avgDays: 45,
    description: 'Ação de despejo por falta de pagamento ou infração contratual.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DE DIREITO — [COMARCA/UF]

AÇÃO DE DESPEJO POR FALTA DE PAGAMENTO c/c COBRANÇA DE ALUGUÉIS

AUTOR (LOCADOR): [NOME COMPLETO], CPF nº [CPF], residente em [ENDEREÇO]
RÉU (LOCATÁRIO): [NOME DO LOCATÁRIO], CPF [CPF DO LOCATÁRIO]

I — DOS FATOS
O(a) autor(a) celebrou contrato de locação residencial com o(a) réu(ré) em [DATA DO CONTRATO], referente ao imóvel situado em [ENDEREÇO DO IMÓVEL], pelo aluguel mensal de R$ [VALOR DO ALUGUEL].

O(a) réu(ré) encontra-se inadimplente desde [DATA DO PRIMEIRO ATRASO], totalizando [QUANTIDADE DE MESES EM ATRASO] meses de aluguéis em atraso, perfazendo o montante de R$ [VALOR TOTAL DEVIDO].

O(a) autor(a) notificou o(a) réu(ré) extrajudicialmente em [DATA DA NOTIFICAÇÃO], concedendo prazo para pagamento, sem sucesso.

II — DO DIREITO
Lei 8.245/91 (Lei de Locações):
- Art. 9º, III: o locador pode retomar o imóvel por falta de pagamento;
- Art. 62: na ação de despejo por falta de pagamento, o locatário pode purgar a mora em 15 dias;
- Art. 64: o juiz pode decretar despejo em liminar, concedendo 15 dias para desocupação.

III — DOS PEDIDOS
a) Citação do réu para desocupar o imóvel em 15 dias;
b) Condenação ao pagamento dos aluguéis em atraso: R$ [VALOR TOTAL DEVIDO];
c) Condenação em multa contratual, juros e correção monetária;
d) Liminar de despejo (art. 59, §1º, IX, Lei 8.245/91), mediante caução.

PROVAS: Contrato de locação, recibos de aluguéis, notificação extrajudicial, comprovante de propriedade.

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },

  // =============================================
  // CONSUMERISTA AVANÇADO — AEROLINHAS (ANAC 400/2016)
  // =============================================
  cdc_voo_atraso: {
    key: 'cdc_voo_atraso',
    title: 'Ação — Voo Atrasado >4h (ANAC Res. 400/2016)',
    branch: 'consumerista',
    articles: ['Res. ANAC 400/2016 Art.7º', 'Art. 6º CDC', 'Art. 14 CDC'],
    successRate: 92,
    avgDays: 30,
    description: 'Ação contra companhia aérea por atraso superior a 4 horas com pedido de assistência material e danos morais.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO POR DANOS MATERIAIS E MORAIS — ATRASO DE VOO

AUTOR: [NOME COMPLETO], CPF [CPF], residente em [ENDEREÇO]
RÉ: [GOL/LATAM/AZUL LINHAS AÉREAS S.A.], CNPJ [CNPJ]

I — DOS FATOS
Em [DATA], o voo [NÚMERO DO VOO], com partida prevista às [HORÁRIO PREVISTO] do aeroporto [ORIGEM] com destino a [DESTINO], sofreu atraso de [X] horas e [Y] minutos, tendo decolado somente às [HORÁRIO REAL].

Durante o período de espera, a ré [PRESTOU/NÃO PRESTOU] assistência material (alimentação, comunicação, hospedagem) conforme determina a Resolução ANAC 400/2016.

[Descreva prejuízos: perda de compromisso, conexão perdida, hotel não utilizado, etc.]

II — DO DIREITO
A Resolução ANAC 400/2016, art. 7º, determina:
- A partir de 1h: comunicação (internet, telefone);
- A partir de 2h: alimentação;
- A partir de 4h: hospedagem + transporte ou reembolso integral/reacomodação.

O CDC, arts. 6º, VI e 14, assegura a reparação integral dos danos causados por defeito na prestação de serviço. A jurisprudência do STJ (EREsp 1.584.124/SP) consolida o dever de indenizar em casos de atraso significativo.

III — DOS PEDIDOS
a) Condenação da ré ao reembolso de R$ [VALOR_PASSAGEM] (passagem);
b) Danos materiais: R$ [VALOR_MATERIAL] (alimentação, transporte, hospedagem);
c) Danos morais: R$ [VALOR_MORAL] (sugerido: R$ 5.000 a R$ 15.000);
d) Lucros cessantes: R$ [VALOR_CESSANTES] (se aplicável);
e) Inversão do ônus da prova (art. 6º, VIII, CDC).

PROVAS ANEXAS:
[  ] Passagem aérea / Confirmação de reserva
[  ] Print do status do voo (FlightRadar24 / app da cia)
[  ] Comprovantes de gastos (alimentação, transporte, hotel)
[  ] Prints de comunicação com a companhia aérea

Valor da causa: R$ [VALOR_CAUSA]

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_voo_cancelado: {
    key: 'cdc_voo_cancelado',
    title: 'Ação — Voo Cancelado <14 dias (ANAC + CDC)',
    branch: 'consumerista',
    articles: ['Res. ANAC 400/2016 Art.9º', 'Art. 6º CDC', 'Art. 49 CDC'],
    successRate: 90,
    avgDays: 35,
    description: 'Ação contra companhia aérea por cancelamento de voo com menos de 14 dias de antecedência.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO — CANCELAMENTO DE VOO

AUTOR: [NOME], CPF [CPF]
RÉ: [COMPANHIA AÉREA], CNPJ [CNPJ]

I — DOS FATOS
O voo [NÚMERO], previsto para [DATA] às [HORÁRIO], trecho [ORIGEM]-[DESTINO], foi cancelado pela ré em [DATA DO CANCELAMENTO], ou seja, com menos de 14 dias de antecedência, sem oferecer alternativa satisfatória.

II — DO DIREITO
Resolução ANAC 400/2016, art. 9º: cancelamento obriga reacomodação, reembolso integral ou execução por outra modalidade. CDC arts. 6º e 14: defeito do serviço + reparação integral.

III — PEDIDOS
a) Reembolso integral da passagem: R$ [VALOR];
b) Danos materiais (hospedagem, transporte alternativo): R$ [VALOR];
c) Danos morais: R$ [VALOR_MORAL];
d) Inversão do ônus da prova.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_bagagem_extraviada: {
    key: 'cdc_bagagem_extraviada',
    title: 'Ação — Bagagem Extraviada (Convenção de Montreal)',
    branch: 'consumerista',
    articles: ['Convenção Montreal Art.19', 'Res. ANAC 400/2016', 'Art. 14 CDC'],
    successRate: 88,
    avgDays: 40,
    description: 'Ação por extravio de bagagem não devolvida em até 7 dias (nacional) ou 21 dias (internacional).',
    template: `AÇÃO DE INDENIZAÇÃO — EXTRAVIO DE BAGAGEM

RÉ: [COMPANHIA AÉREA]

I — DOS FATOS
No voo [NÚMERO] de [DATA], trecho [ORIGEM]-[DESTINO], a bagagem do(a) autor(a) — contendo [ITENS PRINCIPAIS] — foi extraviada. Até a presente data ([DIAS] dias), não foi localizada/devolvida.

II — DO DIREITO
- Voos nacionais: prazo de 7 dias para localização (Res. ANAC 400/2016);
- Voos internacionais: prazo de 21 dias (Convenção de Montreal, art. 19);
- Limite ANAC: R$ 1.312,00 por kg (nacional);
- CDC art. 14: responsabilidade objetiva.

III — PEDIDOS
a) Indenização material pelo conteúdo: R$ [VALOR_CONTEÚDO];
b) Despesas emergenciais (roupas, higiene): R$ [VALOR_EMERGENCIA];
c) Danos morais: R$ [VALOR_MORAL];

PROVAS: RIB (Registro de Irregularidade de Bagagem), NFs dos itens, comprovantes de compras emergenciais.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_bagagem_danificada: {
    key: 'cdc_bagagem_danificada',
    title: 'Ação — Bagagem Danificada',
    branch: 'consumerista',
    articles: ['Art. 14 CDC', 'Res. ANAC 400/2016'],
    successRate: 85,
    avgDays: 35,
    description: 'Ação por dano à bagagem durante transporte aéreo.',
    template: `AÇÃO DE INDENIZAÇÃO — BAGAGEM DANIFICADA

I — DOS FATOS
Ao receber a bagagem no voo [NÚMERO] de [DATA], constatou-se [DESCREVER DANOS: mala quebrada, itens danificados].

II — PROVAS
[  ] RIB (Registro de Irregularidade de Bagagem) — preenchido no aeroporto
[  ] Fotos da bagagem danificada
[  ] NF da mala / itens danificados
[  ] Peso declarado no check-in

III — PEDIDOS
a) Substituição da mala ou reembolso: R$ [VALOR];
b) Indenização por itens danificados: R$ [VALOR];
c) Danos morais: R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },

  // =============================================
  // CONSUMERISTA — CARTÃO DE CRÉDITO / BANCOS
  // =============================================
  cdc_cartao_fraude: {
    key: 'cdc_cartao_fraude',
    title: 'Ação — Fraude/Clonagem de Cartão',
    branch: 'consumerista',
    articles: ['Art. 14 CDC', 'Art. 42 CDC', 'Res. BCB 4.893/2021'],
    successRate: 86,
    avgDays: 35,
    description: 'Ação contra instituição financeira por fraude ou clonagem de cartão de crédito.',
    template: `EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DO JUIZADO ESPECIAL CÍVEL — [COMARCA/UF]

AÇÃO DE INDENIZAÇÃO — FRAUDE / CLONAGEM DE CARTÃO

AUTOR: [NOME], CPF [CPF]
RÉ: [BANCO/ADMINISTRADORA], CNPJ [CNPJ]

I — DOS FATOS
Em [DATA], o(a) autor(a) identificou transações não reconhecidas em seu cartão de crédito final [XXXX], totalizando R$ [VALOR]. Imediatamente (em até 12h) comunicou a operadora e registrou BO.

Transações fraudulentas:
- [DATA] — [ESTABELECIMENTO] — R$ [VALOR]
- [DATA] — [ESTABELECIMENTO] — R$ [VALOR]

A ré [ESTORNOU PARCIALMENTE / NÃO ESTORNOU / NEGOU CONTESTAÇÃO].

II — DO DIREITO
A responsabilidade do emissor é OBJETIVA (art. 14 CDC). Cabe à instituição financeira garantir a segurança das transações. A Resolução BCB 4.893/2021 determina controles de segurança cibernética. Súmula 479 STJ: "As instituições financeiras respondem objetivamente pelos danos causados por fraudes praticadas por terceiros."

III — PEDIDOS
a) Estorno integral das transações: R$ [VALOR];
b) Devolução em dobro se já cobrado (art. 42 CDC);
c) Danos morais: R$ [VALOR_MORAL];
d) Exclusão de negativação se houver.

PROVAS: BO, fatura com transações destacadas, protocolo de contestação, prints do app.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_cartao_nao_autorizado: {
    key: 'cdc_cartao_nao_autorizado',
    title: 'Ação — Cobrança Não Autorizada no Cartão',
    branch: 'consumerista',
    articles: ['Art. 42 CDC', 'Art. 39 CDC'],
    successRate: 82,
    avgDays: 30,
    description: 'Ação contra cobrança de serviço ou assinatura não autorizada no cartão.',
    template: `AÇÃO — COBRANÇA NÃO AUTORIZADA EM CARTÃO DE CRÉDITO

I — DOS FATOS
Na fatura de [MÊS/ANO], consta cobrança de R$ [VALOR] referente a [SERVIÇO/ASSINATURA] que o(a) autor(a) NÃO contratou nem autorizou.

II — DO DIREITO
Art. 39, III, CDC: prática abusiva enviar produto/serviço sem solicitação.
Art. 42, parágrafo único: devolução em dobro.

III — PEDIDOS
a) Cessação imediata da cobrança;
b) Devolução em dobro: R$ [VALOR x 2];
c) Danos morais: R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_emprestimo_consignado: {
    key: 'cdc_emprestimo_consignado',
    title: 'Ação — Empréstimo Consignado Não Contratado',
    branch: 'consumerista',
    articles: ['Art. 39 CDC', 'Art. 42 CDC', 'Lei 10.820/2003'],
    successRate: 88,
    avgDays: 35,
    description: 'Ação contra banco por empréstimo consignado descontado sem contratação.',
    template: `AÇÃO DECLARATÓRIA DE INEXISTÊNCIA DE DÉBITO c/c DANOS MORAIS

I — DOS FATOS
O(a) autor(a) verificou desconto mensal de R$ [VALOR] em seu benefício [INSS/SALÁRIO] referente a empréstimo consignado que JAMAIS contratou junto à ré [BANCO].

II — DO DIREITO
Lei 10.820/2003 exige autorização expressa para consignação. Art. 39 CDC: prática abusiva. Súmula 479 STJ.

III — PEDIDOS
a) Declaração de inexistência do contrato;
b) Cessação imediata dos descontos;
c) Restituição em dobro de todos os valores descontados: R$ [VALOR_TOTAL x 2];
d) Danos morais: R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_tarifas_bancarias: {
    key: 'cdc_tarifas_bancarias',
    title: 'Ação — Tarifas Bancárias Abusivas',
    branch: 'consumerista',
    articles: ['Art. 39 CDC', 'Art. 51 CDC', 'Res. CMN 3.919/2010'],
    successRate: 75,
    avgDays: 40,
    description: 'Ação contra cobranças de tarifas bancárias abusivas ou não informadas.',
    template: `AÇÃO — TARIFAS BANCÁRIAS ABUSIVAS

I — DOS FATOS
A ré cobra mensalmente tarifas de [DESCREVER TARIFAS] no valor total de R$ [VALOR/mês], sem que o(a) autor(a) tenha sido devidamente informado(a) ou tenha aderido.

II — DO DIREITO
Resolução CMN 3.919/2010: tarifas devem ser previamente informadas. Art. 51 CDC: nulidade de cláusulas abusivas.

III — PEDIDOS
a) Cessação das cobranças;
b) Restituição em dobro: R$ [VALOR_TOTAL x 2];
c) Danos morais.

[CIDADE], [DATA]
[ASSINATURA]`,
  },

  // =============================================
  // CONSUMERISTA — TELEFONIA / INTERNET
  // =============================================
  cdc_telefonia_plano: {
    key: 'cdc_telefonia_plano',
    title: 'Ação — Plano Abusivo / Fidelização Ilegal (Telecom)',
    branch: 'consumerista',
    articles: ['Art. 39 CDC', 'Art. 51 CDC', 'Res. ANATEL 632/2014'],
    successRate: 80,
    avgDays: 35,
    description: 'Ação contra operadora por fidelização ilegal ou alteração unilateral de plano.',
    template: `AÇÃO — FIDELIZAÇÃO ILEGAL / PLANO ABUSIVO

RÉ: [VIVO/CLARO/TIM/OI]

I — DOS FATOS
A ré impôs fidelização de [MESES] meses sem benefício proporcional, e/ou alterou unilateralmente o plano do(a) autor(a) de [PLANO ORIGINAL] para [PLANO ATUAL], com aumento de R$ [VALOR].

II — DO DIREITO
Resolução ANATEL 632/2014, art. 57: fidelização máxima 12 meses, apenas com benefício demonstrável. Art. 39 e 51 CDC: nulidade de cláusulas abusivas.

III — PEDIDOS
a) Rescisão sem multa;
b) Restituição da diferença de valores: R$ [VALOR];
c) Danos morais: R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_telefonia_pacote: {
    key: 'cdc_telefonia_pacote',
    title: 'Ação — Cobrança de Pacote Não Contratado (Telecom)',
    branch: 'consumerista',
    articles: ['Art. 39 CDC', 'Art. 42 CDC'],
    successRate: 83,
    avgDays: 30,
    description: 'Ação contra operadora por cobrança de serviço de valor adicionado não contratado.',
    template: `AÇÃO — COBRANÇA DE PACOTE NÃO CONTRATADO

I — DOS FATOS
A ré [OPERADORA] passou a cobrar R$ [VALOR/mês] referente a [SERVIÇO: roaming, SVA, pacote de dados] que o(a) autor(a) jamais contratou. Tentativa de resolução via SAC protocolo [NÚMERO] foi infrutífera.

II — DO DIREITO
Art. 39, III, CDC: venda casada e envio de serviço sem solicitação. Art. 42: devolução em dobro.

III — PEDIDOS
a) Cancelamento imediato do serviço;
b) Restituição em dobro de todos os valores cobrados: R$ [VALOR x 2];
c) Danos morais.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_telefonia_portabilidade: {
    key: 'cdc_telefonia_portabilidade',
    title: 'Ação — Portabilidade Negada (Telecom)',
    branch: 'consumerista',
    articles: ['Res. ANATEL 460/2007', 'Art. 6º CDC'],
    successRate: 78,
    avgDays: 25,
    description: 'Ação contra operadora que impede portabilidade numérica.',
    template: `AÇÃO — PORTABILIDADE NUMÉRICA NEGADA

I — DOS FATOS
O(a) autor(a) solicitou portabilidade da linha [NÚMERO] da [OPERADORA ORIGEM] para [OPERADORA DESTINO] em [DATA]. A operadora de origem negou/impediu/atrasou o processo alegando [MOTIVO].

II — DO DIREITO
Resolução ANATEL 460/2007 garante o direito à portabilidade em até 3 dias úteis. Art. 6º CDC: direito básico do consumidor.

III — PEDIDOS
a) Obrigação de fazer: efetuar portabilidade em 48h;
b) Multa diária de R$ [VALOR] por descumprimento;
c) Danos morais.

[CIDADE], [DATA]
[ASSINATURA]`,
  },

  // =============================================
  // CONSUMERISTA — SERVIÇOS PÚBLICOS MUNICIPAIS/ESTADUAIS
  // =============================================
  cdc_corte_indevido: {
    key: 'cdc_corte_indevido',
    title: 'Ação — Corte Indevido de Água/Energia',
    branch: 'consumerista',
    articles: ['Art. 22 CDC', 'Art. 42 CDC', 'Res. ANEEL 1.000/2021'],
    successRate: 84,
    avgDays: 25,
    description: 'Ação contra concessionária por corte de serviço essencial sem notificação prévia adequada.',
    template: `AÇÃO DE OBRIGAÇÃO DE FAZER c/c DANOS MORAIS — CORTE INDEVIDO

RÉ: [CONCESSIONÁRIA DE ÁGUA/ENERGIA]

I — DOS FATOS
Em [DATA], a ré efetuou o corte do fornecimento de [ÁGUA/ENERGIA] na residência do(a) autor(a), sem a devida notificação prévia de [DIAS] dias exigida pela legislação. [O(a) autor(a) estava em dia / a conta em atraso já havia sido paga em [DATA] / o corte ocorreu em sexta-feira/véspera de feriado].

II — DO DIREITO
Art. 22 CDC: serviços essenciais devem ser contínuos. Res. ANEEL 1.000/2021 (energia): notificação mínima 15 dias, vedado corte sexta/sábado/feriado/véspera. Lei 11.445/2007 (água): garantia de continuidade.

III — PEDIDOS
a) TUTELA DE URGÊNCIA: religação imediata em 24h;
b) Multa diária de R$ [VALOR] por descumprimento;
c) Danos morais: R$ [VALOR_MORAL];
d) Declaração de ilegalidade do corte.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_iptu_ilegal: {
    key: 'cdc_iptu_ilegal',
    title: 'Ação — IPTU/ISS Cobrança Ilegal',
    branch: 'consumerista',
    articles: ['Art. 165 CTN', 'Art. 156 CF/88', 'Lei 9.099/95'],
    successRate: 70,
    avgDays: 60,
    description: 'Ação contra prefeitura por cobrança indevida de IPTU, ISS ou taxa municipal.',
    template: `AÇÃO DE REPETIÇÃO DE INDÉBITO — IPTU/ISS INDEVIDO

RÉ: MUNICÍPIO DE [CIDADE]

I — DOS FATOS
O(a) autor(a) foi cobrado(a) indevidamente em R$ [VALOR] referente a [IPTU/ISS/TAXA] do exercício [ANO], em razão de [base de cálculo incorreta / imóvel isento / bitributação / valor venal excessivo].

II — DO DIREITO
Art. 165 CTN: direito à repetição de indébito tributário. Art. 156 CF/88: competência municipal. IPTU deve observar valor venal justo (art. 33 CTN).

III — PEDIDOS
a) Declaração de inexigibilidade do tributo;
b) Restituição do valor pago: R$ [VALOR];
c) Correção monetária + juros SELIC.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_transporte_publico: {
    key: 'cdc_transporte_publico',
    title: 'Ação — Transporte Público (Acidente/Superlotação)',
    branch: 'consumerista',
    articles: ['Art. 14 CDC', 'Art. 22 CDC', 'Art. 37 CF/88'],
    successRate: 76,
    avgDays: 50,
    description: 'Ação contra empresa de transporte público por acidente, superlotação ou falha no serviço.',
    template: `AÇÃO DE INDENIZAÇÃO — TRANSPORTE PÚBLICO

RÉ: [EMPRESA DE TRANSPORTE / MUNICÍPIO]

I — DOS FATOS
Em [DATA], no [ônibus linha X / metrô linha Y / trem], ocorreu [acidente / queda por superlotação / atraso excessivo de X horas], causando [lesões / prejuízo] ao(à) autor(a).

II — DO DIREITO
Art. 14 CDC: responsabilidade objetiva do fornecedor de serviços. Art. 22 CDC: continuidade de serviços essenciais. Art. 37, §6º CF/88: responsabilidade da administração pública.

III — PEDIDOS
a) Danos materiais: R$ [VALOR] (médicos, medicamentos);
b) Danos morais: R$ [VALOR_MORAL];
c) Lucros cessantes (dias de trabalho perdidos): R$ [VALOR].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_escola_vaga: {
    key: 'cdc_escola_vaga',
    title: 'Ação — Vaga em Creche/Escola Municipal',
    branch: 'consumerista',
    articles: ['Art. 208 CF/88', 'Art. 54 ECA', 'Art. 4º LDB'],
    successRate: 90,
    avgDays: 20,
    description: 'Ação para garantir vaga em creche ou escola pública municipal.',
    template: `AÇÃO DE OBRIGAÇÃO DE FAZER — VAGA EM CRECHE/ESCOLA

RÉ: MUNICÍPIO DE [CIDADE]

I — DOS FATOS
O(a) menor [NOME DA CRIANÇA], nascido(a) em [DATA NASCIMENTO], filho(a) do(a) autor(a), necessita de vaga em [CRECHE/PRÉ-ESCOLA/ENSINO FUNDAMENTAL] na região de [BAIRRO]. O Município negou a matrícula alegando [falta de vagas / lista de espera / documentação].

II — DO DIREITO
Art. 208, IV, CF/88: dever do Estado garantir educação infantil às crianças até 5 anos. Art. 54 ECA: acesso à escola pública próxima da residência. Art. 4º LDB (Lei 9.394/96). Súmula 63 TJ/SP.

III — PEDIDOS
a) TUTELA DE URGÊNCIA: matrícula imediata;
b) Multa diária de R$ [VALOR] por descumprimento;
c) Danos morais (se aplicável): R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },

  // =============================================
  // COMPLEMENTARES — SITUAÇÕES FREQUENTES
  // =============================================
  cdc_ecommerce_entrega: {
    key: 'cdc_ecommerce_entrega',
    title: 'Ação — Produto Não Entregue (E-commerce)',
    branch: 'consumerista',
    articles: ['Art. 35 CDC', 'Art. 49 CDC'],
    successRate: 85,
    avgDays: 30,
    description: 'Ação contra loja online por produto não entregue no prazo.',
    template: `AÇÃO — PRODUTO NÃO ENTREGUE (E-COMMERCE)

RÉ: [LOJA/MARKETPLACE]

I — DOS FATOS
Em [DATA DA COMPRA], o(a) autor(a) adquiriu [PRODUTO] pelo valor de R$ [VALOR] no site/app [LOJA], com entrega prevista para [DATA PREVISTA]. Até a presente data, o produto NÃO foi entregue. Protocolo de reclamação: [NÚMERO].

II — DO DIREITO
Art. 35 CDC: opção entre cumprimento forçado, produto equivalente ou rescisão + perdas e danos.

III — PEDIDOS
a) Entrega imediata ou reembolso integral: R$ [VALOR];
b) Danos morais: R$ [VALOR_MORAL].

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  cdc_negativacao_indevida: {
    key: 'cdc_negativacao_indevida',
    title: 'Ação — Negativação Indevida (SPC/Serasa)',
    branch: 'consumerista',
    articles: ['Art. 43 CDC', 'Súmula 385 STJ', 'Súmula 479 STJ'],
    successRate: 87,
    avgDays: 30,
    description: 'Ação contra empresa que incluiu o nome do consumidor indevidamente nos órgãos de proteção ao crédito.',
    template: `AÇÃO DECLARATÓRIA DE INEXISTÊNCIA DE DÉBITO c/c DANOS MORAIS — NEGATIVAÇÃO INDEVIDA

RÉ: [EMPRESA QUE NEGATIVOU]

I — DOS FATOS
O(a) autor(a) descobriu que seu nome foi incluído nos cadastros de inadimplentes (SPC/Serasa) pela ré, no valor de R$ [VALOR], referente a [SERVIÇO/PRODUTO] que JAMAIS contratou / já foi pago em [DATA].

II — DO DIREITO
Art. 43, §3º, CDC: comunicação prévia obrigatória. Súmula 385 STJ: negativação indevida gera dano moral presumido (in re ipsa). Súmula 479 STJ: responsabilidade objetiva de instituições financeiras.

III — PEDIDOS
a) TUTELA DE URGÊNCIA: exclusão imediata da negativação;
b) Declaração de inexistência do débito;
c) Danos morais: R$ [VALOR_MORAL] (jurisprudência: R$ 5.000 a R$ 15.000);
d) Multa diária por descumprimento da tutela.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_vizinhanca: {
    key: 'civel_vizinhanca',
    title: 'Ação — Direito de Vizinhança (Barulho/Infiltração)',
    branch: 'civel',
    articles: ['Art. 1.277 CC', 'Art. 1.280 CC', 'Art. 927 CC'],
    successRate: 73,
    avgDays: 55,
    description: 'Ação contra vizinho por perturbação do sossego, infiltração ou uso nocivo da propriedade.',
    template: `AÇÃO DE OBRIGAÇÃO DE FAZER/NÃO FAZER c/c DANOS — VIZINHANÇA

RÉU: [NOME DO VIZINHO]

I — DOS FATOS
O(a) réu(ré), morador(a) do [APT/CASA] [NÚMERO], vem causando [barulho excessivo em horário de silêncio / infiltração no imóvel do(a) autor(a) / uso nocivo da propriedade], conforme relatos e provas abaixo.

II — DO DIREITO
Art. 1.277 CC: uso anormal da propriedade. Art. 1.280 CC: construções que causem infiltrações. Art. 927 CC: obrigação de reparar dano.

III — PEDIDOS
a) Obrigação de fazer/não fazer: [cessar barulho / reparar infiltração];
b) Multa diária por descumprimento;
c) Danos materiais: R$ [VALOR];
d) Danos morais: R$ [VALOR_MORAL].

PROVAS: Vídeos/áudios, fotos da infiltração, registros em livro do condomínio, BO, laudo técnico.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
  civel_acidente_transito: {
    key: 'civel_acidente_transito',
    title: 'Ação — Acidente de Trânsito (até 40 SM)',
    branch: 'civel',
    articles: ['Art. 927 CC', 'Art. 186 CC', 'CTB'],
    successRate: 78,
    avgDays: 50,
    description: 'Ação de indenização por acidente de trânsito com valor até 40 salários mínimos.',
    template: `AÇÃO DE INDENIZAÇÃO — ACIDENTE DE TRÂNSITO

RÉU: [NOME DO CONDUTOR / SEGURADORA]

I — DOS FATOS
Em [DATA], às [HORÁRIO], na [LOCAL/RUA/AVENIDA], houve colisão envolvendo o veículo do(a) autor(a) ([MARCA/MODELO] placa [PLACA]) e o veículo do(a) réu ([MARCA/MODELO] placa [PLACA]). O acidente ocorreu por [DESCREVER DINÂMICA: invasão de faixa, avanço de sinal, etc.].

II — DO DIREITO
Art. 927 e 186 CC: obrigação de reparar dano por ato ilícito. CTB: normas de trânsito violadas.

III — PEDIDOS
a) Danos materiais (reparo): R$ [VALOR] (3 orçamentos anexos);
b) Lucros cessantes (se veículo de trabalho): R$ [VALOR];
c) Danos morais (se houve lesão): R$ [VALOR_MORAL];
d) Despesas médicas: R$ [VALOR].

PROVAS: BO, fotos do acidente, 3 orçamentos, laudo médico (se lesão), testemunhas.

[CIDADE], [DATA]
[ASSINATURA]`,
  },
};

export const UF_LIST = [
  'AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA',
  'PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO',
];

export interface JecInfo {
  nome: string;
  tipo: 'civel' | 'criminal' | 'misto';
  endereco: string;
  telefone: string;
  comarca: string;
  website?: string;
}

export const TRIBUNAL_WEBSITES: Record<string, { nome: string; url: string; listaJec?: string }> = {
  AC: { nome: 'TJAC', url: 'https://www.tjac.jus.br', listaJec: 'https://www.tjac.jus.br/juizados-especiais/' },
  AL: { nome: 'TJAL', url: 'https://www.tjal.jus.br', listaJec: 'https://www.tjal.jus.br/juizados-especiais' },
  AM: { nome: 'TJAM', url: 'https://www.tjam.jus.br', listaJec: 'https://www.tjam.jus.br/index.php/setores-varas-e-departamentos' },
  AP: { nome: 'TJAP', url: 'https://www.tjap.jus.br' },
  BA: { nome: 'TJBA', url: 'https://www.tjba.jus.br', listaJec: 'https://www.tjba.jus.br/juizados-especiais' },
  CE: { nome: 'TJCE', url: 'https://www.tjce.jus.br', listaJec: 'https://www.tjce.jus.br/juizados-especiais/' },
  DF: { nome: 'TJDFT', url: 'https://www.tjdft.jus.br', listaJec: 'https://www.tjdft.jus.br/informacoes/juizados-especiais' },
  ES: { nome: 'TJES', url: 'https://www.tjes.jus.br', listaJec: 'https://www.tjes.jus.br/juizados-especiais/' },
  GO: { nome: 'TJGO', url: 'https://www.tjgo.jus.br' },
  MA: { nome: 'TJMA', url: 'https://www.tjma.jus.br' },
  MG: { nome: 'TJMG', url: 'https://www.tjmg.jus.br', listaJec: 'https://www.tjmg.jus.br/portal-tjmg/juizados-especiais/' },
  MS: { nome: 'TJMS', url: 'https://www.tjms.jus.br' },
  MT: { nome: 'TJMT', url: 'https://www.tjmt.jus.br' },
  PA: { nome: 'TJPA', url: 'https://www.tjpa.jus.br' },
  PB: { nome: 'TJPB', url: 'https://www.tjpb.jus.br' },
  PE: { nome: 'TJPE', url: 'https://www.tjpe.jus.br', listaJec: 'https://www.tjpe.jus.br/web/juizados-especiais' },
  PI: { nome: 'TJPI', url: 'https://www.tjpi.jus.br' },
  PR: { nome: 'TJPR', url: 'https://www.tjpr.jus.br', listaJec: 'https://www.tjpr.jus.br/juizados-especiais' },
  RJ: { nome: 'TJRJ', url: 'https://www.tjrj.jus.br', listaJec: 'https://www.tjrj.jus.br/web/guest/juizados-especiais' },
  RN: { nome: 'TJRN', url: 'https://www.tjrn.jus.br' },
  RO: { nome: 'TJRO', url: 'https://www.tjro.jus.br' },
  RR: { nome: 'TJRR', url: 'https://www.tjrr.jus.br' },
  RS: { nome: 'TJRS', url: 'https://www.tjrs.jus.br', listaJec: 'https://www.tjrs.jus.br/novo/juizados-especiais/' },
  SC: { nome: 'TJSC', url: 'https://www.tjsc.jus.br', listaJec: 'https://www.tjsc.jus.br/juizados-especiais' },
  SE: { nome: 'TJSE', url: 'https://www.tjse.jus.br' },
  SP: { nome: 'TJSP', url: 'https://www.tjsp.jus.br', listaJec: 'https://www.tjsp.jus.br/JuizadosEspeciais' },
  TO: { nome: 'TJTO', url: 'https://www.tjto.jus.br' },
};

export const JEC_DATABASE: Record<string, JecInfo[]> = {
  AC: [
    { nome: 'JEC Rio Branco', tipo: 'misto', endereco: 'Rua Tribunal de Justiça, s/n — Centro, Rio Branco', telefone: '(68) 3211-5400', comarca: 'Rio Branco' },
  ],
  AL: [
    { nome: 'JEC Maceió — Fórum Pontes de Miranda', tipo: 'misto', endereco: 'Praça Deodoro, s/n — Centro, Maceió', telefone: '(82) 3315-2800', comarca: 'Maceió' },
  ],
  AM: [
    { nome: '16º JEC Cível', tipo: 'civel', endereco: 'Av. Grande Circular — Manaus', telefone: '(92) 3212-6215', comarca: 'Manaus', website: 'https://www.tjam.jus.br/index.php/setores-varas-e-departamentos' },
    { nome: '2º JEC Criminal', tipo: 'criminal', endereco: 'Rua T-1, Cidade Nova — Manaus', telefone: '(92) 3212-5800', comarca: 'Manaus' },
  ],
  AP: [
    { nome: 'JEC Macapá', tipo: 'misto', endereco: 'Av. FAB, s/n — Centro, Macapá', telefone: '(96) 3312-3100', comarca: 'Macapá' },
  ],
  BA: [
    { nome: 'JEC Salvador — Fórum dos Juizados Especiais', tipo: 'misto', endereco: 'Rua Comendador José Alves Ferreira, s/n — Garcia, Salvador', telefone: '(71) 3324-8000', comarca: 'Salvador' },
    { nome: 'JEC Feira de Santana', tipo: 'misto', endereco: 'Av. Senhor dos Passos, s/n — Centro, Feira de Santana', telefone: '(75) 3614-8300', comarca: 'Feira de Santana' },
  ],
  CE: [
    { nome: 'JEC Fortaleza — Fórum Clóvis Beviláqua', tipo: 'civel', endereco: 'Rua Desembargador Floriano Benevides, 300 — Edson Queiroz, Fortaleza', telefone: '(85) 3278-8700', comarca: 'Fortaleza' },
    { nome: 'JECRIM Fortaleza', tipo: 'criminal', endereco: 'Rua Desembargador Floriano Benevides, 300 — Edson Queiroz, Fortaleza', telefone: '(85) 3278-8800', comarca: 'Fortaleza' },
  ],
  DF: [
    { nome: 'JEC Brasília — Fórum Desembargador José Júlio Leal Fagundes', tipo: 'civel', endereco: 'SGAN 909, Lote D — Asa Norte, Brasília', telefone: '(61) 3103-7200', comarca: 'Brasília' },
    { nome: 'JECRIM Brasília', tipo: 'criminal', endereco: 'SGAN 909, Lote D — Asa Norte, Brasília', telefone: '(61) 3103-7300', comarca: 'Brasília' },
  ],
  ES: [
    { nome: 'JEC Vitória', tipo: 'misto', endereco: 'Rua Desembargador Augusto Botelho, s/n — Enseada do Suá, Vitória', telefone: '(27) 3334-2100', comarca: 'Vitória' },
  ],
  GO: [
    { nome: 'JEC Goiânia — Fórum Desembargador Alencastro Veiga', tipo: 'misto', endereco: 'Av. Assis Chateaubriand, s/n — Setor Oeste, Goiânia', telefone: '(62) 3236-5000', comarca: 'Goiânia' },
  ],
  MA: [
    { nome: 'JEC São Luís', tipo: 'misto', endereco: 'Av. Senador Vitorino Freire, s/n — Areinha, São Luís', telefone: '(98) 3198-4500', comarca: 'São Luís' },
  ],
  MG: [
    { nome: 'JEC Belo Horizonte — Fórum Lafayette', tipo: 'misto', endereco: 'Av. Augusto de Lima, 1.842 — Barro Preto, Belo Horizonte', telefone: '(31) 3247-8000', comarca: 'Belo Horizonte' },
    { nome: 'JEC Contagem', tipo: 'misto', endereco: 'Rua Portugal, 20 — Glória, Contagem', telefone: '(31) 3359-6000', comarca: 'Contagem' },
  ],
  MS: [
    { nome: 'JEC Campo Grande', tipo: 'misto', endereco: 'Parque dos Poderes, Bloco 13 — Campo Grande', telefone: '(67) 3314-1500', comarca: 'Campo Grande' },
  ],
  MT: [
    { nome: 'JEC Cuiabá', tipo: 'misto', endereco: 'Av. Hist. Rubens de Mendonça, s/n — CPA, Cuiabá', telefone: '(65) 3617-3200', comarca: 'Cuiabá' },
  ],
  PA: [
    { nome: 'JEC Belém', tipo: 'misto', endereco: 'Av. Augusto Montenegro, Km 8 — Coqueiro, Belém', telefone: '(91) 3205-3500', comarca: 'Belém' },
  ],
  PB: [
    { nome: 'JEC João Pessoa', tipo: 'misto', endereco: 'Praça João Pessoa, s/n — Centro, João Pessoa', telefone: '(83) 3216-1600', comarca: 'João Pessoa' },
  ],
  PE: [
    { nome: 'JEC Recife — Fórum dos Juizados Especiais', tipo: 'civel', endereco: 'Rua Desembargador Góes Cavalcanti, 600 — Derby, Recife', telefone: '(81) 3181-1700', comarca: 'Recife' },
    { nome: 'JECRIM Recife', tipo: 'criminal', endereco: 'Rua Desembargador Góes Cavalcanti, 600 — Derby, Recife', telefone: '(81) 3181-1800', comarca: 'Recife' },
  ],
  PI: [
    { nome: 'JEC Teresina', tipo: 'misto', endereco: 'Praça Desembargador Edgar Nogueira, s/n — Centro, Teresina', telefone: '(86) 3215-4500', comarca: 'Teresina' },
  ],
  PR: [
    { nome: 'JEC Curitiba — Fórum dos Juizados Especiais', tipo: 'misto', endereco: 'Av. Água Verde, 1.500 — Água Verde, Curitiba', telefone: '(41) 3200-2000', comarca: 'Curitiba' },
    { nome: 'JEC Londrina', tipo: 'misto', endereco: 'Rua Mato Grosso, 840 — Centro, Londrina', telefone: '(43) 3373-1600', comarca: 'Londrina' },
  ],
  RJ: [
    { nome: 'I JEC Cível Capital', tipo: 'civel', endereco: 'Av. Erasmo Braga, 115 — Centro, Rio de Janeiro', telefone: '(21) 3133-2000', comarca: 'Rio de Janeiro' },
    { nome: 'JECRIM Capital', tipo: 'criminal', endereco: 'Av. Erasmo Braga, 115 — Centro, Rio de Janeiro', telefone: '(21) 3133-2100', comarca: 'Rio de Janeiro' },
    { nome: 'JEC Niterói', tipo: 'misto', endereco: 'Rua Coronel Gomes Machado, 75 — Centro, Niterói', telefone: '(21) 2719-8500', comarca: 'Niterói' },
  ],
  RN: [
    { nome: 'JEC Natal', tipo: 'misto', endereco: 'Av. Hermes da Fonseca, s/n — Tirol, Natal', telefone: '(84) 3616-2400', comarca: 'Natal' },
  ],
  RO: [
    { nome: 'JEC Porto Velho', tipo: 'misto', endereco: 'Rua José Camacho, 585 — Olaria, Porto Velho', telefone: '(69) 3309-6100', comarca: 'Porto Velho' },
  ],
  RR: [
    { nome: 'JEC Boa Vista', tipo: 'misto', endereco: 'Praça do Centro Cívico, s/n — Centro, Boa Vista', telefone: '(95) 3621-3700', comarca: 'Boa Vista' },
  ],
  RS: [
    { nome: 'JEC Porto Alegre — Fórum Central', tipo: 'misto', endereco: 'Rua Márcio Veras Vidor, 10 — Praia de Belas, Porto Alegre', telefone: '(51) 3210-9000', comarca: 'Porto Alegre' },
    { nome: 'JEC Caxias do Sul', tipo: 'misto', endereco: 'Rua Alfredo Chaves, 1.333 — Exposição, Caxias do Sul', telefone: '(54) 3218-8200', comarca: 'Caxias do Sul' },
  ],
  SC: [
    { nome: 'JEC Florianópolis — Fórum Eduardo Luz', tipo: 'misto', endereco: 'Rua Álvaro Millen da Silveira, 208 — Centro, Florianópolis', telefone: '(48) 3287-2800', comarca: 'Florianópolis' },
  ],
  SE: [
    { nome: 'JEC Aracaju', tipo: 'misto', endereco: 'Praça Fausto Cardoso, s/n — Centro, Aracaju', telefone: '(79) 3226-3900', comarca: 'Aracaju' },
  ],
  SP: [
    { nome: '1º JEC Cível Central', tipo: 'civel', endereco: 'Praça João Mendes, s/n — Centro, São Paulo', telefone: '(11) 3257-2800', comarca: 'São Paulo' },
    { nome: 'JEC Criminal — Fórum Min. Mário Guimarães', tipo: 'criminal', endereco: 'Praça João Mendes, s/n — Centro, São Paulo', telefone: '(11) 3257-2900', comarca: 'São Paulo' },
    { nome: '2º JEC Cível Jabaquara', tipo: 'civel', endereco: 'Av. Jabaquara, 1744 — Jabaquara, São Paulo', telefone: '(11) 5012-3400', comarca: 'São Paulo' },
    { nome: 'JEC Campinas', tipo: 'misto', endereco: 'Av. Francisco Glicério, 1285 — Centro, Campinas', telefone: '(19) 3236-5700', comarca: 'Campinas' },
    { nome: 'JEC Guarulhos', tipo: 'misto', endereco: 'Rua Darcy Leme de Macedo, s/n — Gopouva, Guarulhos', telefone: '(11) 2475-4200', comarca: 'Guarulhos' },
  ],
  TO: [
    { nome: 'JEC Palmas', tipo: 'misto', endereco: 'Quadra 502 Sul, Av. Teotônio Segurado — Palmas', telefone: '(63) 3218-5600', comarca: 'Palmas' },
  ],
};

export const TIMELINE_CIVEL = [
  { label: 'Petição Inicial', days: 0, color: 'bg-primary' },
  { label: 'Audiência de Conciliação', days: 15, color: 'bg-amber-500' },
  { label: 'Julgamento', days: 45, color: 'bg-emerald-500' },
  { label: 'Sentença', days: 60, color: 'bg-primary' },
  { label: 'Recurso Inominado', days: 90, color: 'bg-destructive' },
];

export const TIMELINE_CRIMINAL = [
  { label: 'Queixa-Crime / Representação', days: 0, color: 'bg-primary' },
  { label: 'Audiência Preliminar', days: 30, color: 'bg-amber-500' },
  { label: 'Transação Penal', days: 45, color: 'bg-emerald-500' },
  { label: 'Sentença', days: 60, color: 'bg-primary' },
  { label: 'Execução Penal', days: 120, color: 'bg-destructive' },
];
