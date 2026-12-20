import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BankAccount {
  id: string;
  name: string;
  bank_name: string | null;
  account_type: string;
  agency: string | null;
  account_number: string | null;
  initial_balance: number;
  current_balance: number;
  currency: string;
  active: boolean;
  color: string | null;
  icon: string | null;
  notes: string | null;
  pix_key_type: string | null;
  pix_key: string | null;
}

export const useBankAccounts = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["bank_accounts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bank_accounts")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as BankAccount[];
    },
  });
};

export const useCreateBankAccount = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (a: Partial<BankAccount> & { name: string }) => {
      const { error } = await supabase.from("bank_accounts").insert({
        ...a,
        user_id: user!.id,
        current_balance: a.current_balance ?? a.initial_balance ?? 0,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank_accounts"] }),
  });
};

export const useUpdateBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BankAccount> & { id: string }) => {
      const { error } = await supabase.from("bank_accounts").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank_accounts"] }),
  });
};

export const useDeleteBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bank_accounts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank_accounts"] }),
  });
};
