import { useMemo } from "react";
import { Star, Package, Trash2, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useFavorites, useToggleFavorite } from "@/hooks/useConsumidor";
import { usePriceTrends } from "@/hooks/usePriceTrends";

interface Props {
  onOpenProduct: (id: string) => void;
}

const PriceTrendBadge = ({ variation }: { variation: number | undefined }) => {
  if (variation == null) return <Badge variant="secondary" className="text-[10px] gap-0.5"><Minus className="w-2.5 h-2.5" /> Sem dados</Badge>;
  if (variation < 0) return <Badge className="text-[10px] gap-0.5 bg-green-600/20 text-green-500 border-green-500/30"><TrendingDown className="w-2.5 h-2.5" /> {variation.toFixed(1)}%</Badge>;
  if (variation > 0) return <Badge className="text-[10px] gap-0.5 bg-red-600/20 text-red-500 border-red-500/30"><TrendingUp className="w-2.5 h-2.5" /> +{variation.toFixed(1)}%</Badge>;
  return <Badge variant="secondary" className="text-[10px] gap-0.5"><Minus className="w-2.5 h-2.5" /> Estável</Badge>;
};

const FavoritesList = ({ onOpenProduct }: Props) => {
  const { data: favorites, isLoading } = useFavorites();
  const toggleFav = useToggleFavorite();

  const productIds = useMemo(() => (favorites || []).map((f: any) => f.product_id).filter(Boolean), [favorites]);
  const { data: trends } = usePriceTrends(productIds);

  if (isLoading) return <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}</div>;

  if (!favorites?.length) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Star className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">Nenhum favorito</p>
        <p className="text-sm">Avalie produtos e marque seus favoritos para acompanhar preços e qualidade.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {favorites.map((item: any) => {
        const p = item.products_master;
        const variation = trends?.get(item.product_id);
        return (
          <Card key={item.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => onOpenProduct(item.product_id)}>
            <CardContent className="p-3 flex items-center gap-3">
              <Package className="w-10 h-10 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{p?.canonical_name || "Produto"}</p>
                <p className="text-xs text-muted-foreground">
                  {p?.brand || ""} {p?.package_size_value ? `· ${p.package_size_value}${p.package_size_unit}` : ""}
                </p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {p?.nutri_score && <Badge variant="secondary" className="text-[10px]">Nutri-Score {p.nutri_score.toUpperCase()}</Badge>}
                  <PriceTrendBadge variation={variation} />
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={(e) => { e.stopPropagation(); toggleFav.mutate(item.product_id); }}
              >
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default FavoritesList;
