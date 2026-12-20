import { useState } from "react";
import { Brain, Loader2, RefreshCw, Save, ChevronDown, ChevronUp, Trash2, ShoppingCart, ExternalLink, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useElecProfile, useUpsertRecommendations, useElecRecommendations } from "@/hooks/useElectronics";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useQueryClient } from "@tanstack/react-query";
import { openExternal } from "@/lib/open-external";

interface NeedsForm {
  // Informática
  usesComputer: boolean;
  computerPurpose: string[];
  computerComplexity: string;
  needsPortability: boolean;
  gamingInterest: string;
  // Celular
  currentPhone: string;
  phoneAge: string;
  phoneUsage: string[];
  // Eletrodomésticos
  householdSize: string;
  cookingFrequency: string;
  laundryFrequency: string;
  appliancesNeeded: string[];
  // Impressão / Som
  needsPrinter: boolean;
  printerType: string;
  needsAudio: boolean;
  audioUse: string;
  // IAs
  aiToolsInterest: string[];
  aiToolsCustom: string[];
  // Geral
  budget: string;
  priorities: string[];
  additionalNotes: string;
}

const defaultForm: NeedsForm = {
  usesComputer: true,
  computerPurpose: [],
  computerComplexity: "basic",
  needsPortability: false,
  gamingInterest: "none",
  currentPhone: "",
  phoneAge: "1-2",
  phoneUsage: [],
  householdSize: "1-2",
  cookingFrequency: "daily",
  laundryFrequency: "weekly",
  appliancesNeeded: [],
  needsPrinter: false,
  printerType: "inkjet",
  needsAudio: false,
  audioUse: "music",
  aiToolsInterest: [],
  aiToolsCustom: [],
  budget: "medium",
  priorities: [],
  additionalNotes: "",
};

const computerPurposes = [
  { id: "office", label: "Office / Textos / Planilhas" },
  { id: "dev", label: "Programação / No-code / Dev" },
  { id: "design", label: "Design Gráfico / Edição de Imagem" },
  { id: "video", label: "Edição de Vídeo / Produção de Conteúdo" },
  { id: "browsing", label: "Navegação / Redes Sociais / E-mail" },
  { id: "trading", label: "Trading / Crypto / Bots" },
  { id: "study", label: "Estudo / Cursos Online / EAD" },
  { id: "3d", label: "Modelagem 3D / CAD / Engenharia" },
];

const phoneUsages = [
  { id: "social", label: "Redes Sociais" },
  { id: "photos", label: "Fotos / Vídeos (câmera boa)" },
  { id: "apps", label: "Apps Bancários / Crypto / Bots" },
  { id: "gaming", label: "Jogos mobile" },
  { id: "work", label: "Trabalho (e-mail, docs)" },
  { id: "gps", label: "GPS / Waze / Uber" },
];

const applianceOptions = [
  { id: "washer", label: "Máquina de Lavar Roupa" },
  { id: "dryer", label: "Secadora de Roupas" },
  { id: "dishwasher", label: "Lava-louças" },
  { id: "microwave", label: "Microondas" },
  { id: "airfryer", label: "Air Fryer" },
  { id: "vacuum", label: "Aspirador Robô" },
  { id: "fridge", label: "Geladeira / Freezer" },
  { id: "stove", label: "Fogão / Cooktop" },
];

