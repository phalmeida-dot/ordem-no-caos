/**
 * RytenbandLessons — 45 Lições de Richard Rytenband
 * 
 * Componente reutilizável que apresenta as 45 lições deixadas pelo Richard
 * Rytenband (Convex Research), agrupadas por área (Investimentos, Economia,
 * Brasil, Tecnologia, Psicologia, Vida).
 *
 * Pode ser usado em qualquer módulo. Quando o módulo passa `highlight` com
 * uma lista de IDs e motivos, as lições correspondentes ficam destacadas
 * (badge "Aplicada agora") com o motivo de uso visível.
 *
 * Crédito: thread de Lucca Santos (@luccasantos_br) — homenagem ao Richard.
 */
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { BookMarked, Sparkles, ChevronDown, ChevronUp, CalendarDays, Save, RefreshCw } from "lucide-react";

export type LessonCategory =
  | "investimentos"
  | "economia"
  | "brasil"
  | "tecnologia"
  | "psicologia"
  | "vida";

export interface Lesson {
  id: number;            // 1..45
  category: LessonCategory;
  title: string;
  body: string;
}

export interface LessonHighlight {
  id: number;
  reason: string;        // por que essa lição está aplicada agora neste módulo
}

interface Props {
  /** IDs (1..45) das lições a destacar com o motivo de aplicação */
  highlight?: LessonHighlight[];
  /** Categorias visíveis por padrão (vazio = todas). Usuário pode trocar. */
  defaultCategories?: LessonCategory[];
  /** Mostra apenas as lições destacadas (modo compacto). */
  highlightOnly?: boolean;
  /** Título customizado. */
  title?: string;
  /** Subtítulo / contexto curto. */
  subtitle?: string;
  /** Inicia recolhido (collapsible). */
  collapsedByDefault?: boolean;
  /** Exibe o card "Lição do Dia" no topo, com seleção automática diária e bloco de anotação. */
  showDaily?: boolean;
}

const CATEGORY_META: Record<LessonCategory, { label: string; emoji: string }> = {
  investimentos: { label: "Investimentos", emoji: "📈" },
  economia:      { label: "Economia",      emoji: "🏛️" },
  brasil:        { label: "Brasil",        emoji: "🇧🇷" },
  tecnologia:    { label: "Tecnologia",    emoji: "⚙️" },
  psicologia:    { label: "Psicologia",    emoji: "🧠" },
  vida:          { label: "Vida",          emoji: "💛" },
};

