import { useState } from "react";
import { Search, Loader2, ExternalLink, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useElecProfile } from "@/hooks/useElectronics";
import { openExternal } from "@/lib/open-external";
interface SearchResult {
  name: string;
  price: number;
  shipping: number;
  store: string;
  url: string;
  score: number;
  thumbnail?: string;
}

const ElecSearch = () => {
  const { user } = useAuth();
  const { data: profile } = useElecProfile();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("electronics-agent", {
        body: {
          messages: [{
            role: "user",
            content: `Pesquise "${query}" e retorne um JSON array com até 8 produtos. Cada objeto: {name, price (number BRL), shipping (number BRL estimado para ${profile?.city || "Brasil"}), store (nome da loja), url ("https://lista.mercadolivre.com.br/" + encodeURIComponent(name)), score (custo-benefício 1-10)}. Retorne APENAS o JSON array, sem texto adicional.`,
          }],
          userProfile: { city: profile?.city, state: profile?.state, cep: profile?.cep },
        },
      });

      if (error) throw error;

      let parsed: SearchResult[] = [];
      try {
        const jsonMatch = data.reply.match(/\[[\s\S]*\]/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        toast.error("Não foi possível processar os resultados");
      }

      setResults(parsed);

      // Save to cache
      if (parsed.length && user) {
        const rows = parsed.map((p) => ({
          user_id: user.id,
          product_name: p.name,
          category: query,
          price_brl: p.price,
          shipping_brl: p.shipping || 0,
          store_name: p.store,
          store_url: p.url,
          score_value: p.score,
        }));
        await supabase.from("electronics_prices").insert(rows);
      }
    } catch (err) {
      toast.error("Erro na busca");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            Busca Inteligente de Mercado
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Pesquise qualquer produto. A IA compara preços, calcula frete para {profile?.city || "sua região"} e avalia custo-benefício.
          </p>

          <div className="flex gap-2">
            <Input
              placeholder='Ex: "notebook gamer custo baixo" ou "máquina lavar 10kg"'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={loading || !query.trim()}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Preço + Frete</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead className="text-center">C/Benefício</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm max-w-[200px] truncate">{r.name}</TableCell>
                      <TableCell className="text-right text-sm">
                        <span className="text-primary font-medium">R$ {r.price?.toLocaleString("pt-BR")}</span>
                        {r.shipping > 0 && (
                          <span className="text-xs text-muted-foreground block">+ R$ {r.shipping?.toLocaleString("pt-BR")} frete</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{r.store}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={r.score >= 8 ? "text-green-500" : r.score >= 5 ? "text-yellow-500" : "text-muted-foreground"}>
                          {r.score}/10
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {r.url && (
                            <button onClick={() => openExternal(r.url)} title="Mercado Livre" className="p-1 rounded hover:bg-secondary">
                              <ShoppingCart className="w-3.5 h-3.5 text-yellow-500" />
                            </button>
                          )}
                          <button
                            onClick={() => openExternal(`https://www.amazon.com.br/s?k=${encodeURIComponent(r.name)}`)}
                            title="Amazon"
                            className="p-1 rounded hover:bg-secondary"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ElecSearch;
