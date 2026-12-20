import { useMemo } from "react";
import { ShoppingCart, Package, X, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useShoppingList, useCheckShoppingItem, useToggleShoppingList } from "@/hooks/useConsumidor";
import { usePriceTrends } from "@/hooks/usePriceTrends";

interface Props {
  onOpenProduct: (id: string) => void;
}

const PriceTrendBadge = ({ variation }: { variation: number | undefined }) => {
  if (variation == null) return null;
  if (variation < 0) return <Badge className="text-[10px] gap-0.5 bg-green-600/20 text-green-500 border-green-500/30"><TrendingDown className="w-2.5 h-2.5" /> {variation.toFixed(1)}%</Badge>;
  if (variation > 0) return <Badge className="text-[10px] gap-0.5 bg-red-600/20 text-red-500 border-red-500/30"><TrendingUp className="w-2.5 h-2.5" /> +{variation.toFixed(1)}%</Badge>;
  return <Badge variant="secondary" className="text-[10px] gap-0.5"><Minus className="w-2.5 h-2.5" /> Estável</Badge>;
};

const ShoppingListView = ({ onOpenProduct }: Props) => {
  const { data: items, isLoading } = useShoppingList();
  const checkItem = useCheckShoppingItem();
  const toggleShop = useToggleShoppingList();

  const productIds = useMemo(() => (items || []).map((i: any) => i.product_id).filter(Boolean), [items]);
  const { data: trends } = usePriceTrends(productIds);

  if (isLoading) return <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div>;

  if (!items?.length) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">Lista de compras vazia</p>
        <p className="text-sm">Adicione produtos da análise ou dos favoritos.</p>
      </div>
    );
  }

  const pending = items.filter((i: any) => !i.shopping_list_checked);
  const checked = items.filter((i: any) => i.shopping_list_checked);

  const renderItem = (item: any, isChecked: boolean) => {
    const variation = trends?.get(item.product_id);
    return (
      <Card key={item.id} className={isChecked ? "opacity-60" : ""}>
        <CardContent className="p-3 flex items-center gap-3">
          <Checkbox
            checked={isChecked}
            onCheckedChange={() => checkItem.mutate({ productId: item.product_id, checked: !isChecked })}
          />
          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onOpenProduct(item.product_id)}>
            <p className={`text-sm font-medium truncate ${isChecked ? "line-through" : ""}`}>
              {item.products_master?.canonical_name || "Produto"}
            </p>
            <div className="flex items-center gap-1.5">
              <p className="text-xs text-muted-foreground">
                {item.products_master?.brand || ""} {item.products_master?.package_size_value ? `· ${item.products_master.package_size_value}${item.products_master.package_size_unit}` : ""}
              </p>
              {!isChecked && <PriceTrendBadge variation={variation} />}
            </div>
          </div>
          <Button
            variant="ghost" size="icon" className="h-7 w-7 shrink-0"
            onClick={() => toggleShop.mutate(item.product_id)}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      {pending.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Pendentes ({pending.length})</h3>
          {pending.map((item: any) => renderItem(item, false))}
        </div>
      )}
      {checked.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Comprados ({checked.length})</h3>
          {checked.map((item: any) => renderItem(item, true))}
        </div>
      )}
    </div>
  );
};

export default ShoppingListView;
