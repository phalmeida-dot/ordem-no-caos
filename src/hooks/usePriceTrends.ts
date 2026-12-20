import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const usePriceTrends = (productIds: string[]) => {
  return useQuery({
    queryKey: ["consumidor-price-trends", productIds.join(",")],
    enabled: productIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inflation_metrics")
        .select("product_id, variation_30d, calculated_at")
        .in("product_id", productIds)
        .order("calculated_at", { ascending: false });

      if (error) throw error;

      const map = new Map<string, number>();
      for (const row of data || []) {
        if (!row.product_id || map.has(row.product_id) || row.variation_30d == null) continue;
        map.set(row.product_id, row.variation_30d);
      }
      return map;
    },
  });
};
