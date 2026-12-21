import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, FileText, ArrowLeft, Shield, TrendingUp, Calculator, PiggyBank, ShoppingCart, BarChart3, Star, CheckCircle, XCircle, Minus, ShieldCheck, MessageCircle, Newspaper, ClipboardList, Plane, Car, Bike, Scale, Heart, Monitor, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ManualONC = () => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const navigate = useNavigate();

  const exportPDF = async () => {
    if (!contentRef.current) return;
    setExporting(true);
    try {
      const el = contentRef.current;
      const { default: html2canvas } = await import("html2canvas");
      const { default: jsPDF } = await import("jspdf");
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: "#0a0a0f", windowWidth: 800 });
      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgW = pdfW - 20;
      const imgH = (canvas.height * imgW) / canvas.width;
      let y = 10;
      let remaining = imgH;
      const pageH = pdfH - 20;
      pdf.addImage(imgData, "JPEG", 10, y, imgW, imgH);
      remaining -= pageH;
      while (remaining > 0) { pdf.addPage(); y = -(imgH - remaining) + 10; pdf.addImage(imgData, "JPEG", 10, y, imgW, imgH); remaining -= pageH; }
      pdf.save("Manual_Ordem_No_Caos.pdf");
    } catch (e) { console.error("PDF export error:", e); }
    setExporting(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border p-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate("/")}><ArrowLeft className="h-4 w-4 mr-2" /> Voltar</Button>
        <Button onClick={exportPDF} disabled={exporting} className="gap-2"><Download className="h-4 w-4" />{exporting ? "Gerando PDF..." : "Baixar PDF"}</Button>
      </div>

      <div ref={contentRef} className="max-w-[800px] mx-auto p-8 text-foreground" style={{ backgroundColor: "#0a0a0f", color: "#e4e4e7" }}>
        
        {/* COVER */}
        <div className="text-center py-12 border-b border-zinc-800 mb-10">
          <div className="text-6xl font-black tracking-tight mb-2" style={{ color: "#f59e0b" }}>ORDEM NO CAOS</div>
          <p className="text-xl text-zinc-400 mb-1">Inteligência Macro & Gestão de Patrimônio</p>
          <p className="text-sm text-zinc-500 mb-8">Manual Completo do Sistema — 2025/2026 (v5.1)</p>
          <div className="inline-block rounded-lg px-6 py-3 text-lg font-bold" style={{ backgroundColor: "#22c55e22", color: "#22c55e", border: "1px solid #22c55e44" }}>
            ✅ Acesso Completo — mediante aprovação do administrador
          </div>
        </div>

        {/* SEGURANÇA PRIMEIRO */}
        <Section title="🔒 Segurança de Alto Nível — Foco Principal" icon={<ShieldCheck className="h-5 w-5" style={{ color: "#22c55e" }} />}>
          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#22c55e11", border: "1px solid #22c55e33" }}>
            <p className="text-sm leading-relaxed">
              O <b>Ordem No Caos</b> foi construído com <b>segurança como princípio arquitetural imutável</b>. 
              Todos os dados financeiros dos usuários são protegidos por <b>Row Level Security (RLS)</b> — políticas 
              de segurança criptográficas definidas diretamente no banco de dados que <b>não podem ser alteradas 
              nem pelo administrador, nem pelo desenvolvedor</b>.
            </p>
          </div>
          <ul className="space-y-2 text-sm">
            <li>🔐 <b>Criptografia ponta a ponta</b> — dados em trânsito (HTTPS/TLS) e em repouso</li>
            <li>🛡️ <b>Isolamento absoluto</b> — cada usuário só acessa seus próprios dados (RLS imutável)</li>
            <li>🚫 <b>Admin SEM acesso</b> — o administrador NÃO pode ver transações, investimentos ou patrimônio de nenhum usuário</li>
            <li>🔑 <b>Autenticação 2FA (TOTP)</b> — proteção adicional opcional com Google Authenticator / Authy</li>
            <li>📜 <b>Código-fonte auditável</b> — as políticas de segurança estão expressas no código, verificáveis por qualquer auditor</li>
            <li>⚖️ <b>Decisão irreversível</b> — a arquitetura de segurança é imutável, não pode ser relaxada por decisão administrativa</li>
            <li>🔒 <b>Senhas criptografadas</b> com bcrypt — impossível recuperar senhas originais</li>
            <li>🔒 <b>100% Local-First</b> — dados em IndexedDB no aparelho, barreira de rede ativa e backup cifrado AES-256-GCM (.oncbackup)</li>
          </ul>
        </Section>

        {/* VISÃO GERAL */}
        <Section title="🌐 Visão Geral" icon={<FileText className="h-5 w-5" />}>
          <p>
            O <b>Ordem No Caos (ONC)</b> é uma plataforma completa de inteligência financeira que une 
            gestão patrimonial familiar, análise macro de mercados, simulações tributárias, sinais de 
            liquidez global, saúde integral, LegalTech e consultoria de eletrônicos — tudo em um único sistema. 
            Diferente dos apps tradicionais que focam apenas em controle de gastos, o ONC oferece uma visão <b>360° da saúde financeira e pessoal</b> do usuário.
          </p>
        </Section>

        {/* MÓDULOS */}
        <Section title="📦 Os 17 Módulos do ONC">
          <ModuleCard icon={<TrendingUp className="h-6 w-6" style={{ color: "#22c55e" }} />} name="1. Ordem Financeira" desc="Perfil familiar completo, transações, investimentos, dividendos, parcelamentos, patrimônio (bens), metas financeiras, faturas de cartão com IA e inflação sentida personalizada com preços de combustíveis ANP atualizados semanalmente." importance="Visão completa de todas as finanças em um só lugar." />
          <ModuleCard icon={<Calculator className="h-6 w-6" style={{ color: "#3b82f6" }} />} name="2. Tributos & Juros" desc="Taxas diárias atualizadas (Selic, CDI, IPCA, Fed Funds, Treasury 10Y, CPI-US), simulador IRPF/INSS 2026, Reforma Tributária 2026, todos os tributos BR (municipais, estaduais, federais) e EUA, com comparativo item a item." importance="Simulação tributária completa em tempo real." />
          <ModuleCard icon={<BarChart3 className="h-6 w-6" style={{ color: "#f59e0b" }} />} name="3. Sinais de Liquidez" desc="Pipeline diário automatizado com 20+ indicadores macro: GLS, BTC, DXY, VIX, MOVE, regimes, confidence score dinâmico, notícias classificadas por IA, alocador avançado Howell com histórico persistente, projeções BTC/GLS, axiomas de Zurique e backtest histórico." importance="Funcionalidade exclusiva — nenhum concorrente oferece isso para varejo." />
          <ModuleCard icon={<PiggyBank className="h-6 w-6" style={{ color: "#a855f7" }} />} name="4. Previdências" desc="Perfil previdenciário completo (RGPS, RPPS, RPC), simulação de aposentadoria e consulta de dados públicos via CPF." importance="Planejamento de longo prazo ausente nos concorrentes." />
          <ModuleCard icon={<ShoppingCart className="h-6 w-6" style={{ color: "#ec4899" }} />} name="5. Aquisições Racionais" desc="Análise de necessidade, financiamento vs. à vista, estimativa de impostos e recomendação com IA." importance="Evita compras por impulso." />
          <ModuleCard icon={<Shield className="h-6 w-6" style={{ color: "#06b6d4" }} />} name="6. Vault Seguro" desc="Cofre digital com criptografia AES-256 ponta a ponta no navegador. Senhas, documentos, notas e chaves criptográficas armazenadas com segurança absoluta." importance="Segurança de nível bancário acessível ao usuário comum." />
          <ModuleCard icon={<MessageCircle className="h-6 w-6" style={{ color: "#06b6d4" }} />} name="7. Fórum" desc="Espaço de discussão entre usuários aprovados, com tópicos fixados, moderação, real-time via WebSockets e regras de conduta." importance="Comunidade integrada para troca de conhecimento financeiro." />
          <ModuleCard icon={<Newspaper className="h-6 w-6" style={{ color: "#f97316" }} />} name="8. Matérias sob Demanda" desc="Pesquisa inteligente de vídeos do YouTube com geração de artigos jornalísticos via IA, histórico e exportação PDF." importance="Conteúdo financeiro personalizado sob demanda." />
          <ModuleCard icon={<ClipboardList className="h-6 w-6" style={{ color: "#d946ef" }} />} name="9. Organizador de Tarefas" desc="Gestão de demandas pessoais e profissionais com rascunhos, anexos, relatórios visuais, controle de status e priorização." importance="Produtividade integrada ao ecossistema financeiro." />
          <ModuleCard icon={<Plane className="h-6 w-6" style={{ color: "#0ea5e9" }} />} name="10. Viagens Inteligentes" desc="Busca de voos com preços simulados, hotéis com localização real em Google Maps, análise de segurança de destinos, modo Tour/Roteiro Multi-Cidades, pacotes IA com tiers (econômico/recomendado/premium), Radar Live de voos, Agente de Viagem IA com análise financeira personalizada e suporte a viagens de trabalho." importance="Planejamento de viagens com inteligência financeira — único no mercado." />
          <ModuleCard icon={<Car className="h-6 w-6" style={{ color: "#84cc16" }} />} name="11. Raio-X Automotivo PRO" desc="Tabela FIPE em tempo real, comparador técnico entre veículos, calculadora de custos anuais (IPVA, seguro, combustível com preços ANP semanais, manutenção), consumo estimado automaticamente por veículo selecionado, perfil automotivo e reviews de canais de autoridade." importance="Análise completa de TCO automotivo com dados FIPE e combustíveis atualizados." />
          <ModuleCard icon={<Bike className="h-6 w-6" style={{ color: "#14b8a6" }} />} name="12. Raio-X Motociclismo PRO" desc="FIPE de motos em tempo real, comparador de modelos, custos anuais de manutenção com combustível ANP atualizado, consumo estimado por modelo, perfil de piloto e reviews dos maiores canais brasileiros de motociclismo." importance="Único módulo do mercado focado em análise financeira de motos." />
          <ModuleCard icon={<Scale className="h-6 w-6" style={{ color: "#f43f5e" }} />} name="13. Lides & Processos PRO" desc="Ferramentas para simplificar documentos legais: árvore de prazos, 45+ templates, timeline e montador guiado." importance="Organização de processos e documentos legais — sempre recomendável consultar um advogado." />
          <ModuleCard icon={<Heart className="h-6 w-6" style={{ color: "#ef4444" }} />} name="14. Saúde & Qualidade de Vida" desc="9 sub-módulos: dashboard com IMC e streaks, nutrição com IA (estimativa calórica), exercícios físicos, tratamentos e medicamentos, perfil psicológico Big Five + MBTI + Eneagrama, espiritualidade, família & vínculos afetivos, metas de vida e assistente IA de saúde integrado." importance="Saúde integral conectada ao ecossistema financeiro — visão holística." />
          <ModuleCard icon={<Monitor className="h-6 w-6" style={{ color: "#8b5cf6" }} />} name="15. Eletrônicos & Informática PRO" desc="Hub inteligente de recomendações com IA: questionário de perfil, diretório de 22+ ferramentas de IA (ChatGPT, Claude, Grok, Cursor, Midjourney), campo customizável, busca de preços com score custo-benefício, frete por CEP, reviews YouTube e histórico persistente." importance="Consultoria de compras de tecnologia com inteligência artificial." />
          <ModuleCard icon={<BarChart3 className="h-6 w-6" style={{ color: "#eab308" }} />} name="16. Relatórios ONC" desc="Relatórios inteligentes com IA que podem cobrir um único módulo, múltiplos ou todos os 17 módulos simultaneamente. Histórico persistente com download PDF e opção de exclusão." importance="Visão consolidada de toda a plataforma em um único relatório." />
          <ModuleCard icon={<Newspaper className="h-6 w-6" style={{ color: "#06b6d4" }} />} name="17. News Flood" desc="Agregador público de notícias com 75+ fontes institucionais e sociais (RSS, YouTube, Reddit, Twitter/X, Instagram, TikTok, Threads). Feed em colunas por rede social, análise de sentimento via IA, fontes customizáveis pelo usuário, atualização automática a cada 5 segundos e 50 resultados mais recentes em ordem cronológica." importance="Inteligência de mercado em tempo real — único agregador multi-rede com sentimento IA." />
        </Section>

        {/* INTERCONEXÃO ENTRE MÓDULOS */}
        <Section title="🔗 Interconexão entre Módulos — Visão Sistêmica" icon={<Star className="h-5 w-5" style={{ color: "#a855f7" }} />}>
          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#a855f711", border: "1px solid #a855f733" }}>
            <p className="text-sm leading-relaxed">
              O diferencial arquitetural do ONC é que os <b style={{ color: "#a855f7" }}>17 módulos não operam de forma isolada</b>. 
              Eles compartilham dados, contextos e decisões — criando uma <b>inteligência cumulativa</b> onde cada módulo enriquece os demais. 
              Abaixo, as 25+ conexões ativas entre módulos:
            </p>
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>🏦 Núcleo Financeiro (Hub Central)</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { from: "Ordem Financeira", to: "Sinais de Liquidez", flow: "Patrimônio e carteira alimentam o Alocador Howell — a alocação sugerida reflete sua posição real" },
              { from: "Ordem Financeira", to: "Tributos & Juros", flow: "Renda familiar e investimentos alimentam simulações IRPF/INSS com valores reais" },
              { from: "Ordem Financeira", to: "Previdências", flow: "Renda mensal e regime de emprego alimentam projeções de aposentadoria RGPS/RPC" },
              { from: "Ordem Financeira", to: "Aquisições Racionais", flow: "Saúde financeira e metas influenciam a decisão racional de compra" },
              { from: "Ordem Financeira", to: "Relatórios ONC", flow: "Todos os dados financeiros são consolidados nos relatórios multi-módulo IA" },
              { from: "Inflação Sentida", to: "Combustíveis ANP", flow: "Preços de combustíveis (gasolina, etanol, diesel) atualizados semanalmente por estado via ANP" },
              { from: "Inflação Sentida", to: "Tributos & Juros", flow: "IPCA personalizado vs. oficial revela impacto tributário real por perfil de consumo" },
            ].map((c, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#22c55e22", color: "#22c55e" }}>{c.from}</span>
                <span className="text-zinc-500 shrink-0">→</span>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#3b82f622", color: "#3b82f6" }}>{c.to}</span>
                <span className="text-[10px] text-zinc-400 ml-1">{c.flow}</span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>🧠 Perfil Psicológico & Saúde (Inteligência Comportamental)</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { from: "Saúde (Big Five)", to: "Eletrônicos PRO", flow: "Perfil de personalidade influencia recomendações: alta Abertura = gaming/criatividade; alta Conscienciosidade = produtividade" },
              { from: "Saúde (Big Five)", to: "Aquisições Racionais", flow: "Neuroticismo alto sinaliza tendência a compras impulsivas — IA reforça racionalidade" },
              { from: "Saúde (Big Five)", to: "Viagens Inteligentes", flow: "Extroversão e Abertura influenciam sugestões de destinos e estilos de viagem" },
              { from: "Saúde (Nutrição)", to: "Relatórios ONC", flow: "Dados calóricos, exercícios e medicamentos integram relatório de bem-estar" },
              { from: "Saúde (Metas de Vida)", to: "Ordem Financeira", flow: "Metas de longo prazo (imóvel, aposentadoria) cruzam com planejamento financeiro" },
            ].map((c, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#ef444422", color: "#ef4444" }}>{c.from}</span>
                <span className="text-zinc-500 shrink-0">→</span>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#8b5cf622", color: "#8b5cf6" }}>{c.to}</span>
                <span className="text-[10px] text-zinc-400 ml-1">{c.flow}</span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>🚗 Bens & Patrimônio (Impacto Material)</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { from: "Raio-X Automotivo", to: "Tributos & Juros", flow: "IPVA, seguro e custos anuais (TCO) são simulados com dados FIPE reais" },
              { from: "Raio-X Automotivo", to: "Ordem Financeira", flow: "Valor FIPE do veículo entra na composição patrimonial do usuário" },
              { from: "Raio-X Automotivo", to: "Combustíveis ANP", flow: "Consumo estimado automaticamente por veículo selecionado (baseado no preço FIPE como proxy de categoria)" },
              { from: "Raio-X Motociclismo", to: "Tributos & Juros", flow: "Mesma lógica de TCO e IPVA aplicada a motos" },
              { from: "Raio-X Motociclismo", to: "Combustíveis ANP", flow: "Consumo estimado automaticamente por modelo de moto selecionado" },
              { from: "Viagens Inteligentes", to: "Ordem Financeira", flow: "Custo de viagem (voos + hotéis + pacotes) impacta orçamento familiar" },
              { from: "Eletrônicos PRO", to: "Aquisições Racionais", flow: "Score custo-benefício e frete por CEP alimentam decisão racional de compra" },
            ].map((c, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#84cc1622", color: "#84cc16" }}>{c.from}</span>
                <span className="text-zinc-500 shrink-0">→</span>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#f59e0b22", color: "#f59e0b" }}>{c.to}</span>
                <span className="text-[10px] text-zinc-400 ml-1">{c.flow}</span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>📊 Camada de Inteligência (IA Transversal)</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { from: "Relatórios ONC", to: "Todos os 17 módulos", flow: "Relatórios IA podem agregar dados de 1 módulo, vários ou todos os 17 simultaneamente" },
              { from: "Sinais de Liquidez", to: "Viagens Inteligentes", flow: "Regime macro e câmbio influenciam timing ideal para compra de passagens" },
              { from: "News Flood", to: "Sinais de Liquidez", flow: "75+ fontes com sentimento IA alimentam visão macro de mercado em tempo real" },
              { from: "Hub Personalizado", to: "Todos os módulos", flow: "Onboarding wizard + Quick Glance exibem resumo rápido (BTC, GLS, F&G, metas) e módulos favoritos" },
              { from: "Vault Seguro", to: "Auth (2FA)", flow: "Cofre exige re-verificação TOTP para desbloquear — segurança em camadas" },
              { from: "Household Profile", to: "Todos os módulos", flow: "Perfil familiar (renda, membros, país) é compartilhado como contexto base" },
              { from: "Lides & Processos", to: "Organizador de Tarefas", flow: "Prazos legais e documentos podem ser rastreados como demandas no organizador" },
              { from: "Fórum", to: "Comunidade", flow: "Discussões alimentam knowledge base coletiva entre usuários aprovados" },
            ].map((c, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#06b6d422", color: "#06b6d4" }}>{c.from}</span>
                <span className="text-zinc-500 shrink-0">→</span>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#d946ef22", color: "#d946ef" }}>{c.to}</span>
                <span className="text-[10px] text-zinc-400 ml-1">{c.flow}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg p-4" style={{ backgroundColor: "#a855f711", border: "1px solid #a855f733" }}>
            <p className="text-xs leading-relaxed" style={{ color: "#c084fc" }}>
              <b>🔮 Efeito rede interno:</b> Quanto mais módulos o usuário utiliza, mais precisa se torna a inteligência do sistema. 
              Um usuário que preenche Ordem Financeira + Saúde + Perfil Automotivo recebe recomendações de compra, alocação e 
              viagem muito mais precisas do que quem utiliza apenas um módulo isolado. Esse é o <b>fosso competitivo real</b> — 
              concorrentes que focam em uma única vertical jamais conseguem replicar essa inteligência cumulativa.
            </p>
          </div>
        </Section>

        {/* COMPARATIVO UNIFICADO */}
        <Section title="📊 Comparativo Completo — ONC vs Mercado">
          <p className="text-xs text-zinc-400 mb-4">
            Poucas plataformas no mundo combinam gestão patrimonial, indicadores de liquidez global, saúde integral e análise de BTC em um único sistema.
            A maioria cobra valores altíssimos e foca em apenas uma área.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse" style={{ borderColor: "#27272a" }}>
              <thead>
                <tr style={{ backgroundColor: "#18181b" }}>
                  <Th>Funcionalidade</Th>
                  <Th highlight>ONC<br /><span className="text-xs font-normal" style={{ color: "#22c55e" }}>Acesso Completo</span></Th>
                  <Th>Concorrente 1<br /><span className="text-xs font-normal text-zinc-400">R$ 24-45/mês</span></Th>
                  <Th>Concorrente 2<br /><span className="text-xs font-normal text-zinc-400">R$ 26-39/mês</span></Th>
                  <Th>Concorrente 3<br /><span className="text-xs font-normal text-zinc-400">US$ 39-999/mês</span></Th>
                  <Th>Concorrente 4<br /><span className="text-xs font-normal text-zinc-400">US$ 15-60/mês</span></Th>
                </tr>
              </thead>
              <tbody>
                <SectionRow label="FINANÇAS PESSOAIS & PATRIMÔNIO" />
                <CompRow label="Controle de gastos/receitas" onc={true} c1={true} c2={false} c3={false} c4={false} />
                <CompRow label="Investimentos e carteira" onc={true} c1={false} c2={true} c3={"partial"} c4={false} />
                <CompRow label="Dividendos e proventos" onc={true} c1={false} c2={true} c3={false} c4={false} />
                <CompRow label="Previdência / aposentadoria" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Decisão racional de compra" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Relatórios multi-módulo com IA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Comparativo tributário BR × EUA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Simulação de impostos por item" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Fórum de discussão integrado" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Matérias sob demanda com IA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Organizador de tarefas" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Vault seguro (AES-256)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Inflação pessoal sentida + combustíveis ANP" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Faturas cartão com OCR/IA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="SAÚDE & QUALIDADE DE VIDA" />
                <CompRow label="Dashboard saúde + IMC + streaks" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Nutrição com estimativa calórica IA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Perfil psicológico (Big Five + MBTI)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Tratamentos e medicamentos" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Assistente IA de saúde" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="ELETRÔNICOS & INFORMÁTICA" />
                <CompRow label="Recomendações IA de eletrônicos" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Diretório 22+ ferramentas IA" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Busca preços + score custo-benefício" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="VIAGENS INTELIGENTES" />
                <CompRow label="Busca de voos + preços" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Hotéis com Google Maps" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Tour/Roteiro Multi-Cidades" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Agente IA de Viagem" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Radar Live de voos" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="RAIO-X AUTOMOTIVO & MOTOCICLISMO" />
                <CompRow label="Tabela FIPE em tempo real" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Comparador técnico veículos" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Calculadora custos anuais (TCO) + combustível ANP" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="FIPE motos + comparador + consumo estimado" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="DOCUMENTOS E PROCESSOS PESSOAIS" />
                <CompRow label="Organização de documentos legais" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Templates para simplificação" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Timeline de prazos" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Montador guiado" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="LIQUIDEZ GLOBAL & BTC ANALYTICS" />
                <CompRow label="Índice de Liquidez Global (GLS)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="BTC × GLS correlação diária" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Backtest BTC × Liquidez (2010+)" onc={true} c1={false} c2={false} c3={"partial"} c4={false} />
                <CompRow label="Pipeline automático diário" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="20+ indicadores macro integrados" onc={true} c1={false} c2={false} c3={"partial"} c4={true} />
                <CompRow label="Confidence score dinâmico (IA)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Alocador Howell + histórico" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Notícias classificadas por IA" onc={true} c1={false} c2={false} c3={"partial"} c4={false} />
                <SectionRow label="SEGURANÇA & PRIVACIDADE" />
                <CompRow label="Segurança imutável (RLS)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Admin SEM acesso a dados" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="2FA (TOTP)" onc={true} c1={"partial"} c2={false} c3={false} c4={false} />
                <CompRow label="Cofre criptografado (AES-256)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Acesso completo gratuito" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="NEWS & AGREGADOR DE CONTEÚDO" />
                <CompRow label="Agregador 75+ fontes multi-rede" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Sentimento IA por notícia" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Fontes customizáveis pelo usuário" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <SectionRow label="UX INTELIGENTE" />
                <CompRow label="Hub personalizado (onboarding + favoritos)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Resumo rápido (BTC, GLS, F&G, metas)" onc={true} c1={false} c2={false} c3={false} c4={false} />
                <CompRow label="Tooltips contextuais em indicadores" onc={true} c1={false} c2={false} c3={false} c4={false} />
              </tbody>
            </table>
          </div>
          <div className="mt-4 rounded-lg p-3" style={{ backgroundColor: "#22c55e11", border: "1px solid #22c55e33" }}>
            <p className="text-xs" style={{ color: "#22c55e" }}>
              <b>💡 Conclusão:</b> Para ter algo próximo ao ONC, seria necessário combinar múltiplos concorrentes = <b>mais de R$ 600/mês</b>, usando 5+ apps diferentes, sem integração e sem a segurança de alto nível do ONC. O ONC entrega tudo isso <b>gratuitamente para usuários aprovados</b>.
            </p>
          </div>
        </Section>

        {/* QUEM O ONC AJUDA */}
        <Section title="👥 Quem o ONC Ajuda — Por Fase da Vida" icon={<Users className="h-5 w-5" style={{ color: "#a855f7" }} />}>
          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#a855f711", border: "1px solid #a855f733" }}>
            <p className="text-sm leading-relaxed">
              O ONC é um <b style={{ color: "#a855f7" }}>sistema longitudinal</b> — acompanha o usuário por décadas,
              acumulando dados e gerando inteligência cada vez mais precisa conforme a vida evolui.
            </p>
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#3b82f6" }}>🎓 Jovens (18–25 anos) — Formação de Hábitos Financeiros</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { mod: "Ordem Financeira", desc: "Primeiro controle de gastos com categorização automática e visão patrimonial" },
              { mod: "Simulador IRPF", desc: "Entender deduções e alíquotas antes da primeira declaração de imposto de renda" },
              { mod: "Aquisições Racionais", desc: "IA questiona a necessidade real antes de cada compra — combate ao consumismo" },
              { mod: "Big Five + MBTI", desc: "Autoconhecimento psicológico para orientação de carreira e tomada de decisão" },
              { mod: "Eletrônicos PRO", desc: "Melhor custo-benefício para montar o primeiro setup de trabalho/estudo" },
              { mod: "News Flood", desc: "Alfabetização financeira e macro via 75+ fontes curadas com sentimento IA" },
            ].map((item, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#3b82f622", color: "#3b82f6" }}>{item.mod}</span>
                <span className="text-[10px] text-zinc-400">{item.desc}</span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#f59e0b" }}>💼 Adultos (25–59 anos) — Construção Patrimonial e Gestão Familiar</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { mod: "Sinais de Liquidez", desc: "Alocação Howell com portfólio real — timing de investimentos baseado em liquidez global" },
              { mod: "Inflação Sentida", desc: "IPCA personalizado por perfil de consumo vs. inflação oficial — visão real do poder de compra" },
              { mod: "Previdência", desc: "Simulação INSS/RPPS/RPC com renda real — planejamento de aposentadoria preciso" },
              { mod: "Lides & Processos", desc: "Templates JEC para disputas comuns (consumo, vizinhança, contratos) — organização de documentos" },
              { mod: "Raio-X Automotivo", desc: "TCO real com combustível ANP atualizado semanalmente — decisão racional de compra de veículo" },
              { mod: "Viagens IA", desc: "Agente financeiro analisa impacto da viagem no orçamento familiar antes de comprar" },
              { mod: "Saúde 360", desc: "Nutrição, exercícios, tratamentos e Big Five integrados — prevenção e qualidade de vida" },
              { mod: "Vault Seguro", desc: "Cofre AES-256 para documentos, senhas e chaves da família — segurança de nível bancário" },
            ].map((item, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#f59e0b22", color: "#f59e0b" }}>{item.mod}</span>
                <span className="text-[10px] text-zinc-400">{item.desc}</span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#22c55e" }}>🌿 Seniores (60+ anos) — Preservação e Qualidade de Vida</h3>
          <div className="space-y-1.5 mb-6">
            {[
              { mod: "Medicamentos", desc: "Alertas de horário, controle de estoque e validade — nunca mais esquecer uma dose" },
              { mod: "Nutrição IA", desc: "Controle calórico adaptado a restrições alimentares e condições de saúde" },
              { mod: "Tratamentos", desc: "Histórico completo de consultas, exames e procedimentos médicos em um só lugar" },
              { mod: "Previdência", desc: "Simulação de regras de transição INSS — entender exatamente quando e quanto receber" },
              { mod: "Família & Vínculos", desc: "Registro de contatos familiares, aniversários e metas de convivência afetiva" },
              { mod: "Espiritualidade", desc: "Registro de práticas espirituais, meditação e bem-estar emocional" },
            ].map((item, i) => (
              <div key={i} className="rounded-lg p-2.5 flex items-start gap-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "#22c55e22", color: "#22c55e" }}>{item.mod}</span>
                <span className="text-[10px] text-zinc-400">{item.desc}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg p-4" style={{ backgroundColor: "#a855f711", border: "1px solid #a855f733" }}>
            <p className="text-xs leading-relaxed" style={{ color: "#c084fc" }}>
              <b>🔮 Continuidade longitudinal:</b> Um jovem que começa aos 20 anos controlando gastos terá, aos 40, 
              um histórico financeiro completo que alimenta simulações de aposentadoria precisas. Aos 65, o mesmo sistema 
              gerencia medicamentos, nutrição e patrimônio — <b>décadas de dados integrados em uma única plataforma</b>. 
              Esse é o verdadeiro diferencial: não é apenas um app, é um <b>companheiro de vida digital</b>.
            </p>
          </div>
        </Section>

        {/* ACESSO */}
        <Section title="✅ Acesso Completo">
          <div className="rounded-lg p-6 text-center space-y-4" style={{ backgroundColor: "#22c55e15", border: "2px solid #22c55e" }}>
            <span className="text-3xl font-black" style={{ color: "#22c55e" }}>Acesso Completo — Gratuito</span>
            <p className="text-sm text-zinc-400">
              Após o cadastro, o administrador aprova o acesso completo ao sistema.
            </p>
            <p className="text-xs text-zinc-500">
              Todos os módulos, funcionalidades e relatórios ficam disponíveis para usuários aprovados.
            </p>
          </div>
        </Section>

        {/* POSSIBILIDADES */}
        <Section title="🚀 O Que o Usuário Pode Fazer">
          <div className="space-y-3 text-sm">
            <Possibility title="Dados 100% privados e criptografados" desc="Seus dados financeiros são protegidos por segurança de alto nível imutável. Nem o administrador do sistema pode acessá-los." />
            <Possibility title="Controlar toda a vida financeira familiar" desc="Cadastre membros, acompanhe receitas/despesas por pessoa, gerencie investimentos e bens em um só painel." />
            <Possibility title="Receber sinais de mercado diariamente" desc="Resumo automático: BTC, ouro, dólar, VIX, liquidez global e regime de risco — com recomendação de alocação e histórico." />
            <Possibility title="Simular impostos antes de decidir" desc="Calcule IRPF, INSS e todos os tributos em diferentes regimes. Compare carga tributária entre Brasil e EUA item a item." />
            <Possibility title="Gerar relatórios multi-módulo com IA" desc="Relatórios que cobrem um único módulo, vários ou todos os 17 módulos com análise personalizada. Salve e baixe PDFs." />
            <Possibility title="Monitorar saúde integral" desc="Registre nutrição, exercícios, tratamentos, perfil psicológico e converse com o assistente IA de saúde." />
            <Possibility title="Acompanhar notícias em tempo real" desc="News Flood: 75+ fontes em colunas por rede social, sentimento IA, fontes customizáveis e atualização automática." />
            <Possibility title="Personalizar seu Hub" desc="Onboarding wizard para selecionar módulos favoritos + resumo rápido com BTC, GLS, Fear & Greed e metas financeiras." />
            <Possibility title="Consultoria de compras de eletrônicos" desc="Receba recomendações IA personalizadas de eletrônicos, eletrodomésticos e ferramentas de IA com preços e reviews." />
            <Possibility title="Planejar viagens com inteligência financeira" desc="Busque voos, hotéis, monte roteiros multi-cidades e receba análise financeira completa do Agente IA." />
            <Possibility title="Organizar documentos e processos pessoais" desc="Use templates, timelines e montador guiado para simplificar a organização de documentos legais (consulta a advogado sempre recomendável)." />
            <Possibility title="Armazenar dados sensíveis com segurança" desc="Use o Vault Seguro com criptografia AES-256 para guardar senhas, documentos e chaves criptográficas." />
            <Possibility title="Analisar veículos com dados FIPE + combustível atualizado" desc="Compare carros e motos com tabela FIPE em tempo real, consumo estimado por veículo, calculadora TCO com preços ANP semanais e reviews de canais especializados." />
          </div>
        </Section>

        {/* ANÁLISE TÉCNICA */}
        <Section title="🔬 Análise Técnica — Escopo do Sistema">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse" style={{ borderColor: "#27272a" }}>
              <thead><tr style={{ backgroundColor: "#18181b" }}><Th>Dimensão</Th><Th>Valor</Th></tr></thead>
              <tbody>
                {[
                  ["Tabelas com RLS (segurança)", "50+"],
                  ["Edge Functions (backend)", "25"],
                  ["Migrações de banco", "50+"],
                  ["Componentes React", "140+"],
                  ["Páginas/rotas", "40+"],
                  ["Hooks customizados", "28+"],
                  ["Idiomas nativos", "7 (PT/EN/ES/FR/IT/ZH/JA)"],
                  ["Módulos funcionais", "17 (todos ativos)"],
                  ["Interconexões entre módulos", "25+ fluxos de dados cruzados"],
                  ["PWA instalável", "Android/iOS/Desktop"],
                  ["Real-time", "Fórum (Websockets) + News Flood (auto-refresh 5s)"],
                  ["IA Generativa", "Gemini + GPT (artigos, classificação, alocação, agente viagem, revisão petições, saúde, eletrônicos, relatórios, sentimento de notícias)"],
                  ["Automação (pg_cron)", "Pipeline diário de sinais + sync salário mínimo"],
                  ["Linhas de código estimadas", "~50.000+"],
                  ["Integrações externas", "Google Maps, YouTube, FIPE, Yahoo Finance, ViaCEP, Mercado Livre, Amazon, ANP (combustíveis), IA multi-modelo"],
                  ["Documentos e Processos", "Organização, templates, timeline"],
                  ["HealthTech", "9 sub-módulos, Big Five, nutrição IA, medicamentos"],
                  ["News Aggregator", "75+ fontes (RSS, YouTube, Reddit, Twitter/X, Instagram, TikTok, Threads)"],
                  ["UX Inteligente", "Onboarding wizard, Hub personalizado, Quick Glance, tooltips contextuais, abas agrupadas"],
                ].map(([dim, val], i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1e1e24" }}>
                    <td className="p-2 text-xs text-zinc-300">{dim}</td>
                    <td className="p-2 text-xs font-mono" style={{ color: "#f59e0b" }}>{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* COMPARATIVO NACIONAIS */}
        <Section title="🇧🇷 Comparativo Detalhado — Concorrentes Nacionais">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse" style={{ borderColor: "#27272a" }}>
              <thead>
                <tr style={{ backgroundColor: "#18181b" }}>
                  <Th>Feature</Th>
                  <Th highlight>ONC</Th>
                  <Th>Mobills<br/><span className="text-zinc-500">R$24,90</span></Th>
                  <Th>Organizze<br/><span className="text-zinc-500">R$24,90</span></Th>
                  <Th>Kinvo<br/><span className="text-zinc-500">R$39,90</span></Th>
                  <Th>GuiaBolso</Th>
                  <Th>Gorila<br/><span className="text-zinc-500">R$39,90</span></Th>
                </tr>
              </thead>
              <tbody>
                <CompRow7 label="Finanças pessoais/familiares" onc={true} v={[true, true, false, true, false]} />
                <CompRow7 label="Membros familiares com perfil" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Investimentos + dividendos" onc={true} v={[false, false, true, false, true]} />
                <CompRow7 label="Simulador IRPF/INSS progressivo" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Reforma Tributária 2026" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Comparador fiscal BR×US" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Indicadores macro (20+)" onc={true} v={[false, false, false, false, "partial"]} />
                <CompRow7 label="Sinal BTC + regime liquidez" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Alocador Howell + histórico" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Previdência INSS/RPPS/RPC" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="IA generativa (artigos, relatórios)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Relatórios multi-módulo" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Fórum integrado com real-time" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Vault seguro (AES-256)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Viagens + Agente IA + Tour" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Raio-X Automotivo (FIPE + TCO)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Raio-X Motociclismo PRO" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="LegalTech (JEC + petições)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Saúde integral (9 sub-módulos)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Eletrônicos & IA PRO" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Inflação sentida + combustíveis ANP" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Faturas cartão com IA" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="News Flood (75+ fontes + sentimento IA)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Hub personalizado + onboarding" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="7 idiomas nativos" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="PWA instalável" onc={true} v={[true, false, true, true, false]} />
                <CompRow7 label="Sem paywall obrigatório" onc={true} v={[false, false, false, false, false]} />
              </tbody>
            </table>
          </div>
        </Section>

        {/* COMPARATIVO INTERNACIONAIS */}
        <Section title="🌍 Comparativo — Concorrentes Internacionais">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse" style={{ borderColor: "#27272a" }}>
              <thead>
                <tr style={{ backgroundColor: "#18181b" }}>
                  <Th>Feature</Th>
                  <Th highlight>ONC</Th>
                  <Th>YNAB<br/><span className="text-zinc-500">US$14,99</span></Th>
                  <Th>Personal Capital</Th>
                  <Th>Wealthfront</Th>
                  <Th>CoinStats<br/><span className="text-zinc-500">US$9,99</span></Th>
                  <Th>TradingView<br/><span className="text-zinc-500">US$14,95</span></Th>
                </tr>
              </thead>
              <tbody>
                <CompRow7 label="Finanças pessoais" onc={true} v={[true, true, false, false, false]} />
                <CompRow7 label="Investimentos tracking" onc={true} v={[false, true, true, true, false]} />
                <CompRow7 label="Macro indicators (20+)" onc={true} v={[false, false, false, "partial", true]} />
                <CompRow7 label="BTC signal + regime" onc={true} v={[false, false, false, "partial", "partial"]} />
                <CompRow7 label="Howell-style allocator + history" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Tax simulator (multi-country)" onc={true} v={[false, false, true, false, false]} />
                <CompRow7 label="Multi-module AI reports" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Health & wellness (9 modules)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Electronics AI advisor" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="AI Travel Agent + Tour mode" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="FIPE vehicle analysis (TCO)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="LegalTech (JEC + petitions)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Encrypted vault (AES-256)" onc={true} v={[false, false, false, false, false]} />
                <CompRow7 label="Community forum" onc={true} v={[false, false, false, true, true]} />
                <CompRow7 label="Multi-language (7)" onc={true} v={[false, false, false, true, true]} />
                <CompRow7 label="No mandatory payment" onc={true} v={[false, false, false, false, "partial"]} />
              </tbody>
            </table>
          </div>
        </Section>

        {/* ESTIMATIVA DE PREÇO */}
        <Section title="💰 Estimativa de Valor — Se Fosse Pago">
          <p className="text-xs text-zinc-400 mb-4">
            Baseado na precificação de concorrentes diretos, valor funcional por módulo e mercado-alvo Brasil + internacional.
          </p>
          
          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>Valor por módulo (estimativa mensal):</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm border-collapse" style={{ borderColor: "#27272a" }}>
              <thead><tr style={{ backgroundColor: "#18181b" }}><Th>Módulo</Th><Th>Valor/mês</Th></tr></thead>
              <tbody>
                {[
                  ["Ordem Financeira (completo + faturas IA + combustíveis ANP)", "R$ 30"],
                  ["Tributos & Juros (BR+US + Reforma 2026)", "R$ 20"],
                  ["Sinais de Liquidez (20+ indicadores + IA + Howell + histórico)", "R$ 45"],
                  ["Previdências", "R$ 10"],
                  ["Aquisições Racionais", "R$ 5"],
                  ["Vault Seguro (AES-256)", "R$ 10"],
                  ["Relatórios Multi-Módulo + IA", "R$ 15"],
                  ["Fórum + Real-time", "R$ 5"],
                  ["Matérias sob Demanda (IA)", "R$ 10"],
                  ["Organizador de Tarefas", "R$ 5"],
                  ["Viagens Inteligentes (Agente IA + Tour + Radar)", "R$ 25"],
                  ["Raio-X Automotivo PRO (FIPE + TCO + consumo estimado)", "R$ 10"],
                  ["Raio-X Motociclismo PRO", "R$ 8"],
                  ["Lides & Processos PRO (LegalTech)", "R$ 15"],
                  ["Saúde & Qualidade de Vida (9 sub-módulos + IA)", "R$ 20"],
                  ["Eletrônicos & Informática PRO (IA + 22 ferramentas)", "R$ 12"],
                  ["News Flood (75+ fontes + sentimento IA + customização)", "R$ 15"],
                ].map(([mod, val], i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1e1e24" }}>
                    <td className="p-2 text-xs text-zinc-300">{mod}</td>
                    <td className="p-2 text-xs font-mono" style={{ color: "#22c55e" }}>{val}</td>
                  </tr>
                ))}
                <tr style={{ backgroundColor: "#f59e0b11", borderTop: "2px solid #f59e0b44" }}>
                  <td className="p-2 text-xs font-bold" style={{ color: "#f59e0b" }}>Soma total</td>
                  <td className="p-2 text-xs font-bold font-mono" style={{ color: "#f59e0b" }}>R$ 260/mês</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>Tiers sugeridos (se fosse comercializado):</h3>
          <div className="space-y-3 mb-6">
            <PriceCard name="Básico — Finanças + Tributos + Tarefas" price="R$ 39,90/mês" features="Ordem Financeira, Tributos & Juros, Organizador de Tarefas" />
            <PriceCard name="Pro — + Sinais + Previdência + IA + Vault + Saúde" price="R$ 79,90/mês" features="Tudo do Básico + Sinais de Liquidez + Previdência + Vault + Relatórios IA + Saúde" />
            <PriceCard name="Premium — Acesso Completo" price="R$ 149,90/mês" features="Todos os 16 módulos + Viagens IA + LegalTech + Eletrônicos + Fórum + IA ilimitada" highlight />
            <PriceCard name="Anual Premium" price="R$ 119,90/mês (R$ 1.439/ano)" features="20% de desconto — todos os 16 módulos ativos" />
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>Preço em dólar (mercado internacional):</h3>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[["Basic", "$7.99/mo"], ["Pro", "$15.99/mo"], ["Premium", "$24.99/mo"], ["Annual", "$19.99/mo"]].map(([name, price], i) => (
              <div key={i} className="rounded-lg p-3 text-center" style={{ backgroundColor: "#18181b", border: "1px solid #27272a" }}>
                <p className="text-xs text-zinc-400">{name}</p>
                <p className="font-mono font-bold text-sm" style={{ color: "#f59e0b" }}>{price}</p>
              </div>
            ))}
          </div>

          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#22c55e11", border: "1px solid #22c55e33" }}>
            <p className="text-xs" style={{ color: "#22c55e" }}>
              <b>💰 Preço real praticado pelo ONC:</b> <b>R$ 50/mês</b> ou <b>R$ 500/ano</b> (≈ R$ 41,67/mês — economiza R$ 100/ano).
              Inclui acesso completo a todos os 18 módulos + cota mensal de <b>R$ 50 em uso de IA</b> (top-up de R$ 50 = R$ 100 extras quando necessário).
              Administrador tem IA ilimitada.
            </p>
          </div>
          <div className="rounded-lg p-4" style={{ backgroundColor: "#f59e0b11", border: "1px solid #f59e0b33" }}>
            <p className="text-xs" style={{ color: "#f59e0b" }}>
              <b>💡 Comparativo de mercado:</b> O ONC entrega R$ 260/mês em valor funcional por apenas R$ 50/mês.
              Para replicar o mesmo escopo usando concorrentes separados (Kinvo + TradingView + YNAB + ChatGPT + Kayak + 1Password + JusBrasil + MyFitnessPal + Feedly),
              o custo combinado seria de <b>mais de R$ 700/mês</b>, usando 8+ apps sem integração.
            </p>
          </div>
        </Section>

        {/* COMPLEXIDADE */}
        <Section title="⚙️ Complexidade de Desenvolvimento">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse" style={{ borderColor: "#27272a" }}>
              <thead><tr style={{ backgroundColor: "#18181b" }}><Th>Métrica</Th><Th>Estimativa</Th></tr></thead>
              <tbody>
                {[
                  ["Linhas de código (frontend)", "~40.000+"],
                  ["Linhas de código (backend/SQL/functions)", "~10.000+"],
                  ["Edge Functions (25 × ~150 linhas)", "~3.750"],
                  ["Total de linhas estimado", "~50.000+"],
                  ["Tempo de desenvolvimento equivalente", "12-16 meses, equipe de 5-7 full-stack"],
                  ["Custo de dev (mercado BR)", "R$ 700.000 – R$ 1.000.000"],
                  ["Custo de dev (mercado US)", "US$ 250.000 – US$ 400.000"],
                  
                ].map(([met, est], i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1e1e24" }}>
                    <td className="p-2 text-xs text-zinc-300">{met}</td>
                    <td className="p-2 text-xs font-mono" style={{ color: "#22c55e" }}>{est}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* POSICIONAMENTO */}
        <Section title="🏆 Posicionamento Único (Moat Competitivo)">
          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#f59e0b11", border: "1px solid #f59e0b33" }}>
            <p className="text-sm leading-relaxed" style={{ color: "#fafafa" }}>
              O ONC é a <b style={{ color: "#f59e0b" }}>única plataforma no mundo</b> que integra simultaneamente:
            </p>
          </div>
          <div className="space-y-2">
            {[
              "Micro-finanças familiares (receitas, despesas, patrimônio, membros, faturas IA, inflação sentida + combustíveis ANP)",
              "Macro-inteligência de liquidez global (20+ indicadores + IA + regime + Howell + histórico persistente)",
              "Simulação tributária multi-país (BR 2026 + Reforma Tributária + US)",
              "IA generativa integrada (artigos, classificação, relatórios multi-módulo, agente de viagem, revisão de petições, saúde, eletrônicos, sentimento de notícias)",
              "Previdência completa (INSS/RPPS/RPC)",
              "Cofre digital criptografado (AES-256 client-side)",
              "Viagens inteligentes (voos + hotéis + tour multi-cidades + radar + agente IA)",
              "Raio-X Automotivo & Motociclismo (FIPE + comparador + TCO + consumo estimado + combustível ANP semanal)",
              "Organização de documentos e processos pessoais (templates + timeline)",
              "Saúde integral (9 sub-módulos: nutrição IA, Big Five, exercícios, medicamentos, espiritualidade, família)",
              "Eletrônicos & Informática PRO (22+ ferramentas IA catalogadas + recomendações personalizadas)",
              "News Flood — agregador multi-rede (75+ fontes, sentimento IA, RSS/YouTube/Reddit/X/Instagram/TikTok/Threads)",
              "Hub personalizado (onboarding wizard + Quick Glance + abas agrupadas + tooltips contextuais)",
              "Comunidade integrada (fórum real-time)",
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg p-2" style={{ backgroundColor: "#18181b" }}>
                <span style={{ color: "#f59e0b" }} className="font-bold text-sm">{i + 1}.</span>
                <span className="text-xs text-zinc-300">{item}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400 mt-4">
            Nenhum concorrente nacional ou internacional combina esses 14 pilares. O mais próximo seria usar 
            <b> Kinvo + TradingView + YNAB + ChatGPT + Kayak + 1Password + JusBrasil + MyFitnessPal + Feedly</b> separadamente (~R$ 700/mês combinado).
          </p>
        </Section>

        {/* HISTÓRIA */}
        <Section title="🧠 A História — AI-Augmented Solo Founder" icon={<Star className="h-5 w-5" style={{ color: "#f59e0b" }} />}>
          <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: "#f59e0b11", border: "1px solid #f59e0b33" }}>
            <p className="text-sm leading-relaxed">
              O <b>Ordem No Caos</b> foi inteiramente concebido, projetado e construído por <b>uma única pessoa</b>, 
              utilizando inteligência artificial como mediadora e executora de código. Este é um caso real do paradigma 
              <b style={{ color: "#f59e0b" }}> "AI-Augmented Solo Founder"</b> — uma nova forma de criar produtos digitais 
              onde o fundador atua como arquiteto de produto e a IA como equipe de desenvolvimento.
            </p>
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>O que o fundador definiu (humano):</h3>
          <ul className="space-y-1 text-xs text-zinc-300 mb-4">
            <li>🎯 Arquitetura de 17 módulos e suas 25+ interconexões</li>
            <li>📐 Modelos financeiros: Alocador Howell, Índice GLS, regimes de liquidez, axiomas de Zurique</li>
            <li>🔒 Decisões de segurança: RLS imutável, admin sem acesso a dados, Vault AES-256</li>
            <li>📊 Lógica tributária completa: IRPF, INSS, Reforma 2026, comparativo BR×EUA</li>
            <li>🧮 Pipeline de sinais: 20+ indicadores, confidence score dinâmico, classificação IA</li>
            <li>✈️ Sistema de viagens: tours multi-cidades, agente IA financeiro, radar live</li>
            <li>⚖️ Documentos e processos: organização, templates e timeline</li>
            <li>❤️ Saúde integral: 9 sub-módulos de bem-estar com assistente IA</li>
            <li>💻 Eletrônicos: diretório de 22+ ferramentas IA, análise de perfil, recomendações</li>
            <li>📰 News Flood: agregador multi-rede com 75+ fontes e sentimento IA</li>
            <li>🏠 Hub inteligente: onboarding wizard, Quick Glance, abas agrupadas, tooltips</li>
            <li>⛽ Combustíveis ANP: preços semanais por estado + consumo estimado por veículo</li>
            <li>💡 Estratégia de produto: acesso gratuito, aprovação administrativa, sem paywall</li>
          </ul>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>O que a IA executou (mediador):</h3>
          <ul className="space-y-1 text-xs text-zinc-300 mb-6">
            <li>⚡ Tradução das decisões em código React/TypeScript (~50.000 linhas)</li>
            <li>🗄️ Implementação de 50+ tabelas com RLS e 25 Edge Functions</li>
            <li>🌍 Tradução para 7 idiomas nativos</li>
            <li>🎨 Design system com tema dark, responsivo e PWA</li>
            <li>🧪 Testes automatizados para validação contínua</li>
            <li>🤖 Integração com modelos de IA generativa multi-modelo (Gemini + GPT)</li>
            <li>⚖️ 45+ templates de petições jurídicas com montador guiado</li>
            <li>❤️ 9 sub-módulos de saúde com nutrição IA e perfil psicológico</li>
            <li>📰 News Flood com 75+ fontes, sentimento IA e fontes customizáveis</li>
            <li>🏠 Hub personalizado com onboarding wizard e resumo rápido</li>
          </ul>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>Métricas de produtividade:</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm border-collapse" style={{ borderColor: "#27272a" }}>
              <thead><tr style={{ backgroundColor: "#18181b" }}><Th>Métrica</Th><Th>Equipe Tradicional</Th><Th highlight>Fundador + IA</Th></tr></thead>
              <tbody>
                {[
                  ["Pessoas envolvidas", "5-7 (devs + designer + PM)", "1 pessoa"],
                  ["Tempo de desenvolvimento", "10-14 meses", "Semanas"],
                  ["Custo estimado", "R$ 700.000 – R$ 1.000.000", "Assinatura da plataforma IA"],
                  ["Cobertura da stack", "Frontend + Backend + Design (dividido)", "Tudo integrado"],
                  ["Manutenção", "Equipe permanente + sprints", "Iteração via chat com IA"],
                  ["Iterações por dia", "1-2 deploys", "Dezenas de iterações"],
                  ["Decisões de produto", "Reuniões + aprovações", "Instantâneas"],
                ].map(([met, trad, ia], i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1e1e24" }}>
                    <td className="p-2 text-xs text-zinc-300">{met}</td>
                    <td className="p-2 text-xs text-zinc-400">{trad}</td>
                    <td className="p-2 text-xs font-mono" style={{ color: "#22c55e", backgroundColor: "#f59e0b08" }}>{ia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="font-bold text-sm mb-3" style={{ color: "#fafafa" }}>Categorização do projeto:</h3>
          <div className="space-y-2 mb-4">
            {[
              { label: "Categoria", value: "Fintech SaaS Multi-Module com IA Integrada + LegalTech + HealthTech + NewsAggregator" },
              { label: "Complexidade", value: "Enterprise-grade (Top 0,1% dos projetos em plataformas AI-assisted)" },
              { label: "Escopo", value: "17 módulos interconectados = 50+ tabelas, 25 functions, 50+ migrações, ~50k linhas, 25+ fluxos cross-module" },
              { label: "Paradigma", value: "AI-Augmented Solo Founder" },
              
              { label: "Diferencial", value: "Visão humana + execução IA = velocidade de startup com profundidade de enterprise" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg p-2" style={{ backgroundColor: "#18181b" }}>
                <span className="text-xs font-bold shrink-0" style={{ color: "#f59e0b" }}>{item.label}:</span>
                <span className="text-xs text-zinc-300">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg p-4" style={{ backgroundColor: "#a855f711", border: "1px solid #a855f733" }}>
            <p className="text-xs leading-relaxed" style={{ color: "#c084fc" }}>
              <b>🔮 O paradigma mudou:</b> Não é necessário ter uma equipe de 6+ pessoas e R$ 900.000 para criar um produto 
              com nível de complexidade empresarial. Com a combinação certa de visão de produto + IA como multiplicador de 
              capacidade, <b>uma única pessoa pode criar, iterar e manter um sistema que compete com empresas financiadas</b>. 
              O ONC — com 50+ tabelas, 25 Edge Functions, 17 módulos interconectados, 25+ fluxos cross-module e ~50.000 linhas de código — é a prova viva disso.
            </p>
          </div>
        </Section>

        {/* FOOTER */}
        <div className="text-center pt-10 pb-6 border-t border-zinc-800 mt-10">
          <p className="text-2xl font-bold mb-2" style={{ color: "#f59e0b" }}>Ordem No Caos</p>
          <p className="text-zinc-400 text-sm">Inteligência Macro & Gestão de Patrimônio</p>
          <p className="text-zinc-500 text-xs mt-2">🔒 Segurança de alto nível • ✅ Acesso Completo</p>
          <p className="text-zinc-500 text-xs mt-4">ordem-no-caos (local) — © 2025/2026</p>
        </div>
      </div>
    </div>
  );
};

/* ---- Helper Components ---- */

const Section = ({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) => (
  <div className="mb-10">
    <h2 className="text-xl font-bold mb-4 flex items-center gap-2" style={{ color: "#f5f5f5" }}>{icon} {title}</h2>
    <div className="text-sm leading-relaxed text-zinc-300">{children}</div>
  </div>
);

const ModuleCard = ({ icon, name, desc, importance }: { icon: React.ReactNode; name: string; desc: string; importance: string }) => (
  <div className="rounded-lg p-4 mb-3" style={{ backgroundColor: "#18181b", border: "1px solid #27272a" }}>
    <div className="flex items-center gap-3 mb-2">{icon}<h3 className="font-bold text-base" style={{ color: "#fafafa" }}>{name}</h3></div>
    <p className="text-zinc-400 text-sm mb-2">{desc}</p>
    <p className="text-xs" style={{ color: "#f59e0b" }}><Star className="inline h-3 w-3 mr-1" /><b>Importância:</b> {importance}</p>
  </div>
);

const Th = ({ children, highlight }: { children: React.ReactNode; highlight?: boolean }) => (
  <th className="p-2 text-left font-semibold text-xs" style={{ borderBottom: "1px solid #27272a", color: highlight ? "#f59e0b" : "#a1a1aa", backgroundColor: highlight ? "#f59e0b11" : undefined }}>{children}</th>
);

const CellIcon = ({ value }: { value: boolean | "partial" | undefined }) => {
  if (value === true) return <CheckCircle className="h-4 w-4" style={{ color: "#22c55e" }} />;
  if (value === "partial") return <Minus className="h-4 w-4" style={{ color: "#f59e0b" }} />;
  return <XCircle className="h-4 w-4" style={{ color: "#52525b" }} />;
};

const SectionRow = ({ label }: { label: string }) => (
  <tr>
    <td colSpan={6} className="p-2 text-[10px] font-bold tracking-wider" style={{ backgroundColor: "#1a1a22", color: "#f59e0b" }}>{label}</td>
  </tr>
);

const CompRow = ({ label, onc, c1, c2, c3, c4 }: { label: string; onc: boolean | "partial"; c1: boolean | "partial"; c2: boolean | "partial"; c3: boolean | "partial"; c4: boolean | "partial" }) => (
  <tr style={{ borderBottom: "1px solid #1e1e24" }}>
    <td className="p-2 text-xs text-zinc-300">{label}</td>
    <td className="p-2 text-center" style={{ backgroundColor: "#f59e0b08" }}><CellIcon value={onc} /></td>
    <td className="p-2 text-center"><CellIcon value={c1} /></td>
    <td className="p-2 text-center"><CellIcon value={c2} /></td>
    <td className="p-2 text-center"><CellIcon value={c3} /></td>
    <td className="p-2 text-center"><CellIcon value={c4} /></td>
  </tr>
);

const PriceCard = ({ name, price, features, highlight }: { name: string; price: string; features: string; highlight?: boolean }) => (
  <div className="rounded-lg p-4 flex justify-between items-start gap-4" style={{
    backgroundColor: "#18181b",
    border: highlight ? "1px solid #ef4444" : "1px solid #27272a",
  }}>
    <div className="flex-1">
      <p className="font-bold text-sm" style={{ color: "#fafafa" }}>{name}</p>
      <p className="text-xs text-zinc-400 mt-1">{features}</p>
    </div>
    <div className="text-right shrink-0">
      <p className="font-bold text-sm" style={{ color: highlight ? "#ef4444" : "#fafafa" }}>{price}</p>
    </div>
  </div>
);

const Possibility = ({ title, desc }: { title: string; desc: string }) => (
  <div className="rounded-lg p-3" style={{ backgroundColor: "#18181b", border: "1px solid #27272a" }}>
    <p className="font-semibold text-sm" style={{ color: "#fafafa" }}>{title}</p>
    <p className="text-xs text-zinc-400 mt-1">{desc}</p>
  </div>
);

const CompRow7 = ({ label, onc, v }: { label: string; onc: boolean | "partial"; v: (boolean | "partial")[] }) => (
  <tr style={{ borderBottom: "1px solid #1e1e24" }}>
    <td className="p-2 text-xs text-zinc-300">{label}</td>
    <td className="p-2 text-center" style={{ backgroundColor: "#f59e0b08" }}><CellIcon value={onc} /></td>
    {v.map((val, i) => <td key={i} className="p-2 text-center"><CellIcon value={val} /></td>)}
  </tr>
);

export default ManualONC;
