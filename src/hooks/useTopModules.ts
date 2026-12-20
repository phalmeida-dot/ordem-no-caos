import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MODULES_CATALOG, type ModuleDef } from "@/lib/modules-catalog";

export interface TopModule extends ModuleDef {
  visits: number;
}

const IGNORED_PREFIXES = ["/hub", "/auth", "/admin", "/configuracoes", "/instalar-apps", "/assinatura", "/manual", "/sobre"];

const matchModule = (path: string): ModuleDef | null => {
  if (!path || IGNORED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return (
    MODULES_CATALOG.find((m) => path === m.path || path.startsWith(`${m.path}/`)) ?? null
  );
};

export function useTopModules(userId: string | undefined, limit = 3) {
  const [data, setData] = useState<TopModule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setData([]);
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
      const { data: visits, error } = await supabase
        .from("page_visits")
        .select("page")
        .eq("visitor_id", userId)
        .gt("visited_at", since)
        .limit(2000);

      if (cancelled) return;
      if (error || !visits) {
        setData([]);
        setLoading(false);
        return;
      }

      const counts = new Map<string, number>();
      for (const row of visits) {
        const mod = matchModule((row as any).page || "");
        if (!mod) continue;
        counts.set(mod.id, (counts.get(mod.id) ?? 0) + 1);
      }

      const ranked: TopModule[] = Array.from(counts.entries())
        .map(([id, visits]) => {
          const mod = MODULES_CATALOG.find((m) => m.id === id)!;
          return { ...mod, visits };
        })
        .sort((a, b) => b.visits - a.visits)
        .slice(0, limit);

      setData(ranked);
      setLoading(false);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [userId, limit]);

  return { data, loading };
}
