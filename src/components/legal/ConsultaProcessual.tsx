import { useState, useCallback, useEffect, useRef } from 'react';
import { ProcessSearchBar } from './ProcessSearchBar';
import { ProcessFavorites } from './ProcessFavorites';
import { ProcessResultCards } from './ProcessResultCards';
import { ProcessDetailDrawer } from './ProcessDetailDrawer';
import { useProcessSearch, type ProcessResult, type SearchParams } from '@/hooks/useProcessSearch';
import { useProcessFavorites, type FavoritoProcesso } from '@/hooks/useProcessFavorites';
import { Separator } from '@/components/ui/separator';

export function ConsultaProcessual() {
  const { results, loading, error, search, clearResults } = useProcessSearch();
  const { favoritos, loading: favLoading, isFavorited, toggleFavorite, refetch } = useProcessFavorites();
  const [selectedProcess, setSelectedProcess] = useState<ProcessResult | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pendingDetailRef = useRef<string | null>(null);

  // When results arrive and we have a pending detail open, update the selected process with fresh data
  useEffect(() => {
    if (pendingDetailRef.current && results && !loading) {
      const numero = pendingDetailRef.current;
      const fresh = results.resultados.find(r => r.numeroProcesso === numero);
      if (fresh) {
        setSelectedProcess(fresh);
      }
      pendingDetailRef.current = null;
    }
  }, [results, loading]);

  const handleSearch = useCallback((params: SearchParams) => {
    search(params);
  }, [search]);

  const handleOpenDetail = useCallback((processo: ProcessResult) => {
    // Force refetch from DataJud for fresh movements
    if (processo.numeroProcesso) {
      pendingDetailRef.current = processo.numeroProcesso;
      search({ tipo: 'numero', valor: processo.numeroProcesso, forceRefresh: true });
    }
    setSelectedProcess(processo);
    setDrawerOpen(true);
  }, [search]);

  const handleOpenFavorite = useCallback((fav: FavoritoProcesso) => {
    const processo: ProcessResult = {
      numeroProcesso: fav.numero_processo,
      _tribunal: fav.tribunal,
      _segmento: fav.segmento || undefined,
      classe: fav.dados_resumo?.classe ? { nome: fav.dados_resumo.classe as string } : undefined,
      assuntos: fav.dados_resumo?.assunto ? [{ nome: fav.dados_resumo.assunto as string }] : undefined,
      orgaoJulgador: fav.dados_resumo?.orgao ? { nome: fav.dados_resumo.orgao as string } : undefined,
      movimentos: [],
    };
    pendingDetailRef.current = fav.numero_processo;
    search({ tipo: 'numero', valor: fav.numero_processo, forceRefresh: true });
    setSelectedProcess(processo);
    setDrawerOpen(true);
  }, [search]);

  const handleToggleFavoriteFromResult = useCallback((processo: ProcessResult) => {
    toggleFavorite(
      processo.numeroProcesso || '',
      processo._tribunal || '',
      processo._segmento,
      {
        classe: processo.classe?.nome,
        assunto: processo.assuntos?.[0]?.nome,
        orgao: processo.orgaoJulgador?.nome,
        ultima_movimentacao: processo.movimentos?.[0]?.nome,
        partes: (processo as Record<string, unknown>).partes,
      }
    );
  }, [toggleFavorite]);

  const handleAnalyzeFavorite = useCallback((fav: FavoritoProcesso) => {
    handleOpenFavorite(fav);
  }, [handleOpenFavorite]);

  const handleAnalyzeResult = useCallback((processo: ProcessResult) => {
    handleOpenDetail(processo);
  }, [handleOpenDetail]);

  return (
    <div className="space-y-4">
      <ProcessSearchBar onSearch={handleSearch} loading={loading} onClear={clearResults} />

      <ProcessFavorites
        favoritos={favoritos}
        loading={favLoading}
        onOpen={handleOpenFavorite}
        onRemove={(num, tribunal) => toggleFavorite(num, tribunal)}
        onAnalyze={handleAnalyzeFavorite}
      />

      <Separator />

      <ProcessResultCards
        results={results}
        loading={loading}
        error={error}
        isFavorited={isFavorited}
        onToggleFavorite={handleToggleFavoriteFromResult}
        onOpenDetail={handleOpenDetail}
        onAnalyze={handleAnalyzeResult}
      />

      <ProcessDetailDrawer
        processo={selectedProcess}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); pendingDetailRef.current = null; }}
        isFavorited={selectedProcess ? isFavorited(selectedProcess.numeroProcesso || '', selectedProcess._tribunal || '') : false}
        onToggleFavorite={() => {
          if (selectedProcess) {
            handleToggleFavoriteFromResult(selectedProcess);
          }
        }}
      />
    </div>
  );
}
