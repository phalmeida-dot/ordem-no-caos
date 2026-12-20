import { WashingMachine, Microwave, Wind, Droplets, ExternalLink, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { openExternal } from "@/lib/open-external";
const mlLink = (name: string) => `https://lista.mercadolivre.com.br/${encodeURIComponent(name)}`;
const amzLink = (name: string) => `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;

const categories = [
  {
    title: "Lavar Roupa",
    icon: WashingMachine,
    products: [
      { name: "Brastemp BWH12 12kg", price: "R$ 2.300", score: "9.0/10" },
      { name: "Electrolux LEV12 12kg", price: "R$ 1.900", score: "8.5/10" },
      { name: "Samsung WW11B 11kg", price: "R$ 2.800", score: "9.2/10" },
      { name: "Consul CWH12 12kg", price: "R$ 1.600", score: "8.0/10" },
    ],
  },
  {
    title: "Secadora",
    icon: Wind,
    products: [
      { name: "Brastemp BSR10 10kg", price: "R$ 2.500", score: "8.8/10" },
      { name: "Electrolux SVP11 11kg", price: "R$ 2.200", score: "8.5/10" },
      { name: "Samsung DV15 15kg", price: "R$ 3.100", score: "9.0/10" },
    ],
  },
  {
    title: "Microondas",
    icon: Microwave,
    products: [
      { name: "Electrolux MEF41 31L", price: "R$ 650", score: "8.5/10" },
      { name: "Panasonic NN-ST67H 32L", price: "R$ 780", score: "9.0/10" },
      { name: "Brastemp BMO40 30L", price: "R$ 700", score: "8.7/10" },
      { name: "LG MS3091 30L", price: "R$ 600", score: "8.2/10" },
    ],
  },
  {
    title: "Lava-louças",
    icon: Droplets,
    products: [
      { name: "Brastemp BLF10 10 serv.", price: "R$ 2.800", score: "9.0/10" },
      { name: "Electrolux LL10 10 serv.", price: "R$ 2.400", score: "8.7/10" },
      { name: "Midea WQP12 12 serv.", price: "R$ 2.100", score: "8.3/10" },
    ],
  },
];

const ElecCategoryAppliances = () => {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Eletrodomésticos essenciais com análise de custo-benefício. Clique nos ícones para ver preços nos marketplaces.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <Card key={cat.title} className="bg-card/80 backdrop-blur-sm hover:border-primary/30 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Icon className="w-4 h-4 text-primary" />
                  {cat.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {cat.products.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-border/50 last:border-0 gap-1">
                    <span className="text-foreground truncate flex-1">{p.name}</span>
                    <span className="text-primary font-medium mx-1">{p.price}</span>
                    <Badge variant="outline" className="text-[10px] mr-1">{p.score}</Badge>
                    <div className="flex gap-0.5 shrink-0">
                      <button onClick={() => openExternal(mlLink(p.name))} title="Mercado Livre" className="p-1 rounded hover:bg-secondary transition-colors">
                        <ShoppingCart className="w-3.5 h-3.5 text-yellow-500" />
                      </button>
                      <button onClick={() => openExternal(amzLink(p.name))} title="Amazon" className="p-1 rounded hover:bg-secondary transition-colors">
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ElecCategoryAppliances;
