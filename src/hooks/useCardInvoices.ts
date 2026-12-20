import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface CardInvoice {
  id: string;
  user_id: string;
  file_name: string;
  bank: string | null;
  card_brand: string | null;
  reference_month: number;
  reference_year: number;
  due_date: string | null;
  total_amount: number | null;
  file_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export const useCardInvoices = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["card_invoices", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("card_invoices")
        .select("*")
        .eq("user_id", user!.id)
        .order("reference_year", { ascending: false })
        .order("reference_month", { ascending: false });
      if (error) throw error;
      return data as CardInvoice[];
    },
  });
};

export const useCreateCardInvoice = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (inv: Partial<CardInvoice>) => {
      const { data, error } = await supabase
        .from("card_invoices")
        .insert({ ...inv, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data as CardInvoice;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["card_invoices"] }),
  });
};

export const useUpdateCardInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from("card_invoices").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["card_invoices"] }),
  });
};

export const useDeleteCardInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, cascade }: { id: string; cascade: boolean }) => {
      if (cascade) {
        // Delete all transactions linked to this invoice
        await supabase.from("transactions").delete().eq("invoice_id", id);
        // Delete all installments linked to this invoice
        await supabase.from("installments").delete().eq("invoice_id", id);
      }
      const { error } = await supabase.from("card_invoices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["card_invoices"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["installments"] });
    },
  });
};

export const useInvoiceTransactions = (invoiceId: string | null) => {
  return useQuery({
    queryKey: ["invoice_transactions", invoiceId],
    enabled: !!invoiceId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("invoice_id", invoiceId!)
        .order("date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};