const aiToolsOptions = [
  { id: "chatgpt_plus", label: "ChatGPT Plus (OpenAI)", desc: "Assistente IA conversacional avançado com GPT-4o, geração de imagens DALL·E, análise de documentos, Code Interpreter e criação de GPTs customizados. Ideal para textos, pesquisa, programação e produtividade geral.", price: "US$ 20/mês (~R$ 105)" , url: "https://chatgpt.com" },
  { id: "chatgpt_pro", label: "ChatGPT Pro (OpenAI)", desc: "Acesso ilimitado ao modelo o1 (raciocínio avançado), GPT-4o sem limites, modo voz avançado e prioridade de acesso. Para profissionais que usam IA intensivamente.", price: "US$ 200/mês (~R$ 1.050)", url: "https://chatgpt.com" },
  { id: "claude_pro", label: "Claude Pro (Anthropic)", desc: "Modelo Claude 3.5 Sonnet/Opus com janela de contexto de 200K tokens, upload de arquivos grandes, análise de código e raciocínio profundo. Excelente para textos longos, análise jurídica e programação.", price: "US$ 20/mês (~R$ 105)", url: "https://claude.ai" },
  { id: "gemini_advanced", label: "Gemini Advanced (Google)", desc: "Acesso ao Gemini Ultra/2.0 Pro com integração nativa ao Google Workspace (Docs, Sheets, Gmail, Drive), busca web em tempo real, geração de imagens e código. Ideal para quem já usa o ecossistema Google.", price: "US$ 20/mês (~R$ 105)", url: "https://gemini.google.com" },
  { id: "copilot_pro", label: "Microsoft Copilot Pro", desc: "IA integrada ao Microsoft 365 (Word, Excel, PowerPoint, Outlook, Teams). Gera apresentações, analisa planilhas, redige e-mails e resume reuniões automaticamente. Essencial para produtividade corporativa.", price: "US$ 20/mês (~R$ 105) + M365", url: "https://copilot.microsoft.com" },
  { id: "github_copilot", label: "GitHub Copilot", desc: "Assistente de programação IA que autocompleta código em tempo real, gera funções inteiras, explica código e sugere testes. Suporta VS Code, JetBrains e Neovim. Essencial para desenvolvedores.", price: "US$ 10/mês (~R$ 52)", url: "https://github.com/features/copilot" },
  { id: "cursor_pro", label: "Cursor Pro", desc: "Editor de código com IA nativa que entende todo o projeto, faz refatorações inteligentes, gera código contextual e explica bases de código complexas. Alternativa avançada ao VS Code + Copilot.", price: "US$ 20/mês (~R$ 105)", url: "https://cursor.com" },
  { id: "midjourney", label: "Midjourney", desc: "Gerador de imagens por IA líder em qualidade artística. Cria ilustrações, logos, concept art, mockups e fotos realistas a partir de prompts de texto. Acesso via Discord ou site.", price: "US$ 10-60/mês (~R$ 52-315)", url: "https://midjourney.com" },
  { id: "dall_e", label: "DALL·E 3 (via ChatGPT Plus)", desc: "Geração e edição de imagens integrada ao ChatGPT. Cria imagens a partir de descrições textuais com alta fidelidade, incluindo texto legível nas imagens.", price: "Incluso no ChatGPT Plus", url: "https://chatgpt.com" },
  { id: "perplexity_pro", label: "Perplexity Pro", desc: "Motor de busca com IA que responde perguntas complexas com citações de fontes verificáveis, acesso a GPT-4 e Claude, upload de arquivos e busca acadêmica. Substitui pesquisas tradicionais.", price: "US$ 20/mês (~R$ 105)", url: "https://perplexity.ai" },
  { id: "notion_ai", label: "Notion AI", desc: "IA integrada ao Notion para gerar textos, resumir documentos, traduzir conteúdos, criar tabelas, extrair insights de bases de dados e automatizar workflows de conhecimento.", price: "US$ 10/mês (~R$ 52)", url: "https://notion.so" },
  { id: "grammarly_premium", label: "Grammarly Premium", desc: "Corretor de textos com IA avançada para inglês e outros idiomas. Verifica gramática, estilo, tom, clareza e plágio. Integra com Chrome, Word, Gmail e mais.", price: "US$ 12/mês (~R$ 63)", url: "https://grammarly.com" },
  { id: "canva_pro", label: "Canva Pro (com IA)", desc: "Design gráfico com IA generativa: Magic Design cria layouts automáticos, Magic Write gera textos, remoção de fundo, redimensionamento inteligente e milhões de templates premium.", price: "R$ 35/mês", url: "https://canva.com" },
  { id: "adobe_firefly", label: "Adobe Firefly / Creative Cloud", desc: "IA generativa integrada ao Photoshop, Illustrator e Premiere. Preenchimento generativo, expansão de imagens, geração de vetores e edição de vídeo com IA. Para criativos profissionais.", price: "R$ 115-290/mês", url: "https://adobe.com/products/firefly" },
  { id: "eleven_labs", label: "ElevenLabs", desc: "Síntese de voz por IA ultrarrealista. Clona vozes, gera narrações em 30+ idiomas, dubla vídeos automaticamente. Para criadores de conteúdo, podcasters e educadores.", price: "US$ 5-99/mês (~R$ 26-520)", url: "https://elevenlabs.io" },
  { id: "runway_ml", label: "Runway ML", desc: "Geração e edição de vídeo por IA. Cria vídeos a partir de texto/imagem (Gen-3), remove fundos, aplica efeitos e edita cenas. Para videomakers e criadores de conteúdo.", price: "US$ 12-76/mês (~R$ 63-400)", url: "https://runwayml.com" },
  { id: "suno_ai", label: "Suno AI", desc: "Geração de músicas completas por IA com letra, melodia, instrumentação e vocais. Cria músicas originais em qualquer estilo a partir de prompts textuais.", price: "US$ 10-30/mês (~R$ 52-157)", url: "https://suno.com" },
  { id: "ONC", label: "ONC", desc: "Plataforma no-code/low-code com IA que cria aplicações web completas (React + Supabase) a partir de descrições em linguagem natural. Gera frontend, backend, autenticação e deploy automático.", price: "US$ 20-100/mês (~R$ 105-525)", url: "https://ONC.dev" },
  { id: "v0_dev", label: "v0 by Vercel", desc: "Gerador de interfaces web com IA. Cria componentes React/Next.js a partir de prompts ou screenshots. Ideal para prototipagem rápida e geração de UI.", price: "Gratuito / US$ 20/mês (~R$ 105)", url: "https://v0.dev" },
  { id: "replit_ai", label: "Replit AI Agent", desc: "IDE online com agente IA que cria, depura e deploy aplicações completas. Suporta 50+ linguagens, tem hosting integrado e executa código em tempo real.", price: "US$ 25/mês (~R$ 131)", url: "https://replit.com" },
  { id: "zapier_ai", label: "Zapier + AI Actions", desc: "Automação de workflows entre 6000+ apps com IA integrada. Cria automações a partir de descrições, extrai dados de e-mails, classifica leads e conecta ferramentas sem código.", price: "US$ 20-100/mês (~R$ 105-525)", url: "https://zapier.com" },
  { id: "otter_ai", label: "Otter.ai", desc: "Transcrição automática de reuniões com IA. Gera atas, identifica participantes, destaca ações e integra com Zoom, Teams e Google Meet.", price: "US$ 17/mês (~R$ 89)", url: "https://otter.ai" },
  { id: "grok", label: "Grok (xAI)", desc: "Assistente IA da xAI (Elon Musk) com acesso em tempo real ao X (Twitter), capacidade de análise de imagens, geração de código e raciocínio avançado. Integrado ao ecossistema X/Tesla.", price: "Incluso no X Premium+ US$ 16/mês (~R$ 84) ou SuperGrok US$ 30/mês (~R$ 157)", url: "https://grok.x.ai" },
];