export const RYTENBAND_LESSONS: Lesson[] = [
  // ===== INVESTIMENTOS (45 → 29) =====
  { id: 45, category: "investimentos", title: "Você não controla os eventos, mas controla sua exposição a eles", body: "Crises, guerras ou pandemias virão de surpresa. Cabe ao investidor calibrar tamanho de posição e quanto cada evento (bom ou ruim) pode atingir o patrimônio. (Influência de Nassim Taleb: x ≠ f(x).)" },
  { id: 44, category: "investimentos", title: "Busque uma exposição convexa", body: "Em exposição côncava, pequenos acertos rendem pouco e qualquer erro pode ser fatal. Em convexa, a perda é limitada e o ganho é assimetricamente maior. Daí o nome Convex Research." },
  { id: 43, category: "investimentos", title: "Fuja do risco médio", body: "Estratégia barbell: parte em ativos extremamente seguros + parte em apostas de altíssimo risco/payoff convexo. Crítico de instrumentos como CLOs que vendem falsa segurança." },
  { id: 42, category: "investimentos", title: "No mercado, não existem medidas de risco", body: "Não lidamos com risco (probabilidades mensuráveis), e sim com incerteza (Knight). Volatilidade mede só flutuação histórica e ignora os verdadeiros desastres." },
  { id: 41, category: "investimentos", title: "Volatilidade não é inimiga, é oportunidade", body: "Sistemas antifrágeis se beneficiam do caos. Use a variação para rebalancear a carteira em vez de fugir dela." },
  { id: 40, category: "investimentos", title: "Os mercados são turbulentos", body: "A maioria das variações ocorre em breves janelas de extrema volatilidade. Tenha seguros contra eventos catastróficos que os modelos ignoram." },
  { id: 39, category: "investimentos", title: "Os mercados conversam com você", body: "Richard via o mercado como um sistema que emite sinais constantes — contrariando a Hipótese dos Mercados Eficientes." },
  { id: 38, category: "investimentos", title: "Os grandes sinais estão nas divergências", body: "Lucro vem do hiato entre fundamentos e preços. Mestre em análise intermercado (clássico: dólar em 2008)." },
  { id: 37, category: "investimentos", title: "Não se guie somente pelos preços", body: "Preços podem ser distorcidos por manipulação monetária. Olhe para os fundamentos estruturais." },
  { id: 36, category: "investimentos", title: "Nunca olhe um indicador isoladamente", body: "Sinais valiosos estão na convergência de múltiplas evidências, não em um único gráfico." },
  { id: 35, category: "investimentos", title: "Não é preciso estar certo com frequência", body: "O que importa é a assimetria: ganhos maiores que as perdas. Trate prejuízo como dado externo, sem ferir a identidade." },
  { id: 34, category: "investimentos", title: "Foque em evitar a ruína", body: "Gerenciamento de risco acima de retornos imediatos. Critério de Kelly e legado de Edward Thorp como referência." },
  { id: 33, category: "investimentos", title: "Tenha sempre um plano definido", body: "Roteiro claro de entrada, manutenção e saída. Percentuais-meta como mapa da convexidade." },
  { id: 32, category: "investimentos", title: "O todo é maior que a soma das partes", body: "Carteira como organismo vivo. Correlações tradicionais falham nas crises — pense em sistema, não em ativos isolados." },
  { id: 31, category: "investimentos", title: "Cada parte deve ser independente do todo", body: "Estrutura fractal: caixa e autonomia em cada estratégia para que o colapso de uma não derrube as outras." },
  { id: 30, category: "investimentos", title: "Todo dia é dia 1", body: "Renove a mentalidade diariamente. Evite apego a decisões passadas — reavalie como se estivesse entrando agora." },
  { id: 29, category: "investimentos", title: "Dívida é sempre escravidão", body: "Drena liberdade e transforma imprevistos em catástrofes. Reduzir alavancagem é prioridade." },

  // ===== ECONOMIA (28 → 24) =====
  { id: 28, category: "economia", title: "Riqueza vem de produção, não de impressão de dinheiro", body: "A verdadeira riqueza de um país é gerada pela capacidade de produzir bens e serviços, não pela emissão monetária." },
  { id: 27, category: "economia", title: "Crescimento sustentável depende de investimento e produtividade", body: "Distinção fundamental entre PIB Efetivo e PIB Potencial — sem investimento, não há expansão real." },
  { id: 26, category: "economia", title: "O Estado cria a inflação e distorções", body: "Crises são fenômenos monetários. Alertava sobre expansão do balanço do Fed e juros artificialmente baixos." },
  { id: 25, category: "economia", title: "A inflação é um imposto", body: "Transferência silenciosa de riqueza dos poupadores para devedores — principalmente o Estado." },
  { id: 24, category: "economia", title: "O mundo está em uma nova onda de desglobalização", body: "Comparava o momento atual ao período 1929-1979 — fragmentação, blocos e protecionismo voltando." },

  // ===== BRASIL (23 → 19) =====
  { id: 23, category: "brasil", title: "O Brasil não é uma ilha", body: "Não há proteção isolada contra crises mundiais — ciclos globais batem aqui também." },
  { id: 22, category: "brasil", title: "A dívida brasileira é maior do que o reportado", body: "A contabilidade nacional subestima o endividamento real (passivos contingentes, estatais, etc.)." },
  { id: 21, category: "brasil", title: "Uma hora o Brasil te pega", body: "Alerta sobre risco jurisdicional (frase do pai Fredy Rytenband). Virou mantra e estampou camisetas da Convex." },
  { id: 20, category: "brasil", title: "O Real não é uma moeda perfeitamente conversível", body: "Limitações em cenários de estresse (comparava também ao Renminbi)." },
  { id: 19, category: "brasil", title: "A natureza do Real (e das fiat) é a desvalorização", body: "Entropia monetária constante sem lastro em ativos reais." },

  // ===== TECNOLOGIA (18 → 14) =====
  { id: 18, category: "tecnologia", title: "O Bitcoin é uma nova reserva de valor", body: "Propriedades únicas: escassez matemática, liquidez global, neutralidade. Volatilidade é característica transitória." },
  { id: 17, category: "tecnologia", title: "BTC tem convexidade natural contra outros criptoativos", body: "BTC atua como base conservadora; altcoins como laboratório de tentativa e erro." },
  { id: 16, category: "tecnologia", title: "Sistemas descentralizados são superiores a centralizados", body: "Fã de Linux e 'The Cathedral and the Bazaar'. Lei de Linus: 'Dados olhos suficientes, todos os erros são superficiais'." },
  { id: 15, category: "tecnologia", title: "A inteligência artificial é uma tecnologia fundacional", body: "Pioneiro no uso de IA para mercados. Via correções de preço como oportunidade." },
  { id: 14, category: "tecnologia", title: "Tecnologia precisa de ambiente institucional favorável", body: "Reformas: menos burocracia, segurança jurídica, tributação simples — sem isso, não floresce." },

  // ===== PSICOLOGIA (13 → 10) =====
  { id: 13, category: "psicologia", title: "As manadas estão sempre erradas nas grandes reversões", body: "Influenciado por Neill e Le Bon. Cultive independência mental — ouça a maioria, decida sozinho." },
  { id: 12, category: "psicologia", title: "O indivíduo é capaz de gerir sua própria liberdade", body: "Qualquer um pode 'ser seu próprio hedge fund' com disciplina e informação." },
  { id: 11, category: "psicologia", title: "Domine a energia do dinheiro", body: "Equilíbrio entre ganância e medo. Dinheiro deve servir à liberdade, não comandá-la." },
  { id: 10, category: "psicologia", title: "A mídia amplifica sentimentos em vez de informar fatos", body: "Use como indicador contrário (capas de revista). Seu último alerta foi sobre capa da Exame celebrando Ibovespa perto de 200k." },

  // ===== VIDA (9 → 1) =====
  { id: 9, category: "vida", title: "A vida não é um jogo de soma zero", body: "Mentalidade de abundância e trocas ganha-ganha." },
  { id: 8, category: "vida", title: "Se ver uma fraude, denuncie-a", body: "'Se você vê uma fraude e não grita fraude, você se torna uma fraude' (Taleb)." },
  { id: 7, category: "vida", title: "Invista primeiro em conhecimento de base", body: "Educação pelos primeiros princípios. Criou jogo sobre crises financeiras." },
  { id: 6, category: "vida", title: "Tome riscos e assuma a responsabilidade por eles", body: "'Pele em jogo' e soberania individual." },
  { id: 5, category: "vida", title: "Ame sua família mais do que o seu trabalho", body: "Amava profundamente Thaise e o filho Anthony." },
  { id: 4, category: "vida", title: "Tenha fé em Deus", body: "Espiritualizado, harmonizava raízes judaicas com fé discreta." },
  { id: 3, category: "vida", title: "Torça pelo sucesso dos outros", body: "Mentalidade de abundância — o jogo é maior que você." },
  { id: 2, category: "vida", title: "Seja sempre grato, pratique a gratidão", body: "Mantém perspectiva correta diante de qualquer cenário." },
  { id: 1, category: "vida", title: "Seja humilde perante a incerteza", body: "Melhor armadura contra a arrogância de achar que controlamos o destino." },
];

