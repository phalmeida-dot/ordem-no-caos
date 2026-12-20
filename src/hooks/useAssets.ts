import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const ASSET_TYPES = [
  "Imóvel - Casa", "Imóvel - Apartamento", "Imóvel - Terreno",
  "Veículo - Carro", "Veículo - Moto", "Veículo - Outro",
  "Título Público", "Título Privado", "Joia/Arte", "Outro"
];

export const useAssets = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["assets", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assets" as any)
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
};

export const useCreateAsset = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (a: { name: string; type: string; estimated_value_brl: number; purchase_date?: string | null; purchase_value_brl?: number; notes?: string | null }) => {
      const { error } = await supabase.from("assets" as any).insert({ ...a, user_id: user!.id } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets"] }),
  });
};

export const useDeleteAsset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("assets" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets"] }),
  });
};
