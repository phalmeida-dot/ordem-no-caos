import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase, type LocalSession, type LocalUser } from "@/integrations/supabase/client";
import { queryClient } from "@/lib/query-client";

interface AuthContextType {
  user: LocalUser | null;
  session: LocalSession | null;
  loading: boolean;
  isAdmin: boolean;
  isGuest: boolean;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInAsGuest: () => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [session, setSession] = useState<LocalSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const initLocalProfile = async () => {
      try {
        const res = await supabase.auth.ensureLocalProfile();
        if (active && res?.data?.session) {
          setSession(res.data.session);
          setUser(res.data.user);
        }
      } catch (err) {
        console.error("[ONC] Falha ao iniciar perfil local:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    void initLocalProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event: string, nextSession: LocalSession | null) => {
        if (!active) return;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
      },
    );

    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  const signUp = async (email: string, password: string, displayName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName || "Meu Aparelho" } },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signInAsGuest = async () => {
    const { error } = await supabase.auth.ensureLocalProfile("Meu Aparelho");
    return { error };
  };

  const signOut = async () => {
    queryClient.clear();
    await supabase.auth.signOut();
    await supabase.auth.ensureLocalProfile();
  };

  const updateDisplayName = async (displayName: string) => {
    const trimmed = displayName.trim() || "Meu Aparelho";
    await supabase.auth.updateUser({ data: { display_name: trimmed } });
    if (user?.id) {
      await supabase.from("profiles").update({ display_name: trimmed }).eq("user_id", user.id);
    }
    setUser((prev) =>
      prev ? { ...prev, user_metadata: { ...(prev.user_metadata || {}), display_name: trimmed } } : prev,
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin: true,
        isGuest: false,
        signUp,
        signIn,
        signInAsGuest,
        signOut,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
