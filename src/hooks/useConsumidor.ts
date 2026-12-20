import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

const invokeAction = async (action: string, payload: Record<string, unknown> = {}) => {
  const { data, error } = await supabase.functions.invoke("analyze-product", {
    body: { action, ...payload },
  });
  if (error) throw error;
  return data;
};

export const useFavorites = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["consumidor-favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_saved_products")
        .select("*, products_master(*, nutrition_facts(*), ingredient_profiles(*))")
        .eq("user_id", user!.id)
        .eq("is_favorite", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
};

export const useShoppingList = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["consumidor-shopping", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_saved_products")
        .select("*, products_master(*, nutrition_facts(*), ingredient_profiles(*))")
        .eq("user_id", user!.id)
        .eq("is_in_shopping_list", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
};

export const useRecentAnalyses = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["consumidor-analyses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analysis_runs")
        .select("*, products_master(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
  });
};

export const useAnalysisDetail = (id: string | null) => {
  return useQuery({
    queryKey: ["consumidor-analysis", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analysis_runs")
        .select("*, products_master(*, nutrition_facts(*), ingredient_profiles(*))")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
  });
};

export const useProductDetail = (id: string | null) => {
  return useQuery({
    queryKey: ["consumidor-product", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products_master")
        .select("*, nutrition_facts(*), ingredient_profiles(*), price_observations(*, retailers(*))")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
  });
};

export const useProductAnalysis = (productId: string | null) => {
  return useQuery({
    queryKey: ["consumidor-product-analysis", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analysis_runs")
        .select("*")
        .eq("product_id", productId!)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useAnalyzeProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { imagePaths: string[]; barcode?: string }) =>
      invokeAction("analyze", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consumidor-analyses"] }),
    onError: (e: Error) => toast({ title: "Erro na análise", description: e.message, variant: "destructive" }),
  });
};

export const useConfirmAnalysis = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { analysisRunId: string; editedPayload?: Record<string, unknown> }) =>
      invokeAction("confirm-analysis", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["consumidor-analyses"] });
      qc.invalidateQueries({ queryKey: ["consumidor-favorites"] });
      toast({ title: "Produto salvo com sucesso!" });
    },
    onError: (e: Error) => toast({ title: "Erro ao confirmar", description: e.message, variant: "destructive" }),
  });
};

export const useToggleFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => invokeAction("toggle-favorite", { productId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consumidor-favorites"] }),
  });
};

export const useToggleShoppingList = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => invokeAction("toggle-shopping-list", { productId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consumidor-shopping"] }),
  });
};

export const useCheckShoppingItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { productId: string; checked: boolean }) =>
      invokeAction("check-shopping-item", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consumidor-shopping"] }),
  });
};

export const useRefreshPrices = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => invokeAction("refresh-prices", { userId: user!.id }),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ["consumidor-favorites"] });
      qc.invalidateQueries({ queryKey: ["consumidor-shopping"] });
      toast({ title: "Preços atualizados", description: `${data?.updated || 0} itens verificados` });
    },
    onError: (e: Error) => toast({ title: "Erro ao atualizar", description: e.message, variant: "destructive" }),
  });
};
