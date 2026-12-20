import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useTransactions = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*, categories(*), family_members(*)")
        .eq("user_id", user!.id)
        .order("date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};

interface TxInput {
  description: string;
  amount: number;
  type: string;
  category_id?: string | null;
  member_id?: string | null;
  bank_account_id?: string | null;
  date: string;
  due_date?: string | null;
  is_recurring?: boolean;
  recurring_type?: string | null;
  notes?: string | null;
  linked_bill_id?: string | null;
  is_virtual?: boolean;
}

export const useCreateTransaction = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (t: TxInput) => {
      const { data, error } = await supabase.from("transactions").insert({ ...t, user_id: user!.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};

interface TxUpdate {
  id: string;
  is_recurring?: boolean;
  recurring_type?: string | null;
  bank_account_id?: string | null;
  amount?: number;
  type?: string;
  description?: string;
  date?: string;
  due_date?: string | null;
  category_id?: string | null;
  member_id?: string | null;
  notes?: string | null;
  linked_bill_id?: string | null;
  is_virtual?: boolean;
}

export const useUpdateTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: TxUpdate) => {
      const { error } = await supabase.from("transactions").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};

export const useDeleteTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};
