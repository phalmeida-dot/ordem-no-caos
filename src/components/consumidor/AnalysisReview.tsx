import { useState, useEffect } from "react";
import { ArrowLeft, Check, Pencil, Trash2, Loader2, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAnalysisDetail, useConfirmAnalysis } from "@/hooks/useConsumidor";

interface Props {
  runId: string | null;
  onConfirmed: (productId: string) => void;
  onBack: () => void;
}

const AnalysisReview = ({ runId, onConfirmed, onBack }: Props) => {
  const { data: run, isLoading } = useAnalysisDetail(runId);
  const confirm = useConfirmAnalysis();
  const [editing, setEditing] = useState(false);
  const [payload, setPayload] = useState<Record<string, any>>({});

  useEffect(() => {
    if (run?.extracted_payload) {
      setPayload(run.extracted_payload as Record<string, any>);
    }
  }, [run]);

  if (isLoading) return <div className="space-y-3">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16" />)}</div>;
  if (!run) return <div className="text-center py-12 text-muted-foreground">Análise não encontrada</div>;

  const confidence = payload.confidence || run.confidence || 0;

  const handleConfirm = async () => {
    const result = await confirm.mutateAsync({
      analysisRunId: run.id,
      editedPayload: payload,
    });
    if (result?.productId) {
      onConfirmed(result.productId);
    }
  };

  const updateField = (key: string, value: any) => {
    setPayload(prev => ({ ...prev, [key]: value }));
  };

  const updateNutrition = (key: string, value: string) => {
    setPayload(prev => ({
      ...prev,
      nutrition: { ...(prev.nutrition || {}), [key]: value ? parseFloat(value) : null },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="w-5 h-5" /></Button>
        <h2 className="text-lg font-semibold flex-1">Revisão da Identificação</h2>
        <Badge variant={confidence >= 70 ? "default" : confidence >= 40 ? "secondary" : "destructive"}>
          Confiança: {Math.round(confidence)}%
        </Badge>
      </div>

      {confidence < 50 && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
          <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">Baixa confiança na identificação. Revise os campos antes de confirmar.</p>
        </div>
      )}

      {/* Product Info */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Dados do Produto</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)}>
              <Pencil className="w-4 h-4 mr-1" /> {editing ? "Visualizar" : "Editar"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { key: "product_name", label: "Nome do Produto" },
            { key: "brand", label: "Marca" },
            { key: "category", label: "Categoria" },
            { key: "barcode", label: "Código de Barras" },
          ].map(({ key, label }) => (
            <div key={key}>
              <Label className="text-xs text-muted-foreground">{label}</Label>
              {editing ? (
                <Input
                  value={payload[key] || ""}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="h-9"
                />
              ) : (
                <p className="text-sm font-medium">{payload[key] || <span className="text-muted-foreground italic">Não identificado</span>}</p>
              )}
            </div>
          ))}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Tamanho</Label>
              {editing ? (
                <Input
                  type="number"
                  value={payload.package_size_value || ""}
                  onChange={(e) => updateField("package_size_value", e.target.value ? parseFloat(e.target.value) : null)}
                  className="h-9"
                />
              ) : (
                <p className="text-sm font-medium">{payload.package_size_value || "—"}</p>
              )}
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Unidade</Label>
              {editing ? (
                <Input
                  value={payload.package_size_unit || ""}
                  onChange={(e) => updateField("package_size_unit", e.target.value)}
                  className="h-9"
                  placeholder="g, ml, kg, L"
                />
              ) : (
                <p className="text-sm font-medium">{payload.package_size_unit || "—"}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ingredients */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Ingredientes</CardTitle>
        </CardHeader>
        <CardContent>
          {editing ? (
            <Textarea
              value={payload.ingredients_text || ""}
              onChange={(e) => updateField("ingredients_text", e.target.value)}
              rows={4}
              placeholder="Lista de ingredientes..."
            />
          ) : (
            <p className="text-sm">{payload.ingredients_text || <span className="text-muted-foreground italic">Não identificados</span>}</p>
          )}
          {payload.allergens?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {payload.allergens.map((a: string, i: number) => (
                <Badge key={i} variant="destructive" className="text-xs">{a}</Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nutrition */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Tabela Nutricional (por 100g/100ml)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: "energy_kcal_100g", label: "Calorias (kcal)" },
              { key: "carbs_100g", label: "Carboidratos (g)" },
              { key: "sugars_100g", label: "Açúcares (g)" },
              { key: "proteins_100g", label: "Proteínas (g)" },
              { key: "total_fat_100g", label: "Gorduras totais (g)" },
              { key: "saturated_fat_100g", label: "Gordura saturada (g)" },
              { key: "trans_fat_100g", label: "Gordura trans (g)" },
              { key: "fiber_100g", label: "Fibras (g)" },
              { key: "sodium_mg_100g", label: "Sódio (mg)" },
            ].map(({ key, label }) => (
              <div key={key}>
                <Label className="text-[11px] text-muted-foreground">{label}</Label>
                {editing ? (
                  <Input
                    type="number"
                    step="0.1"
                    value={payload.nutrition?.[key] ?? ""}
                    onChange={(e) => updateNutrition(key, e.target.value)}
                    className="h-8 text-sm"
                  />
                ) : (
                  <p className="text-sm font-medium">{payload.nutrition?.[key] ?? "—"}</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" className="flex-1 gap-2" onClick={onBack}>
          <Trash2 className="w-4 h-4" /> Descartar
        </Button>
        <Button className="flex-1 gap-2" onClick={handleConfirm} disabled={confirm.isPending}>
          {confirm.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Confirmar e Salvar
        </Button>
      </div>
    </div>
  );
};

export default AnalysisReview;