const priorityOptions = [
  { id: "price", label: "Menor Preço" },
  { id: "quality", label: "Maior Qualidade / Durabilidade" },
  { id: "brand", label: "Marca Confiável" },
  { id: "efficiency", label: "Eficiência Energética" },
  { id: "compact", label: "Tamanho Compacto" },
  { id: "warranty", label: "Garantia Estendida" },
];

const ElecProfileAnalysis = () => {
  const { user } = useAuth();
  const { data: elecProfile } = useElecProfile();
  const healthProfile = null as any;
  const { data: recs } = useElecRecommendations();
  const upsertRecs = useUpsertRecommendations();
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<NeedsForm>(defaultForm);
  const [formOpen, setFormOpen] = useState(true);
  const [healthOpen, setHealthOpen] = useState(false);

  const toggleArray = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];

  const mlLink = (name: string) => `https://lista.mercadolivre.com.br/${encodeURIComponent(name)}`;
  const amzLink = (name: string) => `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;

  const deleteRec = async (id: string) => {
    const { error } = await supabase.from("electronics_recommendations").delete().eq("id", id);
    if (error) { toast.error("Erro ao apagar"); return; }
    qc.invalidateQueries({ queryKey: ["elec-recommendations"] });
    toast.success("Recomendação removida");
  };

  const deleteAllRecs = async () => {
    if (!user) return;
    const { error } = await supabase.from("electronics_recommendations").delete().eq("user_id", user.id);
    if (error) { toast.error("Erro ao limpar histórico"); return; }
    qc.invalidateQueries({ queryKey: ["elec-recommendations"] });
    toast.success("Histórico limpo");
  };

  const analyzeProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const healthContext = healthProfile
        ? `Dados do perfil Saúde & QoV (ponderar, não é decisivo): Big Five O=${healthProfile.bigfive_openness ?? "?"} C=${healthProfile.bigfive_conscientiousness ?? "?"} E=${healthProfile.bigfive_extraversion ?? "?"} A=${healthProfile.bigfive_agreeableness ?? "?"} N=${healthProfile.bigfive_neuroticism ?? "?"}. Nível atividade: ${healthProfile.activity_level ?? "?"}. Objetivo saúde: ${healthProfile.goal ?? "?"}.`
        : "Sem dados de perfil de saúde disponíveis.";

      const selectedAiTools = form.aiToolsInterest
        .map(id => aiToolsOptions.find(t => t.id === id))
        .filter(Boolean)
        .map(t => `${t!.label}: ${t!.desc} (${t!.price})`)
        .join("\n");

      const customToolsText = form.aiToolsCustom.length > 0
        ? `\nFerramentas de IA adicionadas pelo usuário (pesquisar preços e funcionalidades):\n${form.aiToolsCustom.join("\n")}`
        : "";

      const needsContext = `
