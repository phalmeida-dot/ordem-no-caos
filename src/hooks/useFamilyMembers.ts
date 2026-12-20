import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useFamilyMembers = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["family_members", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("family_members")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
};

export const useCreateFamilyMember = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (m: {
      name: string;
      relationship?: string;
      employment_type?: string;
      country?: string;
      monthly_income_brl?: number;
    }) => {
      const { error } = await supabase.from("family_members").insert({
        name: m.name,
        relationship: m.relationship || null,
        employment_type: m.employment_type || "CLT",
        country: m.country || "BR",
        monthly_income_brl: m.monthly_income_brl || 0,
        user_id: user!.id,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["family_members"] }),
  });
};

export const useUpdateFamilyMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (m: {
      id: string;
      name: string;
      relationship?: string;
      employment_type?: string;
      country?: string;
      monthly_income_brl?: number;
    }) => {
      const { id, ...updates } = m;
      const { error } = await supabase
        .from("family_members")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["family_members"] }),
  });
};

export const useDeleteFamilyMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("family_members")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["family_members"] }),
  });
};

export const useDeleteAllFamilyMembers = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("family_members")
        .delete()
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["family_members"] }),
  });
};
