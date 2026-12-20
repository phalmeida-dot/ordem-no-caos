import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserApproval } from "@/hooks/useModuleAccess";

export interface FeatureAccess {
  id: string;
  module_key: string;
  feature_key: string;
  feature_label: string;
  guest_allowed: boolean;
}

export const useFeatureAccess = (moduleKey?: string) => {
  return useQuery({
    queryKey: ["feature_access", moduleKey],
    queryFn: async () => {
      let q = supabase
        .from("feature_access")
        .select("id, module_key, feature_key, feature_label, guest_allowed")
        .order("feature_key");
      if (moduleKey) q = q.eq("module_key", moduleKey);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as FeatureAccess[];
    },
    staleTime: 60_000,
  });
};

/**
 * Check if the current user can access a specific feature within a module.
 * Admins and approved users always have access.
 * Guests/unapproved users only if guest_allowed is true for that feature.
 */
export const useCanAccessFeature = (featureKey: string) => {
  const { isAdmin } = useAuth();
  const featuresQuery = useFeatureAccess();
  const approvalQuery = useUserApproval();
  const features = featuresQuery.data;
  const approval = approvalQuery.data;

  if (isAdmin) return true;
  if (approval?.approved) return true;
  if (!featuresQuery.isFetched || !approvalQuery.isFetched) return true;

  const feat = features?.find((f) => f.feature_key === featureKey);
  return feat?.guest_allowed ?? false;
};
