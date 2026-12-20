import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  DEFAULT_TIMEZONE,
  TIMEZONE_OPTIONS,
  formatDateInTimezone,
  getTimezoneLabel,
  getYearKeyInTimezone,
  getYearMonthKeyInTimezone,
} from "@/lib/timezone";

interface TimezoneContextType {
  timezone: string;
  timezoneLabel: string;
  loading: boolean;
  options: ReadonlyArray<{ value: string; label: string }>;
  updateTimezone: (nextTimezone: string) => Promise<{ error: string | null }>;
  formatDate: (input: string | Date | number, locale?: string, options?: Intl.DateTimeFormatOptions) => string;
  getYearMonthKey: (input: string | Date | number) => string;
  getYearKey: (input: string | Date | number) => string;
}

const TimezoneContext = createContext<TimezoneContextType | undefined>(undefined);

export const TimezoneProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadTimezone = async () => {
      if (!user) {
        if (!cancelled) {
          setTimezone(DEFAULT_TIMEZONE);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("timezone")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.warn("Erro ao carregar fuso horário:", error.message);
        setTimezone(DEFAULT_TIMEZONE);
      } else {
        setTimezone((data as any)?.timezone || DEFAULT_TIMEZONE);
      }

      setLoading(false);
    };

    void loadTimezone();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const updateTimezone = useCallback(
    async (nextTimezone: string) => {
      if (!user) {
        setTimezone(nextTimezone);
        return { error: null };
      }

      const { error } = await supabase
        .from("profiles")
        .update({ timezone: nextTimezone } as any)
        .eq("user_id", user.id);

      if (error) return { error: error.message };

      setTimezone(nextTimezone);
      return { error: null };
    },
    [user?.id]
  );

  const formatDate = useCallback(
    (input: string | Date | number, locale = "pt-BR", options?: Intl.DateTimeFormatOptions) =>
      formatDateInTimezone(input, timezone, locale, options),
    [timezone]
  );

  const getYearMonthKey = useCallback(
    (input: string | Date | number) => getYearMonthKeyInTimezone(input, timezone),
    [timezone]
  );

  const getYearKey = useCallback(
    (input: string | Date | number) => getYearKeyInTimezone(input, timezone),
    [timezone]
  );

  const value = useMemo(
    () => ({
      timezone,
      timezoneLabel: getTimezoneLabel(timezone),
      loading,
      options: [...TIMEZONE_OPTIONS],
      updateTimezone,
      formatDate,
      getYearMonthKey,
      getYearKey,
    }),
    [timezone, loading, updateTimezone, formatDate, getYearMonthKey, getYearKey]
  );

  return <TimezoneContext.Provider value={value}>{children}</TimezoneContext.Provider>;
};

export const useTimezone = () => {
  const context = useContext(TimezoneContext);
  if (!context) throw new Error("useTimezone must be used within TimezoneProvider");
  return context;
};
