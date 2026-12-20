import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface ProcessResult {
  numeroProcesso?: string;
  classe?: { codigo?: number; nome?: string };
  assuntos?: Array<{ codigo?: number; nome?: string }>;
  orgaoJulgador?: { codigo?: number; nome?: string; codigoMunicipioIBGE?: number };
  dataAjuizamento?: string;
  movimentos?: Array<{
    codigo?: number;
    nome?: string;
    dataHora?: string;
    complementosTabelados?: Array<{ codigo?: number; descricao?: string; nome?: string; valor?: number }>;
  }>;
  grau?: string;
  nivelSigilo?: number;
  formato?: { codigo?: number; nome?: string };
  sistema?: { codigo?: number; nome?: string };
  tribunal?: string;
  _tribunal?: string;
  _segmento?: string;
  [key: string]: unknown;
}

export interface SearchParams {
  tipo: string;
  valor: string;
  filtros?: Record<string, unknown>;
  tribunais?: string[];
  forceRefresh?: boolean;
}

export interface SearchResult {
  resultados: ProcessResult[];
  total: number;
  cached: boolean;
  tempo_ms?: number;
  fontes_consultadas?: number;
  erros_parciais?: Array<{ tribunal: string; error: string }>;
  por_segmento?: Record<string, number>;
  por_tribunal?: Record<string, number>;
  query_hash?: string;
  aviso?: string;
}

export function useProcessSearch() {
  const { user } = useAuth();
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (params: SearchParams) => {
    if (!user) {
      toast.error('Faça login para buscar processos');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('consulta-processual-unificada', {
        body: params,
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      setResults(data as SearchResult);

      if (data?.aviso) {
        toast.warning(data.aviso, { duration: 8000 });
      }

      if (data?.cached) {
        toast.info('Resultado em cache (atualizado há menos de 6h)');
      }

      if (data?.erros_parciais?.length > 0 && data.erros_parciais.length > 3) {
        toast.warning(`${data.erros_parciais.length} fonte(s) com falha parcial`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro na busca';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const clearResults = useCallback(() => {
    setResults(null);
    setError(null);
  }, []);

  return { results, loading, error, search, clearResults };
}
