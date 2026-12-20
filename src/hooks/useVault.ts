import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface VaultEntry {
  id: string;
  label: string;
  vault_type: string;
  encrypted_blob: string;
  iv: string;
  salt: string;
  created_at: string;
  updated_at: string;
}

export function useVaultEntries() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["vault-entries", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("secure_vault")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as VaultEntry[];
    },
  });
}

export function useAddVaultEntry() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (entry: {
      label: string;
      vault_type: string;
      encrypted_blob: string;
      iv: string;
      salt: string;
    }) => {
      const { error } = await supabase
        .from("secure_vault")
        .insert({ ...entry, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-entries"] }),
  });
}

export function useUpdateVaultEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entry: {
      id: string;
      label: string;
      vault_type: string;
      encrypted_blob: string;
      iv: string;
      salt: string;
    }) => {
      const { id, ...rest } = entry;
      const { error } = await supabase
        .from("secure_vault")
        .update(rest)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-entries"] }),
  });
}

export function useDeleteVaultEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("secure_vault")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-entries"] }),
  });
}

// ─── Vault History ─────────────────────────────────────────
export interface VaultHistoryEntry {
  id: string;
  vault_entry_id: string;
  label: string;
  vault_type: string;
  encrypted_blob: string;
  iv: string;
  salt: string;
  changed_at: string;
}

export function useVaultHistory(entryId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["vault-history", entryId],
    enabled: !!user && !!entryId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vault_history")
        .select("*")
        .eq("vault_entry_id", entryId!)
        .eq("user_id", user!.id)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return data as VaultHistoryEntry[];
    },
  });
}

export function useAddVaultHistory() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (entry: {
      vault_entry_id: string;
      label: string;
      vault_type: string;
      encrypted_blob: string;
      iv: string;
      salt: string;
    }) => {
      const { error } = await supabase
        .from("vault_history")
        .insert({ ...entry, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["vault-history", vars.vault_entry_id] }),
  });
}

export function useDeleteVaultHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vault_history")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-history"] }),
  });
}
