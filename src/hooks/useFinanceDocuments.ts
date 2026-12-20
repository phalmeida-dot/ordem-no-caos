import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type FinanceDocType =
  | "boleto_carro"
  | "boleto_imovel"
  | "boleto_cartao"
  | "boleto_geral"
  | "contrato"
  | "comprovante"
  | "fatura"
  | "imposto"
  | "outros";

export interface FinanceDocument {
  id: string;
  user_id: string;
  title: string;
  doc_type: FinanceDocType;
  description: string | null;
  due_date: string | null;
  amount: number | null;
  storage_path: string;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  linked_bill_id: string | null;
  status: "pendente" | "pago" | "arquivado";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const DOC_TYPE_LABEL: Record<FinanceDocType, string> = {
  boleto_carro: "Boleto • Veículo",
  boleto_imovel: "Boleto • Imóvel",
  boleto_cartao: "Boleto • Cartão",
  boleto_geral: "Boleto • Geral",
  contrato: "Contrato",
  comprovante: "Comprovante",
  fatura: "Fatura",
  imposto: "Imposto / Tributo",
  outros: "Outros",
};

export function useFinanceDocuments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["finance_documents", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("finance_documents" as any)
        .select("*")
        .eq("user_id", user!.id)
        .order("due_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data as any[]) as FinanceDocument[];
    },
  });
}

export function useUploadFinanceDocument() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      file: File;
      title: string;
      doc_type: FinanceDocType;
      description?: string;
      due_date?: string | null;
      amount?: number | null;
      linked_bill_id?: string | null;
      notes?: string | null;
    }) => {
      const safeName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${user!.id}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from("finance-documents")
        .upload(path, input.file, { contentType: input.file.type, upsert: false });
      if (upErr) throw upErr;

      const { error: insErr } = await supabase.from("finance_documents" as any).insert({
        user_id: user!.id,
        title: input.title,
        doc_type: input.doc_type,
        description: input.description || null,
        due_date: input.due_date || null,
        amount: input.amount ?? null,
        storage_path: path,
        file_name: input.file.name,
        file_size: input.file.size,
        mime_type: input.file.type,
        linked_bill_id: input.linked_bill_id || null,
        notes: input.notes || null,
      } as any);
      if (insErr) {
        await supabase.storage.from("finance-documents").remove([path]);
        throw insErr;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance_documents"] }),
  });
}

export function useUpdateFinanceDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FinanceDocument> & { id: string }) => {
      const { error } = await supabase
        .from("finance_documents" as any)
        .update(updates as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance_documents"] }),
  });
}

export function useDeleteFinanceDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (doc: FinanceDocument) => {
      await supabase.storage.from("finance-documents").remove([doc.storage_path]);
      const { error } = await supabase
        .from("finance_documents" as any)
        .delete()
        .eq("id", doc.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance_documents"] }),
  });
}

/** Gera signed URL temporária para visualizar/baixar o PDF (1h). */
export async function getFinanceDocumentSignedUrl(storagePath: string) {
  const { data, error } = await supabase.storage
    .from("finance-documents")
    .createSignedUrl(storagePath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}