export function RytenbandLessons({
  highlight = [],
  defaultCategories,
  highlightOnly = false,
  title = "45 Lições de Richard Rytenband",
  subtitle = "Princípios de risco, convexidade, mercado e vida do fundador da Convex Research.",
  collapsedByDefault = false,
  showDaily = false,
}: Props) {
  const { toast } = useToast();
  const allCats = Object.keys(CATEGORY_META) as LessonCategory[];
  const [activeCats, setActiveCats] = useState<LessonCategory[]>(
    defaultCategories && defaultCategories.length > 0 ? defaultCategories : allCats
  );
  const [collapsed, setCollapsed] = useState(collapsedByDefault);

  // ===== Lição do Dia (determinística por data) =====
  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);
  const dailyLesson = useMemo(() => {
    let h = 0;
    for (let i = 0; i < todayKey.length; i++) h = (h * 31 + todayKey.charCodeAt(i)) >>> 0;
    return RYTENBAND_LESSONS[h % RYTENBAND_LESSONS.length];
  }, [todayKey]);
  const dailyReason = useMemo(() => {
    const cat = CATEGORY_META[dailyLesson.category].label;
    return `Lição sorteada para hoje (${todayKey}) — categoria ${cat}. Princípio do dia para fixar antes de qualquer decisão.`;
  }, [dailyLesson, todayKey]);

  const noteStorageKey = `rytenband:daily-note:${todayKey}:${dailyLesson.id}`;
  const [dailyNote, setDailyNote] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!showDaily) return;
    try {
      const raw = localStorage.getItem(noteStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setDailyNote(parsed.note || "");
        setSavedAt(parsed.savedAt || null);
      } else {
        setDailyNote("");
        setSavedAt(null);
      }
    } catch { /* noop */ }
  }, [noteStorageKey, showDaily]);

  const saveDailyNote = () => {
    const trimmed = dailyNote.trim().slice(0, 280);
    const stamp = new Date().toISOString();
    try {
      localStorage.setItem(noteStorageKey, JSON.stringify({ note: trimmed, savedAt: stamp, lessonId: dailyLesson.id }));
      setSavedAt(stamp);
      toast({ title: "Anotação salva", description: "Sua reflexão de hoje foi guardada localmente." });
    } catch {
      toast({ title: "Não foi possível salvar", description: "Armazenamento local indisponível.", variant: "destructive" });
    }
  };

  const highlightMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const h of highlight) m.set(h.id, h.reason);
    if (showDaily) m.set(dailyLesson.id, dailyReason);
    return m;
  }, [highlight, showDaily, dailyLesson.id, dailyReason]);

  const visibleLessons = useMemo(() => {
    let list = RYTENBAND_LESSONS;
    if (highlightOnly && highlight.length > 0) {
      list = list.filter(l => highlightMap.has(l.id));
    } else {
      list = list.filter(l => activeCats.includes(l.category));
    }
    // destacadas primeiro
    return [...list].sort((a, b) => {
      const ha = highlightMap.has(a.id) ? 0 : 1;
      const hb = highlightMap.has(b.id) ? 0 : 1;
      if (ha !== hb) return ha - hb;
      return b.id - a.id;
    });
  }, [activeCats, highlightOnly, highlight.length, highlightMap]);

  const toggleCat = (c: LessonCategory) => {
    setActiveCats(prev =>
      prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]
    );
  };

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-primary" />
            <div>
              <h3 className="text-sm font-bold text-foreground">{title}</h3>
              <p className="text-[11px] text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={() => setCollapsed(c => !c)}
          >
            {collapsed ? (
              <><ChevronDown className="w-3.5 h-3.5 mr-1" /> Expandir</>
            ) : (
              <><ChevronUp className="w-3.5 h-3.5 mr-1" /> Recolher</>
            )}
          </Button>
        </div>

        {showDaily && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-primary/40 bg-gradient-to-br from-primary/10 to-primary/5 p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-primary" />
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                  Lição do Dia
                </span>
                <Badge variant="outline" className="text-[9px] h-4 px-1.5">
                  {todayKey}
                </Badge>
              </div>
              <span className="text-[10px] text-muted-foreground">
                {CATEGORY_META[dailyLesson.category].emoji} {CATEGORY_META[dailyLesson.category].label} · Lição {String(dailyLesson.id).padStart(2, "0")}
              </span>
            </div>
            <p className="text-[13px] font-semibold text-foreground leading-snug">
              {dailyLesson.title}
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {dailyLesson.body}
            </p>
            <p className="text-[10.5px] text-primary/90 italic">
              {dailyReason}
            </p>

            <div className="pt-2 border-t border-primary/20 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-semibold text-foreground/80">
                  Sua anotação de hoje (até 280 caracteres)
                </label>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {dailyNote.length}/280
                </span>
              </div>
              <Textarea
                value={dailyNote}
                onChange={(e) => setDailyNote(e.target.value.slice(0, 280))}
                placeholder="Como esta lição se aplica ao seu dia? Que decisão ela ajusta?"
                className="min-h-[60px] text-[12px]"
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-muted-foreground">
                  {savedAt
                    ? `Salvo em ${new Date(savedAt).toLocaleString("pt-BR")}`
                    : "Não salvo ainda — registro local apenas."}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[10.5px]"
                    onClick={() => setDailyNote("")}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" /> Limpar
                  </Button>
                  <Button
                    size="sm"
                    className="h-7 px-2.5 text-[10.5px]"
                    onClick={saveDailyNote}
                    disabled={!dailyNote.trim()}
                  >
                    <Save className="w-3 h-3 mr-1" /> Salvar anotação
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {!collapsed && !highlightOnly && (
          <div className="flex flex-wrap gap-1.5">
            {allCats.map(c => {
              const active = activeCats.includes(c);
              return (
                <button
                  key={c}
                  onClick={() => toggleCat(c)}
                  className={`px-2 py-0.5 rounded-full text-[10px] border transition ${
                    active
                      ? "bg-primary/10 text-primary border-primary/40"
                      : "bg-secondary/40 text-muted-foreground border-border/40 hover:border-border"
                  }`}
                >
                  {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
                </button>
              );
            })}
          </div>
        )}

        {highlight.length > 0 && (
          <div className="rounded-md border border-primary/30 bg-primary/5 p-2.5 text-[11px] text-foreground/90 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
            <span>
              {highlight.length === 1
                ? "1 lição aplicada agora ao contexto deste módulo."
                : `${highlight.length} lições aplicadas agora ao contexto deste módulo.`}
              {" "}As destacadas aparecem primeiro com o motivo de uso.
            </span>
          </div>
        )}

        {!collapsed && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {visibleLessons.map((l, i) => {
              const reason = highlightMap.get(l.id);
              const isHighlighted = !!reason;
              return (
                <motion.div
                  key={l.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.015, 0.4) }}
                  className={`rounded-lg border p-2.5 space-y-1 ${
                    isHighlighted
                      ? "border-primary/50 bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.15)]"
                      : "border-border/50 bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                        Lição {String(l.id).padStart(2, "0")}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70 shrink-0">
                        · {CATEGORY_META[l.category].emoji} {CATEGORY_META[l.category].label}
                      </span>
                    </div>
                    {isHighlighted && (
                      <Badge variant="default" className="text-[9px] h-4 px-1.5 gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" /> Aplicada agora
                      </Badge>
                    )}
                  </div>
                  <p className="text-[12px] font-semibold text-foreground leading-snug">
                    {l.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {l.body}
                  </p>
                  {isHighlighted && (
                    <p className="text-[10.5px] text-primary/90 leading-relaxed pt-1 border-t border-primary/20 mt-1">
                      <span className="font-semibold">Por que agora:</span> {reason}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        <p className="text-[10px] text-muted-foreground/80 pt-1 border-t border-border/40">
          Compilado por Lucca Santos (@luccasantos_br) em homenagem a Richard Rytenband (Convex Research).
        </p>
      </CardContent>
    </Card>
  );
}

export default RytenbandLessons;
