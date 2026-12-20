import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ReportHistoryItem {
  id: string;
  title: string;
  module_keys: string[];
  date_from: string | null;
  date_to: string | null;
  content_markdown: string;
  created_at: string;
  updated_at: string;
}

interface SaveReportHistoryPayload {
  id?: string;
  title: string;
  module_keys: string[];
  date_from?: string | null;
  date_to?: string | null;
  content_markdown: string;
}

export const useReportHistory = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["report-history", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_history" as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return ((data ?? []) as unknown) as ReportHistoryItem[];
    },
  });
};

export const useSaveReportHistory = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SaveReportHistoryPayload) => {
      if (!user) throw new Error("Usuário não autenticado");

      if (payload.id) {
        const { data, error } = await supabase
          .from("report_history" as any)
          .update({
            title: payload.title,
            module_keys: payload.module_keys,
            date_from: payload.date_from ?? null,
            date_to: payload.date_to ?? null,
            content_markdown: payload.content_markdown,
          })
          .eq("id", payload.id)
          .select("*")
          .single();

        if (error) throw error;
        return (data as unknown) as ReportHistoryItem;
      }

      const { data, error } = await supabase
        .from("report_history" as any)
        .insert({
          user_id: user.id,
          title: payload.title,
          module_keys: payload.module_keys,
          date_from: payload.date_from ?? null,
          date_to: payload.date_to ?? null,
          content_markdown: payload.content_markdown,
        })
        .select("*")
        .single();

      if (error) throw error;
      return (data as unknown) as ReportHistoryItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["report-history"] });
    },
  });
};

export const useDeleteReportHistory = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("report_history" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["report-history"] });
    },
  });
};
