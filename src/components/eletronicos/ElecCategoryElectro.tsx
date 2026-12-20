import { Smartphone, Speaker, Printer, ExternalLink, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { openExternal } from "@/lib/open-external";
const mlLink = (name: string) => `https://lista.mercadolivre.com.br/${encodeURIComponent(name)}`;
const amzLink = (name: string) => `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;

const categories = [
  {
    title: "Celulares",
    icon: Smartphone,
    description: "Smartphones para comunicação, crypto, apps e produtividade",
    products: [
      { name: "Motorola Moto G85", price: "R$ 1.600", score: "8.5/10" },
      { name: "Samsung Galaxy A55", price: "R$ 1.900", score: "8.8/10" },
      { name: "Xiaomi Redmi Note 13", price: "R$ 1.300", score: "8.2/10" },
      { name: "iPhone 15", price: "R$ 4.200", score: "9.0/10" },
    ],
  },
  {
    title: "Caixas de Som",
    icon: Speaker,
    description: "Áudio para música, podcasts e produção",
    products: [
      { name: "JBL Charge 5", price: "R$ 850", score: "9.0/10" },
      { name: "JBL Flip 6", price: "R$ 650", score: "8.7/10" },
      { name: "Harman Kardon Onyx", price: "R$ 1.500", score: "9.2/10" },
      { name: "Sony SRS-XB33", price: "R$ 900", score: "8.5/10" },
    ],
  },
  {
    title: "Impressoras",
    icon: Printer,
    description: "Jato de tinta, laser e 3D conforme necessidade",
    products: [
      { name: "HP DeskJet 2774", price: "R$ 450", score: "7.5/10" },
      { name: "Brother HL-1212W Laser", price: "R$ 950", score: "8.8/10" },
      { name: "Epson EcoTank L3250", price: "R$ 1.100", score: "9.0/10" },
      { name: "Creality Ender 3 V3", price: "R$ 1.800", score: "8.5/10" },
    ],
  },
];

const ElecCategoryElectro = () => {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Eletrônicos essenciais com comparativo de custo-benefício. Clique nos ícones para ver preços nos marketplaces.
      </p>

      <div className="grid grid-cols-1 gap-4">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <Card key={cat.title} className="bg-card/80 backdrop-blur-sm hover:border-primary/30 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Icon className="w-4 h-4 text-primary" />
                  {cat.title}
                </CardTitle>
                <p className="text-xs text-muted-foreground">{cat.description}</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cat.products.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-secondary/30 gap-1">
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
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ElecCategoryElectro;
