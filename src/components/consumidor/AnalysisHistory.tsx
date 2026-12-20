import { Package, Clock, Search } from "lucide-react";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecentAnalyses } from "@/hooks/useConsumidor";

interface Props {
  onOpenAnalysis: (id: string) => void;
  onOpenProduct: (id: string) => void;
}

const AnalysisHistory = ({ onOpenAnalysis, onOpenProduct }: Props) => {
  const { data: analyses, isLoading } = useRecentAnalyses();
  const [search, setSearch] = useState("");

  if (isLoading) return <div className="space-y-2">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16" />)}</div>;

  const filtered = (analyses || []).filter((r: any) => {
    const name = r.products_master?.canonical_name || r.extracted_payload?.product_name || "";
    const brand = r.products_master?.brand || r.extracted_payload?.brand || "";
    const q = search.toLowerCase();
    return name.toLowerCase().includes(q) || brand.toLowerCase().includes(q);
  });

  if (!analyses?.length) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">Nenhuma análise realizada</p>
        <p className="text-sm">Comece avaliando um produto pelo botão "Nova Avaliação".</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar análises..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((run: any) => {
          const name = run.products_master?.canonical_name || run.extracted_payload?.product_name || "Análise";
          const brand = run.products_master?.brand || run.extracted_payload?.brand || "";
          return (
            <Card
              key={run.id}
              className="cursor-pointer hover:border-primary/30 transition-colors"
              onClick={() => run.status === "completed" && run.product_id ? onOpenProduct(run.product_id) : onOpenAnalysis(run.id)}
            >
              <CardContent className="p-3 flex items-center gap-3">
                <Package className="w-9 h-9 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{name}</p>
                  <p className="text-xs text-muted-foreground">{brand} · {new Date(run.created_at).toLocaleDateString("pt-BR")}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge variant={run.status === "completed" ? "default" : run.status === "review" ? "secondary" : "outline"} className="text-[10px]">
                    {run.status === "completed" ? "Concluída" : run.status === "review" ? "Revisão" : run.status}
                  </Badge>
                  {run.confidence && (
                    <span className="text-[10px] text-muted-foreground">{Math.round(run.confidence)}% confiança</span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AnalysisHistory;