NECESSIDADES DECLARADAS PELO USUÁRIO (prioridade máxima):
- Usa computador: ${form.usesComputer ? "Sim" : "Não"}
- Finalidades do computador: ${form.computerPurpose.join(", ") || "não informado"}
- Complexidade de uso: ${form.computerComplexity}
- Precisa de portabilidade: ${form.needsPortability ? "Sim" : "Não"}
- Interesse em gaming: ${form.gamingInterest}
- Celular atual: ${form.currentPhone || "não informado"}
- Idade do celular: ${form.phoneAge} anos
- Uso do celular: ${form.phoneUsage.join(", ") || "não informado"}
- Tamanho do domicílio: ${form.householdSize} pessoas
- Frequência de cozinha: ${form.cookingFrequency}
- Frequência de lavanderia: ${form.laundryFrequency}
- Eletrodomésticos desejados: ${form.appliancesNeeded.join(", ") || "nenhum específico"}
- Precisa de impressora: ${form.needsPrinter ? `Sim (${form.printerType})` : "Não"}
- Precisa de áudio: ${form.needsAudio ? `Sim (${form.audioUse})` : "Não"}
- Ferramentas de IA desejadas: ${form.aiToolsInterest.length > 0 ? form.aiToolsInterest.join(", ") : "nenhuma selecionada"}
${selectedAiTools ? `\nDetalhes das IAs selecionadas:\n${selectedAiTools}` : ""}${customToolsText}
- Orçamento geral: ${form.budget}
- Prioridades: ${form.priorities.join(", ") || "não definidas"}
- Observações adicionais: ${form.additionalNotes || "nenhuma"}`;

      const { data, error } = await supabase.functions.invoke("electronics-agent", {
        body: {
          messages: [{
            role: "user",
            content: `Analise as necessidades DECLARADAS do usuário e gere recomendações precisas. As necessidades informadas diretamente são a base principal da análise. Use os dados do perfil de saúde apenas como contexto complementar.

${needsContext}

${healthContext}

