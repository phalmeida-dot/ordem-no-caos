import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface FipeBrand { codigo: string; nome: string; }
interface FipeModel { codigo: number; nome: string; }
interface FipeYear { codigo: string; nome: string; }
interface FipePrice {
  Valor: string; Marca: string; Modelo: string; AnoModelo: number;
  Combustivel: string; CodigoFipe: string; MesReferencia: string;
  TipoVeiculo: number; SiglaCombustivel: string;
}

const invoke = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke("moto-search", { body });
  if (error) throw error;
  return data;
};

export const useMotoBrands = () =>
  useQuery<FipeBrand[]>({
    queryKey: ["moto-fipe-brands"],
    queryFn: () => invoke({ action: "brands" }),
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useMotoModels = (brandId: string | null) =>
  useQuery<{ modelos: FipeModel[]; anos: FipeYear[] }>({
    queryKey: ["moto-fipe-models", brandId],
    queryFn: () => invoke({ action: "models", brandId }),
    enabled: !!brandId,
    staleTime: 1000 * 60 * 60,
  });

export const useMotoYears = (brandId: string | null, modelId: string | null) =>
  useQuery<FipeYear[]>({
    queryKey: ["moto-fipe-years", brandId, modelId],
    queryFn: () => invoke({ action: "years", brandId, modelId }),
    enabled: !!brandId && !!modelId,
    staleTime: 1000 * 60 * 60,
  });

export const useMotoPrice = (brandId: string | null, modelId: string | null, yearId: string | null) =>
  useQuery<FipePrice>({
    queryKey: ["moto-fipe-price", brandId, modelId, yearId],
    queryFn: () => invoke({ action: "price", brandId, modelId, yearId }),
    enabled: !!brandId && !!modelId && !!yearId,
    staleTime: 1000 * 60 * 30,
  });

export const useMotoAiAnalysis = () =>
  useMutation({
    mutationFn: (params: { vehicles: any[]; query?: string }) =>
      invoke({ action: "ai-analysis", ...params }),
  });

export const useMotoAiSearch = () =>
  useMutation({
    mutationFn: (query: string) => invoke({ action: "ai-search", query }),
  });

export const useMotoFavorites = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["moto-favorites", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("moto_favorites" as any)
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });
};

export const useAddMotoFavorite = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fav: {
      brand: string; model: string; year_label: string;
      fipe_code: string; fipe_price: number; brand_code: string;
      model_code: string; year_code: string; fuel: string;
    }) => {
      const { error } = await supabase.from("moto_favorites" as any).insert({ ...fav, user_id: user!.id } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["moto-favorites"] }),
  });
};

export const useRemoveMotoFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("moto_favorites" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["moto-favorites"] }),
  });
};

export const useMotoProfile = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["moto-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("moto_profiles" as any)
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
    enabled: !!user,
  });
};

export const useSaveMotoProfile = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: { city: string; state: string; current_vehicle: any; preferences: any }) => {
      const { error } = await supabase.from("moto_profiles" as any).upsert(
        { ...profile, user_id: user!.id, updated_at: new Date().toISOString() } as any,
        { onConflict: "user_id" }
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["moto-profile"] }),
  });
};
