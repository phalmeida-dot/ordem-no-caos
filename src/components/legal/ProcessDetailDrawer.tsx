import { useState, useCallback } from 'react';
import { X, Star, Clock, Users, FileText, Timer, Sparkles, Send, ExternalLink, Search, Copy, Download, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import type { ProcessResult } from '@/hooks/useProcessSearch';
import { useProcessAI } from '@/hooks/useProcessAI';
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  processo: ProcessResult | null;
  open: boolean;
  onClose: () => void;
  isFavorited: boolean;
  onToggleFavorite: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Resuma esse processo',
  'Quais são os prazos em aberto?',
  'O que aconteceu nas últimas movimentações?',
  'Qual é a fase atual?',
  'Há risco processual relevante?',
  'Quais providências imediatas são recomendadas?',
];

interface PrazoResult {
  data_base: string;
  data_vencimento: string;
  duracao_dias: number;
  tipo_contagem: string;
  dias_restantes: number;
  status: string;
  memoria_calculo: Array<{ dia: number; data: string; util: boolean; obs: string }>;
}

export function ProcessDetailDrawer({ processo, open, onClose, isFavorited, onToggleFavorite }: Props) {
  const isMobile = useIsMobile();
  const { messages, streaming, analyzeProcess, sendMessage, clearChat } = useProcessAI();
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState('movimentacoes');
  const [movFilter, setMovFilter] = useState('');

  // Prazo calculator state
  const [prazoDataBase, setPrazoDataBase] = useState('');
  const [prazoDias, setPrazoDias] = useState('15');
  const [prazoTipo, setPrazoTipo] = useState<'uteis' | 'corridos'>('uteis');
  const [prazoRecesso, setPrazoRecesso] = useState(true);
  const [prazoResult, setPrazoResult] = useState<PrazoResult | null>(null);
  const [prazoLoading, setPrazoLoading] = useState(false);

  if (!processo) return null;

  const classe = processo.classe?.nome || '—';
  const assunto = processo.assuntos?.[0]?.nome || '—';
  const orgao = processo.orgaoJulgador?.nome || '—';

  // Robust date parser supporting ISO, timestamp, and dd/mm/yyyy formats
  const parseBrDate = (value: unknown): number => {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    const str = String(value);
    const isoTry = Date.parse(str.replace(' ', 'T'));
    if (!Number.isNaN(isoTry)) return isoTry;
    const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!m) return 0;
    const [, dd, mm, yyyy, hh = '00', mi = '00', ss = '00'] = m;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(mi), Number(ss)).getTime();
  };

  // Sort movements: most recent first, with sequential tiebreaker
  const rawMovimentos = processo.movimentos || [];
  const movimentos = [...rawMovimentos].sort((a, b) => {
    const da = parseBrDate((a as Record<string, unknown>).dataHora || (a as Record<string, unknown>).data || (a as Record<string, unknown>).dataMovimento || (a as Record<string, unknown>).data_movimento);
    const db = parseBrDate((b as Record<string, unknown>).dataHora || (b as Record<string, unknown>).data || (b as Record<string, unknown>).dataMovimento || (b as Record<string, unknown>).data_movimento);
    if (db !== da) return db - da;
    const sa = Number((a as Record<string, unknown>).sequencial || (a as Record<string, unknown>).numeroSequencial || (a as Record<string, unknown>).seq || 0);
    const sb = Number((b as Record<string, unknown>).sequencial || (b as Record<string, unknown>).numeroSequencial || (b as Record<string, unknown>).seq || 0);
    return sb - sa;
  });

  const filteredMovimentos = movFilter
    ? movimentos.filter(m =>
        (m.nome || '').toLowerCase().includes(movFilter.toLowerCase()) ||
        (m.complementosTabelados || []).some(c => (c.nome || '').toLowerCase().includes(movFilter.toLowerCase()))
      )
    : movimentos;

  const handleAnalyze = () => {
    setActiveTab('ia');
    analyzeProcess(processo);
  };

  const handleSend = (msg?: string) => {
    const text = msg || chatInput.trim();
    if (!text) return;
    setChatInput('');
    if (messages.length === 0) {
      analyzeProcess(processo);
    } else {
      sendMessage(text, processo);
    }
  };

  const copyMovimentos = () => {
    const text = movimentos.map(m => {
      const date = m.dataHora ? new Date(m.dataHora).toLocaleString('pt-BR') : '';
      return `${date} - ${m.nome || ''}`;
    }).join('\n');
    navigator.clipboard.writeText(text);
    toast.success('Movimentações copiadas');
  };

  const calcularPrazo = async () => {
    if (!prazoDataBase) { toast.error('Informe a data-base'); return; }
    setPrazoLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('calcular-prazo-processual', {
        body: {
          dataBase: prazoDataBase,
          duracaoDias: parseInt(prazoDias) || 15,
          tipoContagem: prazoTipo,
          considerarRecesso: prazoRecesso,
          considerarFeriadosEstaduais: false,
        },
      });
      if (error) throw error;
      setPrazoResult(data as PrazoResult);
    } catch {
      toast.error('Erro ao calcular prazo');
    } finally {
      setPrazoLoading(false);
    }
  };

  const prazoStatusColor = (status: string) => {
    if (status === 'vencido') return 'bg-destructive/20 text-destructive border-destructive/30';
    if (status === 'vencendo') return 'bg-amber-500/20 text-amber-600 border-amber-500/30';
    return 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30';
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side={isMobile ? 'bottom' : 'right'} className={isMobile ? 'h-[95vh]' : 'sm:max-w-xl'}>
        <SheetHeader className="space-y-1">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-sm font-mono">{processo.numeroProcesso || '—'}</SheetTitle>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" className={isFavorited ? 'text-amber-500' : ''} onClick={onToggleFavorite}>
                <Star className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            <Badge variant="outline" className="text-[9px]">{processo._tribunal}</Badge>
            <Badge variant="secondary" className="text-[9px]">{classe}</Badge>
            <Badge variant="secondary" className="text-[9px]">{assunto}</Badge>
            {processo.grau && <Badge variant="secondary" className="text-[9px]">{processo.grau}</Badge>}
          </div>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4 flex flex-col flex-1 min-h-0">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="movimentacoes" className="text-[10px] gap-0.5">
              <Clock className="w-3 h-3" /> Mov.
            </TabsTrigger>
            <TabsTrigger value="partes" className="text-[10px] gap-0.5">
              <Users className="w-3 h-3" /> Info
            </TabsTrigger>
            <TabsTrigger value="prazos" className="text-[10px] gap-0.5">
              <Timer className="w-3 h-3" /> Prazos
            </TabsTrigger>
            <TabsTrigger value="ia" className="text-[10px] gap-0.5">
              <Sparkles className="w-3 h-3" /> IA
            </TabsTrigger>
          </TabsList>

          {/* Movimentações */}
          <TabsContent value="movimentacoes" className="flex-1 min-h-0">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[9px] text-muted-foreground">
                {movimentos.length} movimentações • Última atualização: {new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="flex gap-1 mb-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <Input
                  className="pl-7 h-7 text-xs"
                  placeholder="Filtrar movimentações..."
                  value={movFilter}
                  onChange={e => setMovFilter(e.target.value)}
                />
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={copyMovimentos} title="Copiar">
                <Copy className="w-3 h-3" />
              </Button>
            </div>
            <ScrollArea className="h-[calc(100vh-280px)]">
              {filteredMovimentos.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  {movimentos.length === 0 ? 'Sem movimentações disponíveis' : 'Nenhuma movimentação corresponde ao filtro'}
                </p>
              ) : (
                <div className="space-y-0 pr-2">
                  {filteredMovimentos.map((mov, idx) => (
                    <div key={idx} className="flex gap-2 pb-3 last:pb-0">
                      <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 mt-1" />
                        {idx < filteredMovimentos.length - 1 && <div className="w-0.5 flex-1 bg-border mt-1" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-muted-foreground">
                          {mov.dataHora ? new Date(mov.dataHora).toLocaleString('pt-BR') : '—'}
                        </p>
                        <p className="text-xs font-medium">{mov.nome || '—'}</p>
                        {mov.complementosTabelados && mov.complementosTabelados.length > 0 && (
                          <div className="mt-0.5 space-y-0.5">
                            {mov.complementosTabelados.map((c, ci) => (
                              <p key={ci} className="text-[10px] text-muted-foreground">
                                {c.nome}: {c.descricao}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Info/Partes */}
          <TabsContent value="partes" className="flex-1 min-h-0">
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-3 pr-2">
                <Card>
                  <CardContent className="p-3 space-y-2 text-xs">
                    <h4 className="font-semibold text-sm">Dados do Processo</h4>
                    <div className="grid grid-cols-1 gap-1.5">
                      <div><span className="text-muted-foreground">Número:</span> <span className="font-mono">{processo.numeroProcesso || '—'}</span></div>
                      <div><span className="text-muted-foreground">Tribunal:</span> {processo._tribunal || processo.tribunal || '—'}</div>
                      <div><span className="text-muted-foreground">Classe:</span> {classe} {processo.classe?.codigo ? `(${processo.classe.codigo})` : ''}</div>
                      <div><span className="text-muted-foreground">Assunto(s):</span> {processo.assuntos?.map(a => a.nome).join(', ') || '—'}</div>
                      <div><span className="text-muted-foreground">Órgão Julgador:</span> {orgao}</div>
                      <div><span className="text-muted-foreground">Grau:</span> {processo.grau || '—'}</div>
                      <div><span className="text-muted-foreground">Formato:</span> {processo.formato?.nome || '—'}</div>
                      <div><span className="text-muted-foreground">Sistema:</span> {processo.sistema?.nome || '—'}</div>
                      <div><span className="text-muted-foreground">Data de Ajuizamento:</span> {processo.dataAjuizamento ? new Date(processo.dataAjuizamento).toLocaleDateString('pt-BR') : '—'}</div>
                      <div><span className="text-muted-foreground">Sigilo:</span> {processo.nivelSigilo === 0 ? 'Público' : `Nível ${processo.nivelSigilo}`}</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-2 text-xs">
                    <h4 className="font-semibold text-sm">Partes</h4>
                    <p className="text-muted-foreground text-[10px]">
                      A API pública do DataJud não disponibiliza informações de partes processuais. 
                      Consulte o sistema do tribunal de origem para dados completos das partes.
                    </p>
                    <Button size="sm" variant="outline" className="w-full text-xs" onClick={handleAnalyze}>
                      <Sparkles className="w-3 h-3 mr-1" /> Analisar com IA
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 space-y-1.5 text-xs">
                    <h4 className="font-semibold text-sm">Resumo de Movimentações</h4>
                    <p className="text-muted-foreground">{movimentos.length} movimentações registradas</p>
                    {movimentos.length > 0 && (
                      <>
                        <p><span className="text-muted-foreground">Primeira:</span> {movimentos[movimentos.length - 1]?.dataHora ? new Date(movimentos[movimentos.length - 1].dataHora!).toLocaleDateString('pt-BR') : '—'}</p>
                        <p><span className="text-muted-foreground">Última:</span> {movimentos[0]?.dataHora ? new Date(movimentos[0].dataHora!).toLocaleDateString('pt-BR') : '—'}</p>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Prazos */}
          <TabsContent value="prazos" className="flex-1 min-h-0">
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-3 pr-2">
                <Button size="sm" variant="outline" className="w-full text-xs" onClick={handleAnalyze}>
                  <Sparkles className="w-3 h-3 mr-1" /> Detectar prazos com IA
                </Button>

                <Separator />

                <Card>
                  <CardContent className="p-3 space-y-3">
                    <h4 className="font-semibold text-sm flex items-center gap-1">
                      <Calendar className="w-4 h-4" /> Calculadora de Prazos
                    </h4>
                    <div className="space-y-2">
                      <div>
                        <Label className="text-[10px]">Data-base</Label>
                        <Input type="date" className="h-7 text-xs" value={prazoDataBase} onChange={e => setPrazoDataBase(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-[10px]">Dias</Label>
                          <Input type="number" className="h-7 text-xs" value={prazoDias} onChange={e => setPrazoDias(e.target.value)} min={1} />
                        </div>
                        <div>
                          <Label className="text-[10px]">Contagem</Label>
                          <Select value={prazoTipo} onValueChange={v => setPrazoTipo(v as 'uteis' | 'corridos')}>
                            <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="uteis">Dias úteis</SelectItem>
                              <SelectItem value="corridos">Dias corridos</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox id="recesso" checked={prazoRecesso} onCheckedChange={c => setPrazoRecesso(!!c)} />
                        <Label htmlFor="recesso" className="text-[10px]">Considerar recesso forense</Label>
                      </div>
                      <Button size="sm" className="w-full text-xs" onClick={calcularPrazo} disabled={prazoLoading}>
                        {prazoLoading ? 'Calculando...' : 'Calcular Prazo'}
                      </Button>
                    </div>

                    {prazoResult && (
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">Vencimento</span>
                          <Badge className={`text-[10px] ${prazoStatusColor(prazoResult.status)}`}>
                            {prazoResult.status === 'vencido' && <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />}
                            {prazoResult.status === 'pendente' && <CheckCircle className="w-2.5 h-2.5 mr-0.5" />}
                            {prazoResult.status.charAt(0).toUpperCase() + prazoResult.status.slice(1)}
                          </Badge>
                        </div>
                        <div className="text-xs space-y-0.5">
                          <p><b>Data de vencimento:</b> {new Date(prazoResult.data_vencimento + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                          <p><b>Dias restantes:</b> {prazoResult.dias_restantes}</p>
                          <p><b>Contagem:</b> {prazoResult.duracao_dias} dias {prazoResult.tipo_contagem}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          </TabsContent>

          {/* IA */}
          <TabsContent value="ia" className="flex-1 min-h-0 flex flex-col">
            <ScrollArea className="flex-1 h-[calc(100vh-300px)]">
              <div className="space-y-3 pr-2">
                {messages.length === 0 && !streaming && (
                  <div className="space-y-2">
                    <Button size="sm" variant="default" className="w-full text-xs" onClick={handleAnalyze}>
                      <Sparkles className="w-3 h-3 mr-1" /> Analisar processo com IA
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center">Ou faça uma pergunta:</p>
                    <div className="flex flex-wrap gap-1">
                      {SUGGESTED_QUESTIONS.map(q => (
                        <Button
                          key={q} size="sm" variant="outline"
                          className="h-auto text-[10px] py-1 px-2"
                          onClick={() => handleSend(q)}
                        >
                          {q}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg, idx) => (
                  <div key={idx} className={`text-xs ${msg.role === 'user' ? 'text-right' : ''}`}>
                    {msg.role === 'user' ? (
                      <div className="inline-block bg-primary text-primary-foreground rounded-lg px-3 py-2 max-w-[85%]">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="prose prose-xs dark:prose-invert max-w-full">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                ))}

                {streaming && messages.length === 0 && (
                  <div className="space-y-2">
                    <div className="h-4 w-3/4 animate-pulse bg-muted rounded" />
                    <div className="h-4 w-1/2 animate-pulse bg-muted rounded" />
                    <div className="h-4 w-5/6 animate-pulse bg-muted rounded" />
                  </div>
                )}
              </div>
            </ScrollArea>

            {(messages.length > 0 || streaming) && (
              <div className="flex gap-2 pt-2 border-t mt-2">
                <Input
                  placeholder="Pergunte sobre o processo..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  className="text-xs h-8"
                  disabled={streaming}
                />
                <Button size="icon" className="h-8 w-8 shrink-0" onClick={() => handleSend()} disabled={streaming || !chatInput.trim()}>
                  <Send className="w-3 h-3" />
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
