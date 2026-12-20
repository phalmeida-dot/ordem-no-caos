import { ArrowLeft, Star, ShoppingCart, Award, Scale, Flame, Droplets, Wheat, Beef, AlertTriangle, DollarSign, ExternalLink, Globe, MapPin, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useProductDetail, useProductAnalysis, useToggleFavorite, useToggleShoppingList } from "@/hooks/useConsumidor";
import { usePriceTrends } from "@/hooks/usePriceTrends";
import HealthScoreBadge from "./HealthScoreBadge";
import PriceHistoryChart from "./PriceHistoryChart";
import ReactMarkdown from "react-markdown";
import { formatPrice, getCompositionLabel, getCompositionText, hasNutritionData, normalizeNutrition } from "@/lib/consumidor-nutrition";

interface Props {
  productId: string | null;
  onBack: () => void;
}

const NutritionCompareBar = ({ label, icon: Icon, value, competitorValue, unit, lowerIsBetter = true }: {
  label: string; icon?: any; value: number | null; competitorValue: number | null; unit: string; lowerIsBetter?: boolean;
}) => {
  if (value == null && competitorValue == null) return null;
  const v = value ?? 0;
  const cv = competitorValue ?? 0;
  const maxVal = Math.max(v, cv, 1);

  const isBetter = lowerIsBetter ? v <= cv : v >= cv;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-muted-foreground">
          {Icon && <Icon className="w-3 h-3" />} {label}
        </span>
        <span className="font-medium">
          {value != null ? `${value}${unit}` : "—"}
        </span>
      </div>
      <div className="flex gap-1 h-2">
        <div
          className={`rounded-full transition-all ${isBetter ? "bg-green-500" : "bg-red-400"}`}
          style={{ width: `${(v / maxVal) * 100}%`, minWidth: v > 0 ? "4px" : "0" }}
        />
      </div>
    </div>
  );
};

