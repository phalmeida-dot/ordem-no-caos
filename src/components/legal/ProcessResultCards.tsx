import { Star, Sparkles, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ProcessResult, SearchResult } from '@/hooks/useProcessSearch';

const SEGMENTO_LABELS: Record<string, string> = {
  estadual: 'Justiça Estadual',
  federal: 'Justiça Federal',
  trabalho: 'Justiça do Trabalho',
  eleitoral: 'Justiça Eleitoral',
  superior: 'Tribunais Superiores',
  militar: 'Justiça Militar',
  outro: 'Outros',
};

interface Props {
  results: SearchResult | null;
  loading: boolean;
  error: string | null;
  isFavorited: (num: string, tribunal: string) => boolean;
  onToggleFavorite: (processo: ProcessResult) => void;
  onOpenDetail: (processo: ProcessResult) => void;
  onAnalyze: (processo: ProcessResult) => void;
}

function ProcessCard({
  processo, favorited, onToggleFavorite, onOpenDetail, onAnalyze,
}: {
  processo: ProcessResult; favorited: boolean;
  onToggleFavorite: () => void; onOpenDetail: () => void; onAnalyze: () => void;
}) {
  const classe = processo.classe?.nome || '—';
  const assunto = processo.assuntos?.[0]?.nome || '—';
  const orgao = processo.orgaoJulgador?.nome || '—';
  const dataAj = processo.dataAjuizamento
    ? new Date(processo.dataAjuizamento).toLocaleDateString('pt-BR')
    : '—';
  const parseMovDate = (m: Record<string, unknown>) => {
    const raw = m.dataHora || m.dataMovimento || m.data || m.timestamp || m.dtMovimento || 0;
    return typeof raw === 'string' ? Date.parse(raw.replace(' ', 'T')) : new Date(raw as string | number | Date).getTime();
  };
  const movimentosOrdenados = [...(processo.movimentos || [])].sort(
    (a, b) => (parseMovDate(b) || 0) - (parseMovDate(a) || 0)
  );
  const ultimaMov = (processo as Record<string, unknown>).ultimaMovimentacao as typeof movimentosOrdenados[0] || movimentosOrdenados[0];

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-mono font-bold truncate">{processo.numeroProcesso || '—'}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Badge variant="outline" className="text-[9px] px-1 py-0">{processo._tribunal}</Badge>
              <Badge variant="secondary" className="text-[9px] px-1 py-0">{SEGMENTO_LABELS[processo._segmento || ''] || processo._segmento}</Badge>
            </div>
          </div>
          <Button
            size="icon" variant="ghost"
            className={`h-7 w-7 shrink-0 ${favorited ? 'text-amber-500' : 'text-muted-foreground'}`}
            onClick={onToggleFavorite}
          >
            <Star className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
          <span><b>Classe:</b> {classe}</span>
          <span><b>Assunto:</b> {assunto}</span>
          <span><b>Órgão:</b> {orgao}</span>
          <span><b>Distribuição:</b> {dataAj}</span>
        </div>

        {ultimaMov && (
          <div className="text-[10px] p-1.5 rounded bg-muted/50 truncate">
            <span className="text-muted-foreground">Última mov.: </span>
            {ultimaMov.nome || '—'}
            {ultimaMov.dataHora && (
              <span className="text-muted-foreground ml-1">
                ({new Date(ultimaMov.dataHora).toLocaleDateString('pt-BR')})
              </span>
            )}
          </div>
        )}

        <div className="flex gap-1 pt-1">
          <Button size="sm" variant="outline" className="h-6 text-[10px] flex-1" onClick={onOpenDetail}>
            <Eye className="w-3 h-3 mr-0.5" /> Detalhes
          </Button>
          <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={onAnalyze}>
            <Sparkles className="w-3 h-3 mr-0.5" /> IA
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ProcessResultCards({ results, loading, error, isFavorited, onToggleFavorite, onOpenDetail, onAnalyze }: Props) {
  const [openSegmentos, setOpenSegmentos] = useState<Set<string>>(new Set(['estadual', 'federal', 'trabalho', 'superior']));

  if (loading) {
    return (
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-36 rounded-lg animate-pulse bg-muted" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-muted-foreground">Pesquise processos usando a barra acima.</p>
        <p className="text-xs text-muted-foreground mt-1">Consulta unificada em bases públicas do CNJ/DataJud.</p>
      </div>
    );
  }

  if (results.total === 0) {
    return (
      <div className="text-center py-8 space-y-2">
        <p className="text-sm text-muted-foreground">Nenhum processo encontrado.</p>
        <p className="text-xs text-muted-foreground">Tente refinar os termos de busca.</p>
        {results.aviso && (
          <p className="text-xs text-amber-500 bg-amber-500/10 rounded p-2 max-w-md mx-auto">{results.aviso}</p>
        )}
      </div>
    );
  }

  const grouped: Record<string, ProcessResult[]> = {};
  for (const r of results.resultados) {
    const seg = r._segmento || 'outro';
    if (!grouped[seg]) grouped[seg] = [];
    grouped[seg].push(r);
  }

  const toggleSegmento = (seg: string) => {
    setOpenSegmentos(prev => {
      const next = new Set(prev);
      if (next.has(seg)) next.delete(seg); else next.add(seg);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-[10px]">
        <Badge variant="outline">{results.total} processos</Badge>
        {results.cached && <Badge variant="secondary">Cache</Badge>}
        {results.tempo_ms && <Badge variant="secondary">{results.tempo_ms}ms</Badge>}
        {results.fontes_consultadas && <Badge variant="secondary">{results.fontes_consultadas} fontes</Badge>}
        {results.erros_parciais && results.erros_parciais.length > 0 && (
          <Badge variant="destructive">{results.erros_parciais.length} falhas</Badge>
        )}
      </div>

      {results.aviso && (
        <p className="text-xs text-amber-500 bg-amber-500/10 rounded p-2">{results.aviso}</p>
      )}

      {Object.entries(grouped).map(([segmento, processos]) => (
        <Collapsible key={segmento} open={openSegmentos.has(segmento)} onOpenChange={() => toggleSegmento(segmento)}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-muted/50 transition-colors">
            <span className="text-sm font-medium">
              {SEGMENTO_LABELS[segmento] || segmento}
              <Badge variant="secondary" className="ml-2 text-[9px]">{processos.length}</Badge>
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${openSegmentos.has(segmento) ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 mt-2">
              {processos.map((p, idx) => (
                <ProcessCard
                  key={`${p.numeroProcesso}-${idx}`}
                  processo={p}
                  favorited={isFavorited(p.numeroProcesso || '', p._tribunal || '')}
                  onToggleFavorite={() => onToggleFavorite(p)}
                  onOpenDetail={() => onOpenDetail(p)}
                  onAnalyze={() => onAnalyze(p)}
                />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
