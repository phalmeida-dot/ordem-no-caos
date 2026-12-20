/**
 * Acesso a dados local do Ordem no Caos.
 * Grava exclusivamente no IndexedDB do aparelho. Nenhuma dependência do Supabase.
 */
import { createOfflineClient } from "./localClient";

export type LocalUser = {
  id: string;
  aud: string;
  role: string;
  email?: string;
  user_metadata?: Record<string, any>;
  app_metadata?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
  is_anonymous?: boolean;
};

export type LocalSession = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
  user: LocalUser;
};

export const supabase: any = createOfflineClient();