const CompetitorCard = ({ competitor, mainNutrition }: { competitor: any; mainNutrition: any }) => {
  const cn = normalizeNutrition(competitor.nutrition || competitor.nutriments || competitor);
  const amazonLink = competitor.amazon_url || null;
  const isBR = competitor.origin === "BR";

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-start gap-2">
          {competitor.image_url && (
            <img src={competitor.image_url} alt={competitor.name} className="w-12 h-12 rounded object-cover shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{competitor.brand} — {competitor.name}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <HealthScoreBadge score={competitor.health_score} size="sm" />
              {competitor.nutri_score && (
                <Badge variant="outline" className="text-[10px] h-5">{competitor.nutri_score.toUpperCase()}</Badge>
              )}
              <Badge variant={isBR ? "default" : "secondary"} className="text-[10px] h-5 gap-0.5">
                {isBR ? <MapPin className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                {isBR ? "🇧🇷 Brasileiro" : "🌍 Estrangeiro"}
              </Badge>
            </div>
            {amazonLink && (
              <a href={amazonLink} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary hover:underline flex items-center gap-0.5 mt-1">
                <ExternalLink className="w-3 h-3" /> Ver na Amazon.com.br
              </a>
            )}
          </div>
        </div>

        <Separator />

        {/* Full nutrition grid */}
        <div className="grid grid-cols-3 gap-1 text-[10px] text-center">
          <div><p className="text-muted-foreground">Cal</p><p className="font-medium">{cn.calories ?? "—"}</p></div>
          <div><p className="text-muted-foreground">Açúcar</p><p className="font-medium">{cn.sugar != null ? `${cn.sugar}g` : "—"}</p></div>
          <div><p className="text-muted-foreground">Sódio</p><p className="font-medium">{cn.sodiumMg != null ? `${Math.round(cn.sodiumMg)}mg` : "—"}</p></div>
          <div><p className="text-muted-foreground">Fibra</p><p className="font-medium">{cn.fiber != null ? `${cn.fiber}g` : "—"}</p></div>
          <div><p className="text-muted-foreground">Proteína</p><p className="font-medium">{cn.proteins != null ? `${cn.proteins}g` : "—"}</p></div>
          <div><p className="text-muted-foreground">Gord. Sat</p><p className="font-medium">{cn.saturatedFat != null ? `${cn.saturatedFat}g` : "—"}</p></div>
        </div>

        {/* Ingredients */}
        {competitor.ingredients_text && (
          <div className="text-[10px] text-muted-foreground">
            <span className="font-medium text-foreground">Ingredientes: </span>
            {competitor.ingredients_text.slice(0, 150)}{competitor.ingredients_text.length > 150 ? "..." : ""}
          </div>
        )}

        {/* Badges */}
        {competitor.health_badges?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {competitor.health_badges.slice(0, 3).map((b: string, i: number) => (
              <Badge key={i} variant="secondary" className="text-[10px]">{b}</Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ProductDetail = ({ productId, onBack }: Props) => {
  const { data: product, isLoading } = useProductDetail(productId);
  const { data: analysis } = useProductAnalysis(productId);
  const toggleFav = useToggleFavorite();
  const toggleShop = useToggleShoppingList();
  const { data: trends } = usePriceTrends(productId ? [productId] : []);

  if (isLoading) return <div className="space-y-3">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20" />)}</div>;
  if (!product) return <div className="text-center py-12 text-muted-foreground">Produto não encontrado</div>;

  const extractedPayload = (analysis?.extracted_payload as any) || {};
  const nutrition = normalizeNutrition((product as any).nutrition_facts?.[0] || extractedPayload.nutrition || extractedPayload.nutritionalInfo || extractedPayload.infoNutricional || {});
  const ingredients = (product as any).ingredient_profiles?.[0] || {};
  const prices = (product as any).price_observations || [];
  const finalSummary = (analysis?.final_summary as any) || {};
  const competitors = finalSummary.competitors || [];
  const comparisonAnalysis = finalSummary.comparison_analysis || analysis?.recommendation_text || "";
  const avgPrice = finalSummary.avg_price_brl as number | null;
  const priceIsExact = finalSummary.price_is_exact !== false;
  const priceSource = finalSummary.price_source || "";
  const amazonUrl = finalSummary.amazon_url as string | null;
  const compositionLabel = getCompositionLabel(product.category || extractedPayload.category);
  const compositionText = getCompositionText(product, extractedPayload);
  const allergens = ingredients.allergens_list?.length ? ingredients.allergens_list : extractedPayload.allergens || [];
  const additives = ingredients.additives_list?.length ? ingredients.additives_list : extractedPayload.additives || [];

  // Calculate health score
  let score = 70;
  const badges: string[] = [];
  const alerts: string[] = [];
  if ((nutrition.sugar ?? 0) > 15) { score -= 15; alerts.push("Alto teor de açúcar"); }
  if ((nutrition.sodiumMg ?? 0) > 600) { score -= 15; alerts.push("Alto teor de sódio"); }
  if ((nutrition.saturatedFat ?? 0) > 5) { score -= 10; alerts.push("Gordura saturada elevada"); }
  if ((nutrition.fiber ?? 0) > 5) { score += 10; badges.push("Rico em fibras"); }
  if ((nutrition.proteins ?? 0) > 10) { score += 5; badges.push("Boa fonte de proteínas"); }
  if (product.nova_group === 4) { score -= 10; badges.push("Ultraprocessado"); }
  const healthScore = Math.max(0, Math.min(100, score));

  const allBadges = finalSummary.health_badges?.length ? finalSummary.health_badges : badges;
  const allAlerts = finalSummary.health_alerts?.length ? finalSummary.health_alerts : alerts;
  const displayScore = finalSummary.health_score ?? healthScore;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="w-5 h-5" /></Button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold truncate">{product.canonical_name}</h2>
          <p className="text-sm text-muted-foreground">{product.brand} · {product.category}</p>
          {avgPrice != null && (
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <DollarSign className="w-4 h-4 text-green-600" />
               <span className="text-base font-bold text-green-600">{formatPrice(avgPrice)}</span>
              <span className="text-[10px] text-muted-foreground">
                {priceIsExact ? "Amazon.com.br" : priceSource || "Média online"}
              </span>
              {amazonUrl && (
                <a href={amazonUrl} target="_blank" rel="noopener noreferrer" className="ml-1 text-primary hover:underline flex items-center gap-0.5 text-xs">
                  <ExternalLink className="w-3.5 h-3.5" /> Amazon
                </a>
              )}
              {(() => {
                const variation = productId ? trends?.get(productId) : undefined;
                if (variation == null) return null;
                if (variation < 0) return <Badge className="text-[10px] gap-0.5 bg-green-600/20 text-green-500 border-green-500/30 ml-1"><TrendingDown className="w-2.5 h-2.5" /> {variation.toFixed(1)}% (30d)</Badge>;
                if (variation > 0) return <Badge className="text-[10px] gap-0.5 bg-red-600/20 text-red-500 border-red-500/30 ml-1"><TrendingUp className="w-2.5 h-2.5" /> +{variation.toFixed(1)}% (30d)</Badge>;
                return <Badge variant="secondary" className="text-[10px] gap-0.5 ml-1"><Minus className="w-2.5 h-2.5" /> Estável (30d)</Badge>;
              })()}
            </div>
          )}
          {avgPrice == null && amazonUrl && (
            <a href={amazonUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5 mt-1">
              <ExternalLink className="w-3.5 h-3.5" /> Buscar na Amazon.com.br
            </a>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => toggleFav.mutate(product.id)}>
          <Star className="w-4 h-4" /> Favoritar
        </Button>
        <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => toggleShop.mutate(product.id)}>
          <ShoppingCart className="w-4 h-4" /> Lista de Compras
        </Button>
      </div>

      {/* Summary scores */}
      {(() => {
        const nutriScore = (product.nutri_score ?? extractedPayload.nutri_score ?? extractedPayload.nutriScore ?? finalSummary.nutri_score ?? finalSummary.nutriScore ?? "")?.toString().toUpperCase() || "—";
        const novaGroup = product.nova_group ?? extractedPayload.nova_group ?? extractedPayload.nova ?? finalSummary.nova_group ?? finalSummary.nova ?? null;
        const novaLabel = novaGroup != null ? `G${novaGroup}` : "—";

        const nutriColors: Record<string, string> = { A: "text-green-600", B: "text-green-500", C: "text-yellow-500", D: "text-orange-500", E: "text-red-500" };
        const nutriColor = nutriColors[nutriScore] || "text-foreground";

        const novaColors: Record<string, string> = { "1": "text-green-600", "2": "text-yellow-500", "3": "text-orange-500", "4": "text-red-500" };
        const novaColor = novaGroup != null ? (novaColors[String(novaGroup)] || "text-foreground") : "text-foreground";

        return (
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-3 text-center relative group">
                <HealthScoreBadge score={displayScore} />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Saudabilidade
                  <span title="Score de 0-100 que avalia o equilíbrio nutricional: açúcar, sódio, gordura saturada, fibra e proteína. Quanto maior, mais saudável." className="ml-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-muted-foreground/40 text-[9px] cursor-help align-middle">?</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <p className={`text-2xl font-bold ${nutriColor}`}>{nutriScore}</p>
                <p className="text-[10px] text-muted-foreground">
                  Nutri-Score
                  <span title="Classificação nutricional europeia de A (mais saudável) a E (menos saudável). Considera calorias, açúcares, gordura saturada, sódio, fibra, proteína e proporção de frutas/vegetais." className="ml-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-muted-foreground/40 text-[9px] cursor-help align-middle">?</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <p className={`text-2xl font-bold ${novaColor}`}>{novaLabel}</p>
                <p className="text-[10px] text-muted-foreground">
                  NOVA
                  <span title="Grau de processamento: G1 = in natura ou minimamente processado, G2 = ingrediente culinário, G3 = processado, G4 = ultraprocessado. Quanto menor, melhor." className="ml-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-muted-foreground/40 text-[9px] cursor-help align-middle">?</span>
                </p>
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* Badges & Alerts */}
      {(allBadges.length > 0 || allAlerts.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {allBadges.map((b: string, i: number) => <Badge key={`b${i}`} variant="secondary" className="text-xs">{b}</Badge>)}
          {allAlerts.map((a: string, i: number) => <Badge key={`a${i}`} variant="destructive" className="text-xs">⚠️ {a}</Badge>)}
        </div>
      )}

      {/* ── AI Recommendation & Comparison ── */}
      {comparisonAnalysis && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" /> Análise e Recomendação da IA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
              <ReactMarkdown>{comparisonAnalysis}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Competitors Comparison ── */}
      {competitors.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="w-4 h-4" /> Concorrentes Similares ({competitors.length})
            </CardTitle>
            <p className="text-xs text-muted-foreground">Comparação nutricional com produtos da mesma categoria</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Nutrition comparison table header */}
             <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-1.5 pr-2 text-muted-foreground font-medium">Produto</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Origem</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Score</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Cal</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Açúcar</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Sódio</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Fibra</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Prot</th>
                    <th className="text-center py-1.5 px-1 text-muted-foreground font-medium">Amazon</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Main product row */}
                  <tr className="border-b border-border bg-primary/5">
                    <td className="py-1.5 pr-2 font-medium truncate max-w-[120px]">
                      ⭐ {product.brand} — {product.canonical_name?.slice(0, 20)}
                    </td>
                    <td className="text-center py-1.5 px-1">🇧🇷</td>
                    <td className="text-center py-1.5 px-1 font-bold">{displayScore}</td>
                     <td className="text-center py-1.5 px-1">{nutrition.calories ?? "—"}</td>
                     <td className="text-center py-1.5 px-1">{nutrition.sugar ?? "—"}</td>
                     <td className="text-center py-1.5 px-1">{nutrition.sodiumMg != null ? Math.round(nutrition.sodiumMg) : "—"}</td>
                     <td className="text-center py-1.5 px-1">{nutrition.fiber ?? "—"}</td>
                     <td className="text-center py-1.5 px-1">{nutrition.proteins ?? "—"}</td>
                    <td className="text-center py-1.5 px-1">
                      {amazonUrl && <a href={amazonUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3 h-3 text-primary mx-auto" /></a>}
                    </td>
                  </tr>
                  {/* Competitor rows */}
                  {competitors.slice(0, 6).map((c: any, i: number) => {
                     const cn = normalizeNutrition(c.nutrition || c.nutriments || c);
                    return (
                      <tr key={i} className="border-b border-border/50 hover:bg-muted/50">
                        <td className="py-1.5 pr-2 truncate max-w-[120px]" title={`${c.brand} — ${c.name}`}>
                          {c.brand} — {c.name?.slice(0, 18)}
                        </td>
                        <td className="text-center py-1.5 px-1 text-[10px]">{c.origin === "BR" ? "🇧🇷" : "🌍"}</td>
                        <td className={`text-center py-1.5 px-1 font-medium ${c.health_score > displayScore ? "text-green-600" : c.health_score < displayScore ? "text-red-500" : ""}`}>
                          {c.health_score}
                        </td>
                         <td className="text-center py-1.5 px-1">{cn.calories ?? "—"}</td>
                         <td className={`text-center py-1.5 px-1 ${cn.sugar != null && nutrition.sugar != null && cn.sugar < nutrition.sugar ? "text-green-600" : ""}`}>
                           {cn.sugar ?? "—"}
                        </td>
                         <td className={`text-center py-1.5 px-1 ${cn.sodiumMg != null && nutrition.sodiumMg != null && cn.sodiumMg < nutrition.sodiumMg ? "text-green-600" : ""}`}>
                           {cn.sodiumMg != null ? Math.round(cn.sodiumMg) : "—"}
                        </td>
                         <td className={`text-center py-1.5 px-1 ${cn.fiber != null && nutrition.fiber != null && cn.fiber > nutrition.fiber ? "text-green-600" : ""}`}>
                           {cn.fiber ?? "—"}
                        </td>
                         <td className={`text-center py-1.5 px-1 ${cn.proteins != null && nutrition.proteins != null && cn.proteins > nutrition.proteins ? "text-green-600" : ""}`}>
                           {cn.proteins ?? "—"}
                        </td>
                        <td className="text-center py-1.5 px-1">
                          {c.amazon_url && <a href={c.amazon_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3 h-3 text-primary mx-auto" /></a>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[10px] text-muted-foreground">Valores por 100g/100ml. Verde = melhor que o produto analisado. 🇧🇷 = Brasileiro, 🌍 = Estrangeiro. Fonte: Open Food Facts.</p>
          </CardContent>
        </Card>
      )}

      {/* Product Info */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Informações</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Código de barras:</span> <span className="font-medium">{product.barcode || "—"}</span></div>
          <div><span className="text-muted-foreground">Tamanho:</span> <span className="font-medium">{product.package_size_value ? `${product.package_size_value}${product.package_size_unit}` : "—"}</span></div>
          <div><span className="text-muted-foreground">NOVA:</span> <span className="font-medium">{product.nova_group ? `Grupo ${product.nova_group}` : "—"}</span></div>
          <div><span className="text-muted-foreground">Fonte:</span> <span className="font-medium">{product.source_primary || "—"}</span></div>
        </CardContent>
      </Card>

      {/* Nutrition */}
      {hasNutritionData(nutrition) && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Tabela Nutricional (por 100g/100ml)</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-y-1 text-sm">
              {[
                ["Calorias", nutrition.calories, "kcal"],
                ["Carboidratos", nutrition.carbs, "g"],
                ["Açúcares", nutrition.sugar, "g"],
                ["Proteínas", nutrition.proteins, "g"],
                ["Gorduras totais", nutrition.totalFat, "g"],
                ["Gordura saturada", nutrition.saturatedFat, "g"],
                ["Gordura trans", nutrition.transFat, "g"],
                ["Fibras", nutrition.fiber, "g"],
                ["Sódio", nutrition.sodiumMg, "mg"],
              ].map(([label, val, unit]) => (
                <div key={label as string} className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{val != null ? `${val} ${unit}` : "—"}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ingredients */}
      {compositionText && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{compositionLabel}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm">{compositionText}</p>
            {allergens?.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-muted-foreground mb-1">Alergênicos:</p>
                <div className="flex flex-wrap gap-1">
                  {allergens.map((a: string, i: number) => (
                    <Badge key={i} variant="destructive" className="text-xs">{a}</Badge>
                  ))}
                </div>
              </div>
            )}
            {additives?.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-muted-foreground mb-1">Aditivos:</p>
                <div className="flex flex-wrap gap-1">
                  {additives.map((a: string, i: number) => (
                    <Badge key={i} variant="secondary" className="text-xs">{a}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Price History */}
      {prices.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Histórico de Preços</CardTitle></CardHeader>
          <CardContent>
            <PriceHistoryChart data={prices} />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProductDetail;
