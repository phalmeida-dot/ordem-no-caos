import { useState, useRef } from "react";
import { Scale, Trash2, Loader2, Sparkles, X, Download, History, Youtube, Heart, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMotoAiAnalysis, useMotoFavorites } from "@/hooks/useMotoSearch";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { createStyledPDF, addSection, addTable, addMarkdownText, addSpacer, finalizePDF } from "@/lib/pdf-style";

interface Vehicle {
  brand: string; model: string; year: string | number;
  price: string; fuel: string; fipeCode?: string;
}

interface Props {
  vehicles: Vehicle[];
  onRemove: (idx: number) => void;
  onClear: () => void;
  onAddVehicle?: (v: Vehicle) => void;
}

const fmtYear = (y: string | number) => String(y).replace(/^32000$/, "Zero KM").replace(/^32000/, "Zero KM");

const MotoComparator = ({ vehicles, onRemove, onClear, onAddVehicle }: Props) => {
  const { user } = useAuth();
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const aiAnalysis = useMotoAiAnalysis();
  const { data: favorites } = useMotoFavorites();
  const analysisRef = useRef<HTMLDivElement>(null);

  const vehicleNames = vehicles.map(v => `${v.brand} ${v.model} ${v.year}`);
  const { data: ytVideos, isLoading: loadingYT } = useQuery({
    queryKey: ["moto-compare-yt", vehicleNames.join(",")],
    queryFn: async () => {
      const results: Record<string, any[]> = {};
      const bigChannels = "moto.com.br|motovelocidade|motociclismo online|roberto moto adventure|garage 41|duas rodas|motocom";
      for (const name of vehicleNames) {
        try {
          const { data } = await supabase.functions.invoke("youtube-search", {
            body: { query: `"${name}" review test ride (${bigChannels})`, dateFilter: "any", locationFilter: "BR", maxResults: 15, order: "relevance" },
          });
          results[name] = data?.videos?.slice(0, 6) || [];
        } catch { results[name] = []; }
      }
      return results;
    },
    enabled: vehicleNames.length >= 2 && !!analysis,
    staleTime: 1000 * 60 * 30,
  });

  const { data: history, refetch: refetchHistory } = useQuery({
    queryKey: ["moto-comparisons", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("moto_comparisons" as any)
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user && showHistory,
  });

  const handleAnalyze = () => {
    if (vehicles.length < 2) { toast.error("Adicione pelo menos 2 motos para comparar"); return; }
    setAnalysis(null);
    aiAnalysis.mutate({ vehicles }, {
      onSuccess: async (data) => {
        setAnalysis(data.analysis);
        if (user) {
          await supabase.from("moto_comparisons" as any).insert({
            user_id: user.id, vehicles: vehicles as any, analysis_markdown: data.analysis, winner: null,
          } as any);
          refetchHistory();
        }
      },
      onError: () => toast.error("Erro na análise IA"),
    });
  };

  const handleExportPDF = () => {
    if (!analysis) return;
    const title = vehicles.map(v => `${v.brand} ${v.model}`).join(" vs ");
    const ctx = createStyledPDF({ title: "Análise Comparativa Motos", subtitle: title, module: "Raio-X Motociclismo" });
    addSection(ctx, "Motos Comparadas");
    addTable(ctx, {
      headers: ["Moto", "Ano", "Combustível", "Preço FIPE"],
      rows: vehicles.map(v => [`${v.brand} ${v.model}`, fmtYear(v.year), v.fuel, v.price]),
      colWidths: [ctx.usable * 0.35, ctx.usable * 0.15, ctx.usable * 0.2, ctx.usable * 0.3],
    });
    addSpacer(ctx);
    addSection(ctx, "Análise IA");
    addMarkdownText(ctx, analysis);
    finalizePDF(ctx, `comparativo-motos-${vehicles.map(v => v.model.replace(/\s/g, "")).join("-")}.pdf`);
    toast.success("PDF exportado!");
  };

  const loadFromHistory = (item: any) => { setAnalysis(item.analysis_markdown); setShowHistory(false); };

  return (
    <div className="space-y-6">
      {favorites && favorites.length > 0 && (
        <Card className="p-4 bg-card/80 backdrop-blur border-primary/20">
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
            <Heart className="w-3 h-3 text-primary" /> Adicionar favorito ao comparativo
          </h4>
          <div className="flex flex-wrap gap-2">
            {favorites.map((f: any) => {
              const alreadyAdded = vehicles.some(v => v.brand === f.brand && v.model === f.model && String(v.year) === String(f.year_label));
              return (
                <Button key={f.id} size="sm" variant={alreadyAdded ? "secondary" : "outline"}
                  disabled={alreadyAdded || vehicles.length >= 5}
                  onClick={() => {
                    if (onAddVehicle) {
                      onAddVehicle({
                        brand: f.brand, model: f.model, year: f.year_label || "2024",
                        price: f.fipe_price?.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) || "N/A",
                        fuel: f.fuel || "Gasolina", fipeCode: f.fipe_code || undefined,
                      });
                      toast.success(`${f.brand} ${f.model} adicionado!`);
                    }
                  }}
                  className="text-xs gap-1">
                  {alreadyAdded ? "✓" : <Plus className="w-3 h-3" />} {f.brand} {f.model} {f.year_label}
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Scale className="w-4 h-4 text-primary" /> Motos para Comparar ({vehicles.length}/5)
          </h3>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)} className="text-xs gap-1"><History className="w-3 h-3" /> Histórico</Button>
            {vehicles.length > 0 && <Button variant="ghost" size="sm" onClick={onClear} className="text-xs"><Trash2 className="w-3 h-3 mr-1" /> Limpar</Button>}
          </div>
        </div>

        {vehicles.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Use a aba <strong>Explorar</strong> para buscar motos e clicar em "Comparar"</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <AnimatePresence>
              {vehicles.map((v, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                  className="relative rounded-xl bg-secondary/50 border border-border overflow-hidden">
                  <div className="p-3">
                    <button onClick={() => onRemove(i)} className="absolute top-2 right-2 p-1 rounded-full bg-background/80 hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <p className="text-sm font-bold text-foreground">{v.brand} {v.model}</p>
                    <p className="text-xs text-muted-foreground">{fmtYear(v.year)} · {v.fuel}</p>
                    <p className="text-sm font-semibold text-primary mt-1">{v.price}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {vehicles.length >= 2 && (
          <Button onClick={handleAnalyze} disabled={aiAnalysis.isPending} className="w-full mt-4 gap-2">
            {aiAnalysis.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Análise IA Completa
          </Button>
        )}
      </Card>

      {/* History */}
      <AnimatePresence>
        {showHistory && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><History className="w-4 h-4 text-primary" /> Histórico de Comparações</h3>
              {!history || history.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhuma comparação salva ainda.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {history.map((item: any) => {
                    const vs = (item.vehicles as any[]) || [];
                    return (
                      <div key={item.id} className="flex items-center gap-2 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                        <button onClick={() => loadFromHistory(item)} className="flex-1 text-left">
                          <p className="text-xs font-semibold text-foreground">{vs.map((v: any) => `${v.brand} ${v.model}`).join(" vs ")}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(item.created_at).toLocaleDateString("pt-BR")}</p>
                        </button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={async (e) => {
                            e.stopPropagation();
                            await supabase.from("moto_comparisons" as any).delete().eq("id", item.id);
                            toast.success("Comparação apagada");
                            refetchHistory();
                          }}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comparison table */}
      {vehicles.length >= 2 && (
        <Card className="p-5 bg-card/80 backdrop-blur border-border/50 overflow-x-auto">
          <h3 className="text-sm font-semibold text-foreground mb-3">Tabela Comparativa</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 text-muted-foreground">Atributo</th>
                {vehicles.map((v, i) => <th key={i} className="text-center py-2 text-foreground font-semibold">{v.brand} {v.model}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                { label: "Ano", getter: (v: Vehicle) => fmtYear(v.year) },
                { label: "Combustível", getter: (v: Vehicle) => v.fuel },
                { label: "Preço FIPE", getter: (v: Vehicle) => v.price },
                { label: "IPVA est. (2%)", getter: (v: Vehicle) => {
                  const num = parseFloat(String(v.price).replace(/[R$\s.]/g, "").replace(",", "."));
                  return isNaN(num) ? "—" : (num * 0.02).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
                }},
              ].map((row, ri) => (
                <tr key={ri} className="border-b border-border/50">
                  <td className="py-2 text-muted-foreground">{row.label}</td>
                  {vehicles.map((v, vi) => <td key={vi} className="py-2 text-center text-foreground">{row.getter(v)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* AI Analysis */}
      <AnimatePresence>
        {analysis && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-5 bg-gradient-to-br from-primary/5 to-transparent border-primary/20" ref={analysisRef}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> Análise IA</h3>
                <Button size="sm" variant="outline" onClick={handleExportPDF} className="text-xs gap-1"><Download className="w-3 h-3" /> PDF</Button>
              </div>
              <div className="prose prose-sm dark:prose-invert max-w-none"><ReactMarkdown>{analysis}</ReactMarkdown></div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* YouTube videos */}
      <AnimatePresence>
        {analysis && ytVideos && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2"><Youtube className="w-4 h-4 text-destructive" /> Reviews das Motos Comparadas</h3>
              {loadingYT ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4"><Loader2 className="w-4 h-4 animate-spin" /> Buscando vídeos...</div>
              ) : (
                <div className="space-y-4">
                  {vehicleNames.map((name) => {
                    const vids = ytVideos[name] || [];
                    if (vids.length === 0) return null;
                    return (
                      <div key={name}>
                        <h4 className="text-xs font-semibold text-muted-foreground mb-2">{name}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {vids.map((video: any) => (
                            <a key={video.videoId} href={`https://www.youtube.com/watch?v=${video.videoId}`} target="_blank" rel="noopener noreferrer"
                              className="flex gap-2 p-2 rounded-lg hover:bg-secondary/50 transition-colors group">
                              <img src={video.thumbnail} alt={video.title} className="w-24 h-16 object-cover rounded flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">{video.title}</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5">{video.channelTitle}</p>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MotoComparator;
