import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const LS_KEY = "forecast_stats_cache";
const LS_TTL = 60 * 60 * 1000;

function getLocalCache() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts < LS_TTL) return data;
  } catch {}
  return null;
}

function setLocalCache(data: any) {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ data, ts: Date.now() })); } catch {}
}

export const useForecastStats = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["forecast_stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const cached = getLocalCache();
      if (cached) return cached;

      const { data, error } = await supabase.functions.invoke("forecast-stats");
      if (error) throw error;
      setLocalCache(data);
      return data;
    },
    staleTime: 60 * 60 * 1000,
  });
};
