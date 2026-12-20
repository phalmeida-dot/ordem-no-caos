import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BillItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  amount: number;
  type: "income" | "expense";
  due_date: string | null;
  status: "pending" | "paid" | "overdue" | "cancelled";
  category: string | null;
  bank_account_id: string | null;
  transaction_id: string | null;
  recurring: boolean;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
}

export const useBillsChecklist = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["bills_checklist", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bills_checklist")
        .select("*")
        .eq("user_id", user!.id)
        .order("due_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data as BillItem[];
    },
  });
};

export const useCreateBill = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (b: Partial<BillItem> & { title: string; amount: number; type: "income" | "expense" }) => {
      const { error } = await supabase.from("bills_checklist").insert({ ...b, user_id: user!.id } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bills_checklist"] }),
  });
};

export const useUpdateBill = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BillItem> & { id: string }) => {
      const { error } = await supabase.from("bills_checklist").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bills_checklist"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};

export const useDeleteBill = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bills_checklist").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bills_checklist"] }),
  });
};

/**
 * Marca um item como pago/recebido e (opcionalmente) gera a transação real.
 * O parâmetro `bankAccountId` permite sobrescrever a conta vinculada ao bill,
 * `categoryId` registra a categoria do livro-razão e `newDueDate` atualiza o
 * vencimento (útil para recorrentes).
 */
export const useMarkBillPaid = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({
      bill,
      generateTransaction = true,
      paymentDate,
      bankAccountId,
      categoryId,
      newDueDate,
    }: {
      bill: BillItem;
      generateTransaction?: boolean;
      paymentDate?: string;
      bankAccountId?: string | null;
      categoryId?: string | null;
      newDueDate?: string | null;
    }) => {
      let transaction_id: string | null = bill.transaction_id;
      const effectiveAccount = bankAccountId !== undefined ? bankAccountId : bill.bank_account_id;

      if (generateTransaction && !bill.transaction_id) {
        const { data: tx, error: txErr } = await supabase
          .from("transactions")
          .insert({
            user_id: user!.id,
            description: bill.title,
            amount: bill.amount,
            type: bill.type,
            date: paymentDate || new Date().toISOString().split("T")[0],
            bank_account_id: effectiveAccount,
            category_id: categoryId || null,
            notes: bill.notes ? `[Checklist] ${bill.notes}` : "[Checklist]",
          })
          .select()
          .single();
        if (txErr) throw txErr;
        transaction_id = tx.id;
      }

      const updates: Record<string, unknown> = {
        status: "paid",
        paid_at: new Date().toISOString(),
        transaction_id,
      };
      // Sincroniza conta bancária do bill se o usuário escolheu uma diferente
      if (bankAccountId !== undefined && bankAccountId !== bill.bank_account_id) {
        updates.bank_account_id = bankAccountId;
      }
      if (newDueDate) {
        updates.due_date = newDueDate;
      }

      const { error } = await supabase
        .from("bills_checklist")
        .update(updates)
        .eq("id", bill.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bills_checklist"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};

export const useUnmarkBillPaid = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ bill, deleteTransaction = false }: { bill: BillItem; deleteTransaction?: boolean }) => {
      if (deleteTransaction && bill.transaction_id) {
        await supabase.from("transactions").delete().eq("id", bill.transaction_id);
      }
      const { error } = await supabase
        .from("bills_checklist")
        .update({ status: "pending", paid_at: null, transaction_id: deleteTransaction ? null : bill.transaction_id })
        .eq("id", bill.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bills_checklist"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
    },
  });
};
