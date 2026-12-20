import { Monitor, Smartphone, Tv, Gamepad2, Laptop, Tablet, Speaker, Printer, WashingMachine } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useElecRecommendations, useElecProfile } from "@/hooks/useElectronics";
import { Badge } from "@/components/ui/badge";

const categoryIcons: Record<string, any> = {
  videogame: Gamepad2,
  notebook: Laptop,
  tablet: Tablet,
  desktop: Monitor,
  celular: Smartphone,
  caixa_som: Speaker,
  impressora: Printer,
  lavar_roupa: WashingMachine,
  secadora: Tv,
  microondas: Tv,
  lava_loucas: Tv,
};

const categoryLabels: Record<string, string> = {
  videogame: "Videogame",
  notebook: "Notebook",
  tablet: "Tablet",
  desktop: "PC Desktop",
  celular: "Celular",
  caixa_som: "Caixa de Som",
  impressora: "Impressora",
  lavar_roupa: "Lavar Roupa",
  secadora: "Secadora",
  microondas: "Microondas",
  lava_loucas: "Lava-louças",
};

const ElecDashboard = () => {
  const { data: recs, isLoading } = useElecRecommendations();
  const { data: profile } = useElecProfile();

  const scoreColor = (score: number) => {
    if (score >= 8) return "text-green-500";
    if (score >= 5) return "text-yellow-500";
    return "text-muted-foreground";
  };

  return (
    <div className="space-y-4">
      {profile?.city && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4">
            <p className="text-sm text-foreground">
              📍 <span className="font-medium">{profile.city}/{profile.state}</span> · Recomendações personalizadas por IA
            </p>
          </CardContent>
        </Card>
      )}

      {!recs?.length && !isLoading && (
        <Card>
          <CardContent className="p-8 text-center">
            <Monitor className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Nenhuma recomendação ainda. Vá na aba <strong>Perfil & IA</strong> para gerar análise personalizada.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {recs?.map((rec) => {
          const Icon = categoryIcons[rec.category] || Monitor;
          const label = categoryLabels[rec.category] || rec.category;
          const products = (rec.top_products as any[]) || [];

          return (
            <Card key={rec.id} className="bg-card/80 backdrop-blur-sm border-border hover:border-primary/30 transition-colors">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary" />
                    {label}
                  </CardTitle>
                  <Badge variant="outline" className={scoreColor(rec.need_score || 0)}>
                    {rec.need_score}/10
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {rec.reason_ai && (
                  <p className="text-xs text-muted-foreground">{rec.reason_ai}</p>
                )}
                {products.length > 0 && (
                  <div className="space-y-1">
                    {products.slice(0, 3).map((p: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs">
                        <span className="text-foreground truncate">{p.name}</span>
                        <span className="text-primary font-medium whitespace-nowrap ml-2">
                          R$ {p.price?.toLocaleString("pt-BR")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ElecDashboard;
