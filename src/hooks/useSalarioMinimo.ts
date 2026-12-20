import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SALARIO_MINIMO_BRL } from '@/lib/salario-minimo';

export function useSalarioMinimo() {
  return useQuery({
    queryKey: ['app-config', 'salario_minimo_brl'],
    queryFn: async () => {
      const { data } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'salario_minimo_brl')
        .single();
      return data ? parseFloat(data.value) : SALARIO_MINIMO_BRL;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24h cache
    initialData: SALARIO_MINIMO_BRL,
  });
}
