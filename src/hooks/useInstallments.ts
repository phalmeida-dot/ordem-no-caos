import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Installment {
  id: string;
  name: string;
  description: string | null;
  total_amount: number;
  installment_count: number;
  installment_amount: number;
  start_date: string;
  payment_method: string;
  status: string;
  created_at: string;
}

export const useInstallments = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["installments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installments")
        .select("*, categories(*), family_members(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};

export const useCreateInstallment = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (inst: { name: string; description?: string | null; total_amount: number; installment_count: number; installment_amount: number; start_date: string; payment_method: string; member_id?: string | null; category_id?: string | null; status?: string }) => {
      const { error } = await supabase.from("installments").insert({ ...inst, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["installments"] }),
  });
};

export const useUpdateInstallment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from("installments").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["installments"] }),
  });
};

export const useDeleteInstallment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("installments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["installments"] }),
  });
};

export const getInstallmentProgress = (inst: Installment) => {
  const start = new Date(inst.start_date);
  const now = new Date();
  const monthsDiff = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  const paid = Math.min(Math.max(monthsDiff + 1, 0), inst.installment_count);
  const remaining = inst.installment_count - paid;
  return {
    paidInstallments: paid,
    remainingInstallments: remaining,
    paidAmount: paid * inst.installment_amount,
    remainingAmount: remaining * inst.installment_amount,
    progress: (paid / inst.installment_count) * 100,
    isCompleted: paid >= inst.installment_count,
  };
};
