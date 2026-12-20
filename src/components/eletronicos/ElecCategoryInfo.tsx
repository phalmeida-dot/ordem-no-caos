import { Monitor, Laptop, Tablet, Gamepad2, ExternalLink, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { openExternal } from "@/lib/open-external";
const mlLink = (name: string) => `https://lista.mercadolivre.com.br/${encodeURIComponent(name)}`;
const amzLink = (name: string) => `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;

const categories = [
  {
    title: "Leve (Office/Pesquisa)",
    icon: Laptop,
    description: "Navegação, documentos, videoconferência",
    products: [
      { name: "Dell Inspiron i5 8GB", price: "R$ 2.800", score: "8.5/10" },
      { name: "Lenovo IdeaPad Slim 3", price: "R$ 3.400", score: "9.2/10" },
      { name: "Acer Aspire 5 i5", price: "R$ 2.600", score: "8.0/10" },
    ],
  },
  {
    title: "Médio (Edição/Produção)",
    icon: Monitor,
    description: "Edição de fotos, vídeos leves, produção de conteúdo",
    products: [
      { name: "Lenovo Ryzen 7 16GB", price: "R$ 3.900", score: "9.0/10" },
      { name: "ASUS VivoBook Pro", price: "R$ 4.200", score: "8.8/10" },
      { name: "Dell Vostro Ryzen 5", price: "R$ 3.500", score: "8.5/10" },
    ],
  },
  {
    title: "Poderoso (Games/Vídeo)",
    icon: Gamepad2,
    description: "Gaming, edição 4K, modelagem 3D, streaming",
    products: [
      { name: "Acer Nitro V15 RTX4060", price: "R$ 5.800", score: "9.1/10" },
      { name: "Lenovo LOQ RTX4070", price: "R$ 7.200", score: "9.4/10" },
      { name: "PC Desktop RTX4070 32GB", price: "R$ 8.200", score: "9.0/10" },
    ],
  },
  {
    title: "Tablets",
    icon: Tablet,
    description: "Aulas, leitura, entretenimento, trabalhos leves",
    products: [
      { name: "Samsung Galaxy Tab A9", price: "R$ 1.200", score: "8.0/10" },
      { name: "iPad 10ª Geração", price: "R$ 3.300", score: "9.2/10" },
      { name: "Xiaomi Redmi Pad SE", price: "R$ 1.000", score: "7.8/10" },
    ],
  },
];

const ElecCategoryInfo = () => {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Categorias de informática organizadas por perfil de uso. Clique nos ícones para ver preços nos marketplaces.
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
                <p className="text-xs text-muted-foreground">{cat.description}</p>
              </CardHeader>
              <CardContent className="space-y-2">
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

export default ElecCategoryInfo;
