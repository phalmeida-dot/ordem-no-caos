import { Star, Clock, ExternalLink, Bell, AlertTriangle, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { FavoritoProcesso } from '@/hooks/useProcessFavorites';

interface Props {
  favoritos: FavoritoProcesso[];
  loading: boolean;
  onOpen: (fav: FavoritoProcesso) => void;
  onRemove: (num: string, tribunal: string) => void;
  onAnalyze: (fav: FavoritoProcesso) => void;
}

export function ProcessFavorites({ favoritos, loading, onOpen, onRemove, onAnalyze }: Props) {
  if (loading) {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Favoritos
        </h3>
        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (favoritos.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center">
        <Star className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
        <p className="text-sm text-muted-foreground">
          Você ainda não favoritou processos. Favorite processos para acessá-los rapidamente aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold flex items-center gap-1.5">
        <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Favoritos
        <Badge variant="secondary" className="text-[10px]">{favoritos.length}</Badge>
      </h3>
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {favoritos.map(fav => {
          const resumo = fav.dados_resumo || {};
          const hasNewMov = resumo.nova_movimentacao as boolean;
          const hasPrazoUrgente = resumo.prazo_urgente as boolean;

          return (
            <Card key={fav.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-mono font-semibold truncate">
                      {fav.numero_processo}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{fav.tribunal?.toUpperCase()}</p>
                  </div>
                  <div className="flex gap-1">
                    {hasPrazoUrgente && (
                      <Badge variant="destructive" className="text-[9px] px-1 py-0">
                        <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> Prazo
                      </Badge>
                    )}
                    {hasNewMov && (
                      <Badge className="text-[9px] px-1 py-0 bg-emerald-500/20 text-emerald-600 border-emerald-500/30">
                        <Bell className="w-2.5 h-2.5 mr-0.5" /> Novo
                      </Badge>
                    )}
                  </div>
                </div>

                {(resumo.classe as string) && (
                  <p className="text-[10px] text-muted-foreground truncate">{resumo.classe as string}</p>
                )}

                {Array.isArray(resumo.partes) && resumo.partes.length > 0 && (
                  <div className="text-[10px] text-muted-foreground space-y-0.5">
                    {(resumo.partes as Array<Record<string, unknown>>).slice(0, 4).map((p, i) => (
                      <p key={i} className="truncate">
                        <span className="font-medium text-foreground/70">{(p.polo as string) || (p.tipoParte as string) || 'Parte'}:</span>{' '}
                        {p.nome as string}
                      </p>
                    ))}
                  </div>
                )}

                {(resumo.ultima_movimentacao as string) && (
                  <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5 shrink-0" /> {resumo.ultima_movimentacao as string}
                  </p>
                )}

                <div className="flex gap-1 pt-1">
                  <Button size="sm" variant="outline" className="h-6 text-[10px] flex-1" onClick={() => onOpen(fav)}>
                    <ExternalLink className="w-3 h-3 mr-0.5" /> Abrir
                  </Button>
                  <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => onAnalyze(fav)}>
                    <Sparkles className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-[10px] text-amber-500"
                    onClick={() => onRemove(fav.numero_processo, fav.tribunal)}
                  >
                    <Star className="w-3 h-3 fill-current" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