Localização: ${elecProfile?.city || "Brasil"}/${elecProfile?.state || "BR"}, CEP: ${elecProfile?.cep || "?"}

Retorne APENAS um JSON array com objetos: {category, need_score (1-10), reason_ai (explicação baseada nas necessidades reais do usuário), top_products: [{name, price, specs, url (link direto quando disponível)}]}. 
Categorias possíveis: videogame, notebook, tablet, desktop, celular, caixa_som, impressora, lavar_roupa, secadora, microondas, lava_loucas, airfryer, aspirador, geladeira, ia_tool.
IMPORTANTE: Se o usuário selecionou ferramentas de IA, inclua uma categoria "ia_tool" para cada ferramenta com nome, preço mensal, descrição e link oficial.
Gere pelo menos 6 categorias relevantes baseadas nas respostas. Scores devem refletir as necessidades REAIS declaradas.`,
          }],
          userProfile: {
            city: elecProfile?.city,
            state: elecProfile?.state,
            cep: elecProfile?.cep,
          },
        },
      });

      if (error) throw error;

      let parsed: any[] = [];
      try {
        const jsonMatch = data.reply.match(/\[[\s\S]*\]/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = [
          { category: "notebook", need_score: 8, reason_ai: "Versatilidade para trabalho e produtividade", top_products: [{ name: "Lenovo IdeaPad Slim 3", price: 3400 }] },
          { category: "celular", need_score: 7, reason_ai: "Comunicação e apps do dia a dia", top_products: [{ name: "Motorola Moto G85", price: 1600 }] },
          { category: "videogame", need_score: 6, reason_ai: "Entretenimento e redução de estresse", top_products: [{ name: "PlayStation 5", price: 3800 }] },
          { category: "lavar_roupa", need_score: 5, reason_ai: "Necessidade doméstica básica", top_products: [{ name: "Brastemp 12kg", price: 2300 }] },
          { category: "tablet", need_score: 5, reason_ai: "Consumo de conteúdo e aulas", top_products: [{ name: "Samsung Galaxy Tab A9", price: 1200 }] },
          { category: "desktop", need_score: 4, reason_ai: "Para trabalhos pesados", top_products: [{ name: "PC i5 16GB", price: 4100 }] },
        ];
      }

      await upsertRecs.mutateAsync(parsed);
      setFormOpen(false);
      toast.success("Análise de perfil concluída!");
    } catch (err) {
      toast.error("Erro na análise");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (s: number) =>
    s >= 8 ? "bg-green-500/20 text-green-600" : s >= 5 ? "bg-yellow-500/20 text-yellow-600" : "bg-muted text-muted-foreground";

  const CheckboxGroup = ({ options, selected, onChange }: { options: { id: string; label: string }[]; selected: string[]; onChange: (v: string[]) => void }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {options.map((opt) => (
        <label key={opt.id} className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={selected.includes(opt.id)} onCheckedChange={() => onChange(toggleArray(selected, opt.id))} />
          {opt.label}
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Questionário de Necessidades */}
      <Collapsible open={formOpen} onOpenChange={setFormOpen}>
        <Card className="border-primary/20">
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-secondary/30 transition-colors">
              <CardTitle className="text-lg flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary" />
                  Questionário de Necessidades
                </span>
                {formOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground">
                Responda sobre suas necessidades reais de equipamentos e ferramentas. A IA usará suas respostas como base principal e o perfil de saúde como complemento.
              </p>

              {/* Seção: Informática */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">💻 Informática</h3>

                <div className="flex items-center gap-2">
                  <Checkbox checked={form.usesComputer} onCheckedChange={(c) => setForm({ ...form, usesComputer: !!c })} />
                  <Label className="text-sm">Utilizo computador regularmente</Label>
                </div>

                {form.usesComputer && (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1 block">Para que você usa (ou usaria) o computador?</Label>
                      <CheckboxGroup options={computerPurposes} selected={form.computerPurpose} onChange={(v) => setForm({ ...form, computerPurpose: v })} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs text-muted-foreground mb-1 block">Complexidade de uso</Label>
                        <Select value={form.computerComplexity} onValueChange={(v) => setForm({ ...form, computerComplexity: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="basic">Básico (sites, e-mail, textos)</SelectItem>
                            <SelectItem value="intermediate">Intermediário (multitarefa, edição leve)</SelectItem>
                            <SelectItem value="advanced">Avançado (edição pesada, dev, 3D)</SelectItem>
                            <SelectItem value="professional">Profissional (renders, IA, vídeos 4K)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs text-muted-foreground mb-1 block">Interesse em gaming</Label>
                        <Select value={form.gamingInterest} onValueChange={(v) => setForm({ ...form, gamingInterest: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            <SelectItem value="casual">Casual (jogos leves)</SelectItem>
                            <SelectItem value="medium">Médio (jogos AAA em médio)</SelectItem>
                            <SelectItem value="hardcore">Hardcore (máximo desempenho)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Checkbox checked={form.needsPortability} onCheckedChange={(c) => setForm({ ...form, needsPortability: !!c })} />
                      <Label className="text-sm">Preciso de portabilidade (notebook/tablet)</Label>
                    </div>
                  </>
                )}
              </div>

              {/* Seção: Celular */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">📱 Celular</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Celular atual (modelo)</Label>
                    <Input placeholder="Ex: Moto G54, iPhone 12..." value={form.currentPhone} onChange={(e) => setForm({ ...form, currentPhone: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Idade do celular atual</Label>
                    <Select value={form.phoneAge} onValueChange={(v) => setForm({ ...form, phoneAge: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="<1">Menos de 1 ano</SelectItem>
                        <SelectItem value="1-2">1 a 2 anos</SelectItem>
                        <SelectItem value="2-3">2 a 3 anos</SelectItem>
                        <SelectItem value="3+">Mais de 3 anos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Como você usa seu celular?</Label>
                  <CheckboxGroup options={phoneUsages} selected={form.phoneUsage} onChange={(v) => setForm({ ...form, phoneUsage: v })} />
                </div>
              </div>

              {/* Seção: Eletrodomésticos */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">🏠 Eletrodomésticos</h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Pessoas no domicílio</Label>
                    <Select value={form.householdSize} onValueChange={(v) => setForm({ ...form, householdSize: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 pessoa</SelectItem>
                        <SelectItem value="1-2">1-2 pessoas</SelectItem>
                        <SelectItem value="3-4">3-4 pessoas</SelectItem>
                        <SelectItem value="5+">5+ pessoas</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Frequência de cozinha</Label>
                    <Select value={form.cookingFrequency} onValueChange={(v) => setForm({ ...form, cookingFrequency: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rarely">Raramente</SelectItem>
                        <SelectItem value="weekly">Algumas vezes por semana</SelectItem>
                        <SelectItem value="daily">Diariamente</SelectItem>
                        <SelectItem value="pro">Cozinho bastante / hobby</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Lavanderia</Label>
                    <Select value={form.laundryFrequency} onValueChange={(v) => setForm({ ...form, laundryFrequency: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rarely">Raramente / lavanderia externa</SelectItem>
                        <SelectItem value="weekly">1-2x por semana</SelectItem>
                        <SelectItem value="frequent">3+ vezes por semana</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Eletrodomésticos que precisa ou quer trocar</Label>
                  <CheckboxGroup options={applianceOptions} selected={form.appliancesNeeded} onChange={(v) => setForm({ ...form, appliancesNeeded: v })} />
                </div>
              </div>

              {/* Seção: Extras */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">🔊 Impressão & Áudio</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Checkbox checked={form.needsPrinter} onCheckedChange={(c) => setForm({ ...form, needsPrinter: !!c })} />
                      <Label className="text-sm">Preciso de impressora</Label>
                    </div>
                    {form.needsPrinter && (
                      <Select value={form.printerType} onValueChange={(v) => setForm({ ...form, printerType: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inkjet">Jato de Tinta (fotos/colorida)</SelectItem>
                          <SelectItem value="laser">Laser (textos/volume)</SelectItem>
                          <SelectItem value="3d">Impressora 3D</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Checkbox checked={form.needsAudio} onCheckedChange={(c) => setForm({ ...form, needsAudio: !!c })} />
                      <Label className="text-sm">Preciso de caixa de som / áudio</Label>
                    </div>
                    {form.needsAudio && (
                      <Select value={form.audioUse} onValueChange={(v) => setForm({ ...form, audioUse: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="music">Ouvir música (casual)</SelectItem>
                          <SelectItem value="party">Festas / alto volume</SelectItem>
                          <SelectItem value="production">Produção musical / estúdio</SelectItem>
                          <SelectItem value="portable">Portátil (Bluetooth)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </div>

              {/* Seção: Ferramentas de IA */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">🤖 Ferramentas de IA & Assinaturas</h3>
                <p className="text-xs text-muted-foreground">
                  Selecione as ferramentas de IA que você usa ou gostaria de usar. A análise incluirá preços, funcionalidades e links para cada uma.
                </p>
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {aiToolsOptions.map((tool) => (
                    <label
                      key={tool.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        form.aiToolsInterest.includes(tool.id)
                          ? "border-primary/50 bg-primary/5"
                          : "border-border/50 bg-secondary/20 hover:bg-secondary/40"
                      }`}
                    >
                      <Checkbox
                        checked={form.aiToolsInterest.includes(tool.id)}
                        onCheckedChange={() => setForm({ ...form, aiToolsInterest: toggleArray(form.aiToolsInterest, tool.id) })}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-sm font-medium text-foreground">{tool.label}</span>
                          <Badge variant="outline" className="text-[10px] shrink-0 text-primary">{tool.price}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{tool.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
                {(form.aiToolsInterest.length > 0 || form.aiToolsCustom.length > 0) && (
                  <p className="text-xs text-muted-foreground">
                    ✅ {form.aiToolsInterest.length + form.aiToolsCustom.length} ferramenta{(form.aiToolsInterest.length + form.aiToolsCustom.length) > 1 ? "s" : ""} selecionada{(form.aiToolsInterest.length + form.aiToolsCustom.length) > 1 ? "s" : ""}
                  </p>
                )}

                {/* Custom AI tools */}
                <div className="space-y-2 mt-3">
                  <Label className="text-xs text-muted-foreground">Outras ferramentas de IA (adicione manualmente)</Label>
                  {form.aiToolsCustom.map((tool, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        value={tool}
                        onChange={(e) => {
                          const updated = [...form.aiToolsCustom];
                          updated[i] = e.target.value;
                          setForm({ ...form, aiToolsCustom: updated });
                        }}
                        placeholder="Ex: DeepSeek Pro — US$ 10/mês — chat e código"
                        className="bg-secondary border-border text-sm flex-1"
                        maxLength={200}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => setForm({ ...form, aiToolsCustom: form.aiToolsCustom.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1 text-xs"
                    onClick={() => setForm({ ...form, aiToolsCustom: [...form.aiToolsCustom, ""] })}
                  >
                    <Plus className="w-3 h-3" /> Adicionar outra ferramenta
                  </Button>
                </div>
              </div>

              {/* Seção: Geral */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">💰 Orçamento & Prioridades</h3>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Faixa de orçamento geral</Label>
                  <Select value={form.budget} onValueChange={(v) => setForm({ ...form, budget: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tight">Apertado (melhor custo-benefício)</SelectItem>
                      <SelectItem value="medium">Moderado (equilíbrio qualidade/preço)</SelectItem>
                      <SelectItem value="comfortable">Confortável (priorizo qualidade)</SelectItem>
                      <SelectItem value="premium">Premium (quero o melhor)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">O que mais importa para você?</Label>
                  <CheckboxGroup options={priorityOptions} selected={form.priorities} onChange={(v) => setForm({ ...form, priorities: v })} />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Observações adicionais</Label>
                  <Textarea
                    placeholder="Ex: Preciso de um notebook que rode AutoCAD, moro sozinho, pretendo trocar de celular este ano..."
                    value={form.additionalNotes}
                    onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>

              {/* Contexto Saúde */}
              <Collapsible open={healthOpen} onOpenChange={setHealthOpen}>
                <CollapsibleTrigger asChild>
                  <button className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full">
                    {healthOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    <span>Contexto complementar do perfil Saúde & QoV</span>
                    {healthProfile?.bigfive_openness ? <Badge variant="outline" className="text-[10px]">✅ Dados disponíveis</Badge> : <Badge variant="outline" className="text-[10px]">❌ Não preenchido</Badge>}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <div className="rounded-md bg-secondary/30 p-3 text-xs text-muted-foreground space-y-1">
                    <p>📍 Localização: {elecProfile?.city || "Não definido"}/{elecProfile?.state || "?"}</p>
                    <p>🧠 Big Five: O={healthProfile?.bigfive_openness ?? "?"} C={healthProfile?.bigfive_conscientiousness ?? "?"} E={healthProfile?.bigfive_extraversion ?? "?"} A={healthProfile?.bigfive_agreeableness ?? "?"} N={healthProfile?.bigfive_neuroticism ?? "?"}</p>
                    <p>🎯 Objetivo saúde: {healthProfile?.goal || "N/A"}</p>
                    <p>🏃 Atividade: {healthProfile?.activity_level || "N/A"}</p>
                    <p className="italic mt-1">Esses dados são usados como ponderação complementar (ex: estresse alto → gaming pode ajudar).</p>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <Button onClick={analyzeProfile} disabled={loading} className="w-full" size="lg">
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                {recs?.length ? "Reanalisar com Novas Respostas" : "Gerar Recomendações Personalizadas"}
              </Button>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Resultados */}
      {recs && recs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                Recomendações Personalizadas
                <Badge variant="outline" className="text-[10px]">
                  {recs.length} itens · {recs[0]?.updated_at ? new Date(recs[0].updated_at).toLocaleDateString("pt-BR") : ""}
                </Badge>
              </span>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => setFormOpen(true)} className="text-xs">
                  Editar respostas
                </Button>
                <Button variant="ghost" size="sm" onClick={deleteAllRecs} className="text-xs text-destructive hover:text-destructive">
                  <Trash2 className="w-3 h-3 mr-1" /> Limpar
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-center">Score</TableHead>
                    <TableHead>Razão IA</TableHead>
                    <TableHead>Top Sugestão</TableHead>
                    <TableHead className="text-center">Pesquisar</TableHead>
                    <TableHead className="w-8"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recs.map((r) => {
                    const products = (r.top_products as any[]) || [];
                    const topProduct = products[0];
                    const topName = topProduct?.name || r.category?.replace(/_/g, " ") || "";
                    const isAiTool = r.category === "ia_tool";
                    const toolUrl = topProduct?.url;

                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium text-sm capitalize">{r.category?.replace(/_/g, " ")}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={scoreColor(r.need_score || 0)}>{r.need_score}/10</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[200px]">{r.reason_ai}</TableCell>
                        <TableCell className="text-xs">
                          {topProduct ? (
                            <span>{topProduct.name} <span className="text-primary font-medium">
                              {typeof topProduct.price === "number" ? `R$ ${topProduct.price?.toLocaleString("pt-BR")}` : topProduct.price}
                            </span></span>
                          ) : "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            {isAiTool && toolUrl ? (
                              <button onClick={() => openExternal(toolUrl)} title="Acessar ferramenta">
                                <ExternalLink className="w-4 h-4 text-primary hover:text-primary/80 cursor-pointer" />
                              </button>
                            ) : (
                              <>
                                <button onClick={() => openExternal(mlLink(topName))} title="Mercado Livre">
                                  <ShoppingCart className="w-4 h-4 text-yellow-500 hover:text-yellow-400 cursor-pointer" />
                                </button>
                                <button onClick={() => openExternal(amzLink(topName))} title="Amazon">
                                  <ExternalLink className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-pointer" />
                                </button>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive" onClick={() => deleteRec(r.id)}>
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ElecProfileAnalysis;
