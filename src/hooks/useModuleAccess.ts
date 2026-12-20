import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ModuleAccess {
  module_key: string;
  module_label: string;
  guest_allowed: boolean;
}

export const useModuleAccess = () => {
  return useQuery({
    queryKey: ["module_access"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("module_access")
        .select("module_key, module_label, guest_allowed");
      if (error) throw error;
      return (data || []) as ModuleAccess[];
    },
    staleTime: 60_000,
  });
};

export const useUserApproval = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user_approval", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("approved, is_guest, access_mode")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as { approved: boolean; is_guest: boolean; access_mode?: string | null } | null;
    },
  });
};

/**
 * Returns whether the current user can access a given module.
 * Regras (atualizadas):
 * - Admins: sempre liberado
 * - access_mode = 'paid' OR 'free' (cortesia admin): acesso integral
 * - Trial / paid_required / não-pagantes / convidados: apenas módulos guest_allowed
 *   (mas trial PRESERVA dados — somente convidados anônimos perdem ao sair)
 */
export const useCanAccessModule = (moduleKey: string) => {
  const { isAdmin, user } = useAuth();
  const modulesQuery = useModuleAccess();
  const approvalQuery = useUserApproval();
  const modules = modulesQuery.data;
  const approval = approvalQuery.data;

  if (isAdmin) return true;
  if (approval?.access_mode === "paid" || approval?.access_mode === "free") return true;
  // Enquanto o arquivo local ainda não respondeu, não trava a tela.
  if (user && (!modulesQuery.isFetched || !approvalQuery.isFetched)) return true;

  // Demais (trial, paid_required, pendente, convidado) → só guest_allowed
  const mod = modules?.find((m) => m.module_key === moduleKey);
  return mod?.guest_allowed ?? false;
};
