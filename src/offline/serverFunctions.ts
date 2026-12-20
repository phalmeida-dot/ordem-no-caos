/**
 * Funções que no ONC rodavam no servidor legado (Edge Functions).
 * Nenhuma delas é chamada em rede nesta edição. O motivo fica visível
 * para quem usa o app e para quem lê o código.
 */
export type ServerFunctionInfo = {
  name: string;
  reason: string;
};

export const SERVER_FUNCTIONS: ServerFunctionInfo[] = [
  { name: "admin-confirm-email", reason: "Confirma e-mail de outra conta. Exige servidor de autenticação." },
  { name: "admin-create-user", reason: "Cria usuário no servidor de autenticação." },
  { name: "admin-delete-user", reason: "Apaga usuário no servidor de autenticação." },
  { name: "admin-list-users", reason: "Lista usuários do projeto servidor legado. Não há diretório online." },
  { name: "agent-broker", reason: "Encaminha pedidos a um modelo de IA na nuvem (IA externa)." },
  { name: "ai-quota-status", reason: "Cota de IA cobrada no servidor." },
  { name: "ai-quota-topup", reason: "Recarga paga de cota de IA (Mercado Pago)." },
  { name: "allocate-stablecoins", reason: "Sugestão de stablecoins com dados de mercado externos." },
  { name: "alternar-favorito-processo", reason: "Favorito processual gravado no servidor, não no aparelho, na versão ONC." },
  { name: "analise-ia-processo", reason: "Análise de processo por modelo de IA na nuvem." },
  { name: "analyze-product", reason: "Lê foto de produto com IA e consulta fontes externas." },
  { name: "auto-search", reason: "Busca FIPE e preços de veículos em APIs externas." },
  { name: "calculate-allocation", reason: "Motor de alocação que consultava cotações e o servidor." },
  { name: "calcular-prazo-processual", reason: "Prazo forense com calendário e regras que viviam no servidor." },
  { name: "classify-daily-news", reason: "Classifica notícias com IA a partir de feeds da internet." },
  { name: "compare-taxes", reason: "Comparador tributário que chamava o modelo de IA na nuvem." },
  { name: "conselho-mestres", reason: "Conversa filosófica gerada por IA na nuvem." },
  { name: "consulta-processual-unificada", reason: "Consulta DataJud e tribunais. Só existe com internet e credenciais." },
  { name: "daily-liquidity-analysis", reason: "Análise diária de liquidez com cotações e IA externas." },
  { name: "daily-user-summary", reason: "Resumo diário gerado no servidor, inclusive para e-mail." },
  { name: "electronics-agent", reason: "Agente de eletrônicos com busca e IA externas." },
  { name: "enrich-cpf", reason: "Consulta CPF no Portal da Transparência. Não roda offline e não deve vazar consulta." },
  { name: "estimate-calories", reason: "Estimativa calórica por IA na nuvem." },
  { name: "estimate-price", reason: "Estimativa de preço por IA e fontes externas." },
  { name: "evaluate-signal-alerts", reason: "Avalia alertas de mercado com dados que não estão no aparelho." },
  { name: "forecast-stats", reason: "Estatística de previsão calculada sobre base central." },
  { name: "generate-article", reason: "Redige matéria com IA na nuvem." },
  { name: "generate-report", reason: "Gera relatório narrativo com IA na nuvem." },
  { name: "health-assistant", reason: "Assistente de saúde por IA na nuvem. Não é dispositivo médico." },
  { name: "ia-evaluator", reason: "Avaliador de sinais por IA na nuvem." },
  { name: "ir-assistant", reason: "Assistente de imposto de renda por IA na nuvem." },
  { name: "moto-search", reason: "Busca tabela FIPE de motos e completa com IA." },
  { name: "mp-create-preference", reason: "Abre checkout do Mercado Pago. Pagamento online foi removido." },
  { name: "mp-webhook", reason: "Webhook de pagamento. Não há servidor para receber aviso do Mercado Pago." },
  { name: "parse-bank-statement", reason: "Lê extrato bancário com IA na nuvem." },
  { name: "parse-card-invoice", reason: "Lê fatura de cartão com IA na nuvem." },
  { name: "process-email-queue", reason: "Fila de e-mail. Não há servidor de correio." },
  { name: "public-feed-proxy", reason: "Busca RSS, YouTube e redes. Exige internet de propósito." },
  { name: "review-petition", reason: "Revisa petição com IA na nuvem." },
  { name: "stablecoin-metrics", reason: "Métricas de stablecoin via CoinGecko e Alternative.me." },
  { name: "sync-fx-rate", reason: "Câmbio USD/BRL da AwesomeAPI." },
  { name: "sync-ipca", reason: "IPCA do IBGE/SIDRA e do Banco Central." },
  { name: "sync-salario-minimo", reason: "Salário mínimo buscado em fonte oficial online." },
  { name: "sync-tax-rates", reason: "Selic, CDI e Fed Funds buscados em APIs." },
  { name: "travel-agent", reason: "Agente de viagem com busca e IA externas." },
  { name: "verify-2fa-challenge", reason: "Desafio 2FA conferido no servidor." },
  { name: "wonc-ai-insight", reason: "Parecer de IA sobre processo administrativo." },
  { name: "wonc-dashboard-insight", reason: "Resumo de painel por IA na nuvem." },
  { name: "wonc-public-signature", reason: "Assinatura pública por link. O link dependia de servidor." },
  { name: "wonc-send-invite", reason: "Envia convite por e-mail. Não há correio." },
  { name: "wonc-send-signature", reason: "Envia pedido de assinatura por e-mail." },
  { name: "youtube-search", reason: "Pesquisa vídeos no YouTube." },
];

const byName = new Map<string, string>();
for (const item of SERVER_FUNCTIONS) {
  if (!byName.has(item.name)) byName.set(item.name, item.reason);
}

export function explainServerFunction(name: string): string {
  const reason = byName.get(name);
  if (reason) return `“${name}” não roda neste aparelho. ${reason}`;
  return `“${name}” era uma função de servidor e não tem equivalente offline.`;
}

export const SERVER_RPCS_NOT_PORTED = [
  "wonc_classify_object",
  "wonc_change_phase",
  "wonc_compute_retention",
  "wonc_archival_compliance_report",
  "wonc_legacy_pending_list",
  "wonc_legacy_approve",
  "wonc_legacy_reject",
  "wonc_advance_phases_batch",
  "wonc_batch_list",
  "wonc_batch_create",
  "wonc_batch_add_item",
  "wonc_batch_submit",
  "wonc_batch_approve",
  "wonc_batch_execute",
  "wonc_batch_cancel",
  "wonc_redeem_invites_for_current_user",
  "wonc_dispatch_signature_folder",
  "wonc_receive_tramitation",
] as const;
