import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface FavoritoProcesso {
  id: string;
  numero_processo: string;
  tribunal: string;
  segmento: string | null;
  dados_resumo: Record<string, unknown>;
  ultima_visualizacao: string | null;
  created_at: string;
}

export function useProcessFavorites() {
  const { user } = useAuth();
  const [favoritos, setFavoritos] = useState<FavoritoProcesso[]>([]);
  const [loading, setLoading] = useState(true);
  const [favoritedSet, setFavoritedSet] = useState<Set<string>>(new Set());

  const buildKey = (num: string, tribunal: string) => `${num}__${tribunal}`;

  const fetchFavoritos = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    
    const { data, error } = await supabase
      .from('onc_processos_favoritos')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setFavoritos(data as unknown as FavoritoProcesso[]);
      setFavoritedSet(new Set(data.map((f: any) => buildKey(f.numero_processo, f.tribunal))));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchFavoritos(); }, [fetchFavoritos]);

  const isFavorited = useCallback((num: string, tribunal: string) => {
    return favoritedSet.has(buildKey(num, tribunal));
  }, [favoritedSet]);

  const toggleFavorite = useCallback(async (
    numero_processo: string,
    tribunal: string,
    segmento?: string,
    dados_resumo?: Record<string, unknown>,
  ) => {
    if (!user) return;

    try {
      const { data, error } = await supabase.functions.invoke('alternar-favorito-processo', {
        body: { numero_processo, tribunal, segmento, dados_resumo },
      });

      if (error) throw error;

      if (data?.favorited) {
        toast.success('Processo favoritado');
      } else {
        toast.success('Favorito removido');
      }

      await fetchFavoritos();
    } catch (e) {
      toast.error('Erro ao alterar favorito');
    }
  }, [user, fetchFavoritos]);

  return { favoritos, loading, isFavorited, toggleFavorite, refetch: fetchFavoritos };
}
