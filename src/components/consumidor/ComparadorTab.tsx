import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Scale, Star, ShoppingCart, ArrowUpDown, ChevronDown, ChevronUp, Award, Flame, Droplets, Wheat, Beef, AlertTriangle, Package, ExternalLink, Heart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useFavorites, useShoppingList } from "@/hooks/useConsumidor";
import HealthScoreBadge from "./HealthScoreBadge";
import { formatPrice, getCompositionLabel, getCompositionText, normalizeNutrition } from "@/lib/consumidor-nutrition";
import { supabase } from "@/integrations/supabase/client";

type SortKey = "name" | "score" | "calories" | "sugar" | "sodium" | "fiber" | "protein" | "price";

const calcScore = (n: any) => {
  let s = 70;
  if ((n?.sugar ?? 0) > 15) s -= 15;
  if ((n?.sodiumMg ?? 0) > 600) s -= 15;
  if ((n?.saturatedFat ?? 0) > 5) s -= 10;
  if ((n?.fiber ?? 0) > 5) s += 10;
  if ((n?.proteins ?? 0) > 10) s += 5;
  return Math.max(0, Math.min(100, s));
};

interface Props {
  onOpenProduct: (id: string) => void;
}

const ComparadorTab = ({ onOpenProduct }: Props) => {
  const { data: favorites, isLoading: loadFav } = useFavorites();
  const { data: shopping, isLoading: loadShop } = useShoppingList();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortAsc, setSortAsc] = useState(false);
  const [showSelector, setShowSelector] = useState(true);

  const allProducts = useMemo(() => {
    const map = new Map<string, { product: any; source: string }>();
    (favorites || []).forEach((f: any) => {
      if (f.products_master) map.set(f.product_id, { product: f.products_master, source: "fav" });
    });
    (shopping || []).forEach((s: any) => {
      if (s.products_master) {
        const existing = map.get(s.product_id);
        map.set(s.product_id, { product: s.products_master, source: existing ? "both" : "shop" });
      }
    });
    return map;
  }, [favorites, shopping]);

  const productIds = useMemo(() => Array.from(allProducts.keys()), [allProducts]);

  const { data: latestAnalyses } = useQuery({
    queryKey: ["consumidor-compare-analyses", productIds.join(",")],
    enabled: productIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analysis_runs")
        .select("product_id, extracted_payload, final_summary, created_at")
        .eq("status", "completed")
        .in("product_id", productIds)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const map = new Map<string, any>();
      (data || []).forEach((item: any) => {
        if (item.product_id && !map.has(item.product_id)) map.set(item.product_id, item);
      });
      return map;
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === allProducts.size) setSelectedIds(new Set());
    else setSelectedIds(new Set(allProducts.keys()));
  };

  const selectedProducts = useMemo(() => {
    const items = Array.from(selectedIds)
      .map(id => {
        const entry = allProducts.get(id);
        if (!entry) return null;
        const p = entry.product;
        const analysis = latestAnalyses?.get(id);
        const extracted = analysis?.extracted_payload || {};
        const summary = analysis?.final_summary || {};
        const n = normalizeNutrition(p.nutrition_facts?.[0] || extracted.nutrition || extracted.nutritionalInfo || extracted.infoNutricional || {});
        const score = calcScore(n);
        return { id, product: p, nutrition: n, score, source: entry.source, analysis, summary, extracted };
      })
      .filter(Boolean) as any[];

    items.sort((a, b) => {
      let va: number, vb: number;
      switch (sortKey) {
        case "name": return sortAsc
          ? (a.product.canonical_name || "").localeCompare(b.product.canonical_name || "")
          : (b.product.canonical_name || "").localeCompare(a.product.canonical_name || "");
        case "score": va = a.score; vb = b.score; break;
        case "calories": va = a.nutrition.calories ?? 999; vb = b.nutrition.calories ?? 999; break;
        case "sugar": va = a.nutrition.sugar ?? 999; vb = b.nutrition.sugar ?? 999; break;
        case "sodium": va = a.nutrition.sodiumMg ?? 9999; vb = b.nutrition.sodiumMg ?? 9999; break;
        case "fiber": va = a.nutrition.fiber ?? 0; vb = b.nutrition.fiber ?? 0; break;
        case "protein": va = a.nutrition.proteins ?? 0; vb = b.nutrition.proteins ?? 0; break;
        case "price": va = a.summary?.avg_price_brl ?? 999999; vb = b.summary?.avg_price_brl ?? 999999; break;
        default: va = a.score; vb = b.score;
      }
      return sortAsc ? va - vb : vb - va;
    });
    return items;
  }, [selectedIds, allProducts, sortKey, sortAsc, latestAnalyses]);

  const bestFor = useMemo(() => {
    if (selectedProducts.length < 2) return null;

    const label = (p: any) => `${p.product.brand || ""} — ${p.product.canonical_name || ""}`.slice(0, 50);

    const findBest = (key: string, lower: boolean) => {
      const withValue = selectedProducts.filter(p => p.nutrition[key] != null && Number.isFinite(p.nutrition[key]));
      if (withValue.length === 0) return "—";
      let best = withValue[0];
      for (const p of withValue) {
        const v = p.nutrition[key] as number;
        const bv = best.nutrition[key] as number;
        if (lower ? v < bv : v > bv) best = p;
      }
      return label(best);
    };

    // Healthiest: use score, then tiebreak by lower sugar+sodium
    const healthiest = selectedProducts.reduce((a, b) => {
      if (a.score !== b.score) return a.score > b.score ? a : b;
      const aBad = (a.nutrition.sugar ?? 0) + (a.nutrition.sodiumMg ?? 0) / 100;
      const bBad = (b.nutrition.sugar ?? 0) + (b.nutrition.sodiumMg ?? 0) / 100;
      return aBad <= bBad ? a : b;
    });

    // Build comparative reason
    const others = selectedProducts.filter(p => p.id !== healthiest.id);
    const hn = healthiest.nutrition;
    const reasons: string[] = [];
    if (hn.sugar != null) {
      const otherSugars = others.map(p => p.nutrition.sugar).filter((v): v is number => v != null);
      if (otherSugars.length > 0 && hn.sugar <= Math.min(...otherSugars)) reasons.push(`menos açúcar (${hn.sugar}g)`);
    }
    if (hn.sodiumMg != null) {
      const otherNa = others.map(p => p.nutrition.sodiumMg).filter((v): v is number => v != null);
      if (otherNa.length > 0 && hn.sodiumMg <= Math.min(...otherNa)) reasons.push(`menos sódio (${Math.round(hn.sodiumMg)}mg)`);
    }
    if (hn.fiber != null && hn.fiber > 0) {
      const otherFiber = others.map(p => p.nutrition.fiber).filter((v): v is number => v != null);
      if (otherFiber.length > 0 && hn.fiber >= Math.max(...otherFiber)) reasons.push(`mais fibra (${hn.fiber}g)`);
    }
    if (hn.proteins != null) {
      const otherProt = others.map(p => p.nutrition.proteins).filter((v): v is number => v != null);
      if (otherProt.length > 0 && hn.proteins >= Math.max(...otherProt)) reasons.push(`mais proteína (${hn.proteins}g)`);
    }

    return {
      healthiest: label(healthiest),
      healthiestReason: reasons.length > 0 ? reasons.join(", ") : "melhor equilíbrio nutricional geral",
      leastSugar: findBest("sugar", true),
      leastSodium: findBest("sodiumMg", true),
      mostFiber: findBest("fiber", false),
      mostProtein: findBest("proteins", false),
    };
  }, [selectedProducts]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const isLoading = loadFav || loadShop;

  if (isLoading) return <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}</div>;

  if (!allProducts.size) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Scale className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">Nenhum produto para comparar</p>
        <p className="text-sm">Adicione produtos aos favoritos ou à lista de compras primeiro.</p>
      </div>
    );
  }

  const SortIcon = ({ k }: { k: SortKey }) => sortKey === k
    ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
    : <ArrowUpDown className="w-3 h-3 opacity-30" />;

  return (
    <div className="space-y-4">
      {/* Product selector */}
      <Card>
        <CardHeader className="pb-2 cursor-pointer" onClick={() => setShowSelector(!showSelector)}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-4 h-4" /> Selecionar Produtos ({selectedIds.size}/{allProducts.size})
            </CardTitle>
            {showSelector ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </CardHeader>
        {showSelector && (
          <CardContent className="space-y-2">
            <Button variant="outline" size="sm" onClick={selectAll} className="text-xs">
              {selectedIds.size === allProducts.size ? "Desmarcar todos" : "Selecionar todos"}
            </Button>
            <div className="grid gap-1.5 max-h-60 overflow-y-auto">
              {Array.from(allProducts.entries()).map(([id, { product, source }]) => (
                <label key={id} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer">
                  <Checkbox checked={selectedIds.has(id)} onCheckedChange={() => toggleSelect(id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{product.canonical_name || "Produto"}</p>
                    <p className="text-xs text-muted-foreground">{product.brand}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {(source === "fav" || source === "both") && <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />}
                    {(source === "shop" || source === "both") && <ShoppingCart className="w-3 h-3 text-primary" />}
                  </div>
                </label>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Highlights */}
      {bestFor && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" /> Destaques da Comparação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="p-2 rounded bg-background border border-green-500/30">
              <p className="text-muted-foreground flex items-center gap-1">🏆 <Heart className="w-3 h-3 text-green-600" /> Mais saudável</p>
              <p className="font-medium truncate">{bestFor.healthiest}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Motivo: {bestFor.healthiestReason}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded bg-background">
                <p className="text-muted-foreground">🍬 Menos açúcar</p>
                <p className="font-medium truncate">{bestFor.leastSugar}</p>
              </div>
              <div className="p-2 rounded bg-background">
                <p className="text-muted-foreground">🧂 Menos sódio</p>
                <p className="font-medium truncate">{bestFor.leastSodium}</p>
              </div>
              <div className="p-2 rounded bg-background">
                <p className="text-muted-foreground">🌾 Mais fibra</p>
                <p className="font-medium truncate">{bestFor.mostFiber}</p>
              </div>
              <div className="p-2 rounded bg-background">
                <p className="text-muted-foreground">💪 Mais proteína</p>
                <p className="font-medium truncate">{bestFor.mostProtein}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comparison table */}
      {selectedProducts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="w-4 h-4" /> Tabela Comparativa
            </CardTitle>
            <p className="text-xs text-muted-foreground">Toque nos cabeçalhos para ordenar. Valores por 100g/100ml.</p>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="w-full">
              <table className="w-full text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left py-2 px-3 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("name")}>
                      <span className="flex items-center gap-1">Produto <SortIcon k="name" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("score")}>
                      <span className="flex items-center justify-center gap-1">Score <SortIcon k="score" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("calories")}>
                      <span className="flex items-center justify-center gap-1"><Flame className="w-3 h-3" /> Cal <SortIcon k="calories" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("sugar")}>
                      <span className="flex items-center justify-center gap-1">Açúcar <SortIcon k="sugar" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("sodium")}>
                      <span className="flex items-center justify-center gap-1"><Droplets className="w-3 h-3" /> Sódio <SortIcon k="sodium" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("fiber")}>
                      <span className="flex items-center justify-center gap-1"><Wheat className="w-3 h-3" /> Fibra <SortIcon k="fiber" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("protein")}>
                      <span className="flex items-center justify-center gap-1"><Beef className="w-3 h-3" /> Prot <SortIcon k="protein" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium cursor-pointer hover:text-primary" onClick={() => handleSort("price")}>
                      <span className="flex items-center justify-center gap-1">Preço <SortIcon k="price" /></span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProducts.map((item, idx) => {
                    const n = item.nutrition;
                    const bestScore = Math.max(...selectedProducts.map(p => p.score));
                    const isBest = item.score === bestScore && selectedProducts.length > 1;

                    // Find best values for highlighting
                     const minSugar = Math.min(...selectedProducts.map(p => p.nutrition.sugar ?? Infinity));
                     const minSodium = Math.min(...selectedProducts.map(p => p.nutrition.sodiumMg ?? Infinity));
                     const maxFiber = Math.max(...selectedProducts.map(p => p.nutrition.fiber ?? -Infinity));
                     const maxProtein = Math.max(...selectedProducts.map(p => p.nutrition.proteins ?? -Infinity));
                     const minCal = Math.min(...selectedProducts.map(p => p.nutrition.calories ?? Infinity));

                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-border/50 hover:bg-muted/50 cursor-pointer ${isBest ? "bg-green-500/5" : ""}`}
                        onClick={() => onOpenProduct(item.id)}
                      >
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-1.5">
                            {isBest && <span title="Melhor score">🏆</span>}
                            <div className="min-w-0">
                              <p className="font-medium truncate max-w-[150px]">{item.product.canonical_name}</p>
                              <p className="text-muted-foreground truncate max-w-[150px]">{item.product.brand}</p>
                            </div>
                            <div className="flex gap-0.5 shrink-0 ml-1">
                              {(item.source === "fav" || item.source === "both") && <Star className="w-2.5 h-2.5 text-yellow-500 fill-yellow-500" />}
                              {(item.source === "shop" || item.source === "both") && <ShoppingCart className="w-2.5 h-2.5 text-primary" />}
                            </div>
                          </div>
                        </td>
                        <td className="text-center py-2 px-2">
                          <HealthScoreBadge score={item.score} size="sm" />
                        </td>
                         <td className={`text-center py-2 px-2 ${n.calories != null && n.calories === minCal && selectedProducts.length > 1 ? "text-green-600 font-semibold" : ""}`}>
                           {n.calories ?? "—"}
                        </td>
                         <td className={`text-center py-2 px-2 ${n.sugar != null && n.sugar === minSugar && selectedProducts.length > 1 ? "text-green-600 font-semibold" : ""}`}>
                           {n.sugar != null ? `${n.sugar}g` : "—"}
                        </td>
                         <td className={`text-center py-2 px-2 ${n.sodiumMg != null && n.sodiumMg === minSodium && selectedProducts.length > 1 ? "text-green-600 font-semibold" : ""}`}>
                           {n.sodiumMg != null ? `${Math.round(n.sodiumMg)}mg` : "—"}
                        </td>
                         <td className={`text-center py-2 px-2 ${n.fiber != null && n.fiber === maxFiber && selectedProducts.length > 1 ? "text-green-600 font-semibold" : ""}`}>
                           {n.fiber != null ? `${n.fiber}g` : "—"}
                        </td>
                         <td className={`text-center py-2 px-2 ${n.proteins != null && n.proteins === maxProtein && selectedProducts.length > 1 ? "text-green-600 font-semibold" : ""}`}>
                           {n.proteins != null ? `${n.proteins}g` : "—"}
                        </td>
                         <td className="text-center py-2 px-2 font-semibold text-foreground">
                           {formatPrice(item.summary?.avg_price_brl)}
                         </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Visual cards for each product */}
      {selectedProducts.length >= 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {selectedProducts.map(item => {
            const n = item.nutrition;
            const p = item.product;
            const compositionLabel = getCompositionLabel(p.category || item.extracted?.category);
            const compositionText = getCompositionText(p, item.extracted);
            const alerts: string[] = [];
            if ((n.sugar ?? 0) > 15) alerts.push("Alto açúcar");
            if ((n.sodiumMg ?? 0) > 600) alerts.push("Alto sódio");
            if ((n.saturatedFat ?? 0) > 5) alerts.push("Gordura saturada");
            const amazonSearchUrl = `https://www.amazon.com.br/s?k=${encodeURIComponent(`${p.canonical_name || ""} ${p.brand || ""}`.trim())}`;

            return (
              <Card key={item.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => onOpenProduct(item.id)}>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <HealthScoreBadge score={item.score} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{p.brand} — {p.canonical_name}</p>
                      <p className="text-sm font-semibold text-foreground/90">{formatPrice(item.summary?.avg_price_brl)}</p>
                      <a
                        href={amazonSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
                      >
                        <ExternalLink className="w-3 h-3" /> Ver na Amazon
                      </a>
                    </div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-3 gap-1 text-[10px] text-center">
                    <div><p className="text-muted-foreground">Cal</p><p className="font-medium">{n.calories ?? "—"}</p></div>
                    <div><p className="text-muted-foreground">Açúcar</p><p className="font-medium">{n.sugar != null ? `${n.sugar}g` : "—"}</p></div>
                    <div><p className="text-muted-foreground">Sódio</p><p className="font-medium">{n.sodiumMg != null ? `${Math.round(n.sodiumMg)}mg` : "—"}</p></div>
                    <div><p className="text-muted-foreground">Fibra</p><p className="font-medium">{n.fiber != null ? `${n.fiber}g` : "—"}</p></div>
                    <div><p className="text-muted-foreground">Proteína</p><p className="font-medium">{n.proteins != null ? `${n.proteins}g` : "—"}</p></div>
                    <div><p className="text-muted-foreground">Gord. Sat</p><p className="font-medium">{n.saturatedFat != null ? `${n.saturatedFat}g` : "—"}</p></div>
                  </div>
                  {/* Ingredients */}
                  {compositionText && (
                    <div className="mt-1">
                      <p className="text-[10px] text-muted-foreground font-medium">{compositionLabel}:</p>
                      <p className="text-[10px] line-clamp-3">{compositionText}</p>
                    </div>
                  )}
                  {alerts.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {alerts.map((a, i) => (
                        <Badge key={i} variant="destructive" className="text-[10px]">
                          <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> {a}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ComparadorTab;
