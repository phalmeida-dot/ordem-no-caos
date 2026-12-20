import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useElecProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["elec-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("electronics_profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      return data;
    },
  });
}

export function useUpsertElecProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: { cep?: string; city?: string; state?: string }) => {
      const { data: existing } = await supabase
        .from("electronics_profiles")
        .select("id")
        .eq("user_id", user!.id)
        .maybeSingle();

      if (existing) {
        const { data, error } = await supabase
          .from("electronics_profiles")
          .update({ ...profile, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("electronics_profiles")
          .insert({ user_id: user!.id, ...profile })
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["elec-profile"] }),
  });
}

export function useElecRecommendations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["elec-recommendations", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("electronics_recommendations")
        .select("*")
        .eq("user_id", user!.id)
        .order("need_score", { ascending: false });
      return data || [];
    },
  });
}

export function useUpsertRecommendations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (recs: Array<{ category: string; need_score: number; reason_ai: string; top_products: any[] }>) => {
      // Delete old recs first
      await supabase.from("electronics_recommendations").delete().eq("user_id", user!.id);
      const rows = recs.map((r) => ({ ...r, user_id: user!.id }));
      const { error } = await supabase.from("electronics_recommendations").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["elec-recommendations"] }),
  });
}

export function useElecPrices(category?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["elec-prices", user?.id, category],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase
        .from("electronics_prices")
        .select("*")
        .eq("user_id", user!.id)
        .order("fetched_at", { ascending: false })
        .limit(50);
      if (category) q = q.eq("category", category);
      const { data } = await q;
      return data || [];
    },
  });
}

export function useElecChatMessages() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["elec-chat", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("electronics_chat_messages")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: true })
        .limit(100);
      return data || [];
    },
  });
}

export function useSendElecChat() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase
        .from("electronics_chat_messages")
        .insert({ user_id: user!.id, role: "user", content });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["elec-chat"] }),
  });
}

export function useSaveElecChatReply() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase
        .from("electronics_chat_messages")
        .insert({ user_id: user!.id, role: "assistant", content });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["elec-chat"] }),
  });
}

export function useClearElecChat() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("electronics_chat_messages").delete().eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["elec-chat"] }),
  });
}

export function useElecYtReviews(productName?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["elec-yt-reviews", user?.id, productName],
    enabled: !!user && !!productName,
    queryFn: async () => {
      const { data } = await supabase
        .from("electronics_yt_reviews")
        .select("*")
        .eq("user_id", user!.id)
        .ilike("product_name", `%${productName}%`)
        .order("created_at", { ascending: false })
        .limit(9);
      return data || [];
    },
  });
}
