import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useHouseholdProfile = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["household_profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("household_profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useUpsertHouseholdProfile = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (profile: {
      family_members_count: number;
      employment_type: string;
      main_country: string;
      monthly_income_brl: number;
      monthly_income_usd: number;
      net_worth_brl: number;
      net_worth_usd: number;
      tax_regime_br: string;
      tax_regime_us?: string;
    }) => {
      const { data: existing } = await supabase
        .from("household_profiles")
        .select("id")
        .eq("user_id", user!.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("household_profiles")
          .update({ ...profile, last_updated: new Date().toISOString() })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("household_profiles")
          .insert({ ...profile, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["household_profile"] }),
  });
};
