import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Star, ShoppingCart, TrendingDown, TrendingUp, AlertTriangle, Camera, RefreshCw, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useFavorites, useShoppingList, useRecentAnalyses, useRefreshPrices } from "@/hooks/useConsumidor";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  onNewAnalysis: () => void;
  onOpenFavorites: () => void;
  onOpenShopping: () => void;
  onOpenProduct: (id: string) => void;
  onOpenAnalysis: (id: string) => void;
}

const ConsumidorDashboard = ({ onNewAnalysis, onOpenFavorites, onOpenShopping, onOpenProduct, onOpenAnalysis }: Props) => {
  const { data: favorites, isLoading: loadingFav } = useFavorites();
  const { data: shopping, isLoading: loadingShop } = useShoppingList();
  const { data: analyses, isLoading: loadingAn } = useRecentAnalyses();
  const refreshPrices = useRefreshPrices();

  const trackedProductIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of favorites || []) {
      if (item?.product_id) ids.add(item.product_id);
    }
    for (const item of shopping || []) {
      if (item?.product_id) ids.add(item.product_id);
    }
    return Array.from(ids);
  }, [favorites, shopping]);

  const { data: priceTrend, isLoading: loadingTrend } = useQuery({
    queryKey: ["consumidor-price-trend-summary", trackedProductIds.join(",")],
    enabled: trackedProductIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inflation_metrics")
        .select("product_id, variation_30d, calculated_at")
        .in("product_id", trackedProductIds)
        .order("calculated_at", { ascending: false });

      if (error) throw error;

      const latestByProduct = new Map<string, number>();
      for (const row of data || []) {
        if (!row.product_id || latestByProduct.has(row.product_id) || row.variation_30d == null) continue;
        latestByProduct.set(row.product_id, row.variation_30d);
      }

      let falling = 0;
      let rising = 0;

      for (const variation of latestByProduct.values()) {
        if (variation < 0) falling += 1;
        if (variation > 0) rising += 1;
      }

      return { falling, rising };
    },
  });

  return (
    <div className="space-y-6">
      {/* CTA Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button size="lg" className="flex-1 gap-2 text-base" onClick={onNewAnalysis}>
          <Camera className="w-5 h-5" /> Nova Avaliação
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="flex-1 gap-2 text-base"
          onClick={() => refreshPrices.mutate()}
          disabled={refreshPrices.isPending}
        >
          <RefreshCw className={`w-5 h-5 ${refreshPrices.isPending ? "animate-spin" : ""}`} /> Atualizar Preços
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={onOpenFavorites}>
          <CardContent className="p-4 flex items-center gap-3">
            <Star className="w-8 h-8 text-yellow-500 shrink-0" />
            <div>
              <p className="text-2xl font-bold text-foreground">{loadingFav ? "—" : favorites?.length || 0}</p>
              <p className="text-xs text-muted-foreground">Favoritos</p>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={onOpenShopping}>
          <CardContent className="p-4 flex items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-primary shrink-0" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {loadingShop ? "—" : shopping?.filter((s: any) => !s.shopping_list_checked).length || 0}
              </p>
              <p className="text-xs text-muted-foreground">Lista de Compras</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <TrendingDown className="w-8 h-8 text-green-500 shrink-0" />
            <div>
              <p className="text-2xl font-bold text-foreground">{loadingTrend ? "—" : priceTrend?.falling ?? 0}</p>
              <p className="text-xs text-muted-foreground">Preços em queda</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-red-500 shrink-0" />
            <div>
              <p className="text-2xl font-bold text-foreground">{loadingTrend ? "—" : priceTrend?.rising ?? 0}</p>
              <p className="text-xs text-muted-foreground">Preços em alta</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Favorites Preview */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" /> Favoritos
            </CardTitle>
            {(favorites?.length || 0) > 0 && (
              <Button variant="link" size="sm" onClick={onOpenFavorites}>Ver todos</Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingFav ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !favorites?.length ? (
            <div className="text-center py-6 text-muted-foreground">
              <Star className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhum favorito ainda</p>
              <p className="text-xs">Avalie produtos para favoritar</p>
            </div>
          ) : (
            <div className="space-y-2">
              {favorites.slice(0, 4).map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                  onClick={() => onOpenProduct(item.product_id)}
                >
                  <Package className="w-8 h-8 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.products_master?.canonical_name || "Produto"}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.products_master?.brand || ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shopping List Preview */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary" /> Lista de Compras
            </CardTitle>
            {(shopping?.length || 0) > 0 && (
              <Button variant="link" size="sm" onClick={onOpenShopping}>Ver todos</Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingShop ? (
            <div className="space-y-2">{[1, 2].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !shopping?.length ? (
            <div className="text-center py-6 text-muted-foreground">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Lista de compras vazia</p>
            </div>
          ) : (
            <div className="space-y-2">
              {shopping.slice(0, 4).map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                  onClick={() => onOpenProduct(item.product_id)}
                >
                  <Package className="w-8 h-8 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${item.shopping_list_checked ? "line-through opacity-50" : ""}`}>
                      {item.products_master?.canonical_name || "Produto"}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.products_master?.brand || ""}</p>
                  </div>
                  {item.shopping_list_checked && <Badge variant="secondary" className="text-xs">Comprado</Badge>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Analyses */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" /> Últimas Análises
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAn ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
          ) : !analyses?.length ? (
            <div className="text-center py-6 text-muted-foreground">
              <Camera className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhuma análise realizada</p>
              <p className="text-xs">Toque em "Nova Avaliação" para começar</p>
            </div>
          ) : (
            <div className="space-y-2">
              {analyses.slice(0, 6).map((run: any) => (
                <div
                  key={run.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                  onClick={() => run.status === "review" ? onOpenAnalysis(run.id) : run.product_id ? onOpenProduct(run.product_id) : onOpenAnalysis(run.id)}
                >
                  <Package className="w-8 h-8 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {run.products_master?.canonical_name || run.extracted_payload?.product_name || "Análise"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(run.created_at).toLocaleDateString("pt-BR")} · {run.status === "review" ? "Aguardando revisão" : run.status === "completed" ? "Concluída" : run.status}
                    </p>
                  </div>
                  <Badge variant={run.status === "completed" ? "default" : "secondary"} className="text-xs shrink-0">
                    {run.confidence ? `${Math.round(run.confidence)}%` : "—"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ConsumidorDashboard;
