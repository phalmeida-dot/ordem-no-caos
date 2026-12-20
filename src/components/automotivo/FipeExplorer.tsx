import { useState, useMemo } from "react";
import { Search, Star, Heart, ChevronRight, Fuel, Calendar, Tag, Loader2, Youtube, MessageSquare, History, Download, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFipeBrands, useFipeModels, useFipeYears, useFipePrice, useAddFavorite, useAiSearch } from "@/hooks/useAutoSearch";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import jsPDF from "jspdf";
import { createStyledPDF, addSection, addKeyValue, addMarkdownText, addTable, addSpacer, finalizePDF } from "@/lib/pdf-style";

interface Props {
  onSelectVehicle?: (v: any) => void;
}

const FipeExplorer = ({ onSelectVehicle }: Props) => {
  const [brandId, setBrandId] = useState<string | null>(null);
  const [modelId, setModelId] = useState<string | null>(null);
  const [yearId, setYearId] = useState<string | null>(null);
  const [aiQuery, setAiQuery] = useState("");
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [brandFilter, setBrandFilter] = useState("");
  const [modelFilter, setModelFilter] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryIdx, setSelectedHistoryIdx] = useState<number | null>(null);
  const [exploreHistory, setExploreHistory] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem("auto-explore-history") || "[]"); } catch { return []; }
  });

  // Save current exploration to history
  const saveToHistory = () => {
    if (!price || !vehicleName) return;
    const entry = {
      vehicleName,
      brand: price.Marca, model: price.Modelo, year: price.AnoModelo,
      fipePrice: price.Valor, fipeCode: price.CodigoFipe, fuel: price.Combustivel,
      videos: youtubeData?.slice(0, 6) || [],
      opinion: ownerOpinion || null,
      date: new Date().toISOString(),
    };
    const updated = [entry, ...exploreHistory.filter((e: any) => e.vehicleName !== vehicleName)].slice(0, 30);
    setExploreHistory(updated);
    localStorage.setItem("auto-explore-history", JSON.stringify(updated));
    toast.success("Pesquisa salva no histórico!");
  };

  const deleteFromHistory = (idx: number) => {
    const updated = exploreHistory.filter((_: any, i: number) => i !== idx);
    setExploreHistory(updated);
    localStorage.setItem("auto-explore-history", JSON.stringify(updated));
    if (selectedHistoryIdx === idx) setSelectedHistoryIdx(null);
    toast.success("Removido do histórico");
  };

  const exportHistoryPDF = (entry: any) => {
    const ctx = createStyledPDF({
      title: entry.vehicleName,
      subtitle: `FIPE: ${entry.fipePrice} · Combustível: ${entry.fuel} · Código: ${entry.fipeCode || "—"}`,
      module: "Raio-X Automotivo",
    });

    if (entry.opinion) {
      addSection(ctx, "Opinião de Donos");
      addMarkdownText(ctx, entry.opinion);
      addSpacer(ctx);
    }

    if (entry.videos?.length) {
      addSection(ctx, "Vídeos de Review");
      addTable(ctx, {
        headers: ["Título", "Canal", "Link"],
        rows: entry.videos.map((v: any) => [
          v.title || "—",
          v.channelTitle || "—",
          `youtube.com/watch?v=${v.videoId}`,
        ]),
        colWidths: [ctx.usable * 0.45, ctx.usable * 0.25, ctx.usable * 0.3],
      });
    }

    finalizePDF(ctx, `exploracao-${entry.vehicleName.replace(/\s/g, "-")}.pdf`);
    toast.success("PDF exportado!");
  };

  const { data: brands, isLoading: loadingBrands } = useFipeBrands();
  const { data: modelsData, isLoading: loadingModels } = useFipeModels(brandId);
  const { data: years, isLoading: loadingYears } = useFipeYears(brandId, modelId);
  const { data: price, isLoading: loadingPrice } = useFipePrice(brandId, modelId, yearId);
  const addFav = useAddFavorite();
  const aiSearch = useAiSearch();

  const selectedBrand = brands?.find(b => b.codigo === brandId);
  const selectedModel = modelsData?.modelos?.find((m: any) => String(m.codigo) === modelId);

  // Text filter for brands and models
  const filteredBrands = useMemo(() => {
    if (!brands) return [];
    if (!brandFilter.trim()) return brands;
    const q = brandFilter.toLowerCase();
    return brands.filter(b => b.nome.toLowerCase().includes(q));
  }, [brands, brandFilter]);

  const filteredModels = useMemo(() => {
    if (!modelsData?.modelos) return [];
    if (!modelFilter.trim()) return modelsData.modelos;
    const q = modelFilter.toLowerCase();
    return modelsData.modelos.filter((m: any) => m.nome.toLowerCase().includes(q));
  }, [modelsData, modelFilter]);

  // YouTube videos for selected vehicle
  const vehicleName = price ? `${price.Marca} ${price.Modelo} ${price.AnoModelo}` : null;
  const { data: youtubeData, isLoading: loadingYT } = useQuery({
    queryKey: ["auto-youtube", vehicleName],
    queryFn: async () => {
      const bigChannels = "carro chefe|escolha sincera|acelerados|auto esporte|flatout|auto papo|garagem do bellote|quatro rodas";
      const { data, error } = await supabase.functions.invoke("youtube-search", {
        body: {
          query: `"${vehicleName}" review test drive (${bigChannels})`,
          dateFilter: "any",
          locationFilter: "BR",
          maxResults: 15,
          order: "relevance",
        },
      });
      if (error) throw error;
      return data?.videos || [];
    },
    enabled: !!vehicleName,
    staleTime: 1000 * 60 * 30,
  });

  // AI owner opinion summary
  const { data: ownerOpinion, isLoading: loadingOpinion } = useQuery({
    queryKey: ["auto-opinion", vehicleName],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("auto-search", {
        body: { action: "owner-opinion", vehicleName },
      });
      if (error) throw error;
      return data?.opinion || null;
    },
    enabled: !!vehicleName,
    staleTime: 1000 * 60 * 60,
  });

  const handleAiSearch = () => {
    if (!aiQuery.trim()) return;
    setAiResult(null);
    aiSearch.mutate(aiQuery, {
      onSuccess: (data) => setAiResult(data.result),
      onError: () => toast.error("Erro na busca IA"),
    });
  };

  const handleSaveFavorite = () => {
    if (!price || !selectedBrand || !selectedModel) return;
    const numPrice = parseFloat(price.Valor.replace(/[R$\s.]/g, "").replace(",", ".")) || 0;
    addFav.mutate({
      brand: price.Marca, model: price.Modelo, year_label: `${price.AnoModelo}`,
      fipe_code: price.CodigoFipe, fipe_price: numPrice,
      brand_code: brandId!, model_code: modelId!, year_code: yearId!,
      fuel: price.Combustivel,
    }, {
      onSuccess: () => toast.success("Salvo nos favoritos!"),
      onError: () => toast.error("Erro ao salvar"),
    });
  };
  return (
    <div className="space-y-6">
      {/* AI Search */}
      <Card className="p-4 bg-card/80 backdrop-blur border-primary/20">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder='Busca IA: "melhor SUV família até R$150k baixa manutenção"'
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAiSearch()}
              className="pl-10"
            />
          </div>
          <Button onClick={handleAiSearch} disabled={aiSearch.isPending || !aiQuery.trim()}>
            {aiSearch.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Buscar"}
          </Button>
        </div>
        <AnimatePresence>
          {aiResult && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-4 rounded-xl bg-secondary/50 border border-border overflow-hidden">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{aiResult}</ReactMarkdown>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* FIPE Cascading Selects with text filter */}
      <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
        <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
          <Tag className="w-4 h-4 text-primary" /> Consulta Tabela FIPE
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Brand with filter */}
          <div>
            <Input
              placeholder="Filtrar marca..."
              value={brandFilter}
              onChange={e => setBrandFilter(e.target.value)}
              className="mb-1 h-8 text-xs"
            />
            <Select value={brandId || ""} onValueChange={v => { setBrandId(v); setModelId(null); setYearId(null); setModelFilter(""); }}>
              <SelectTrigger>
                <SelectValue placeholder={loadingBrands ? "Carregando..." : "Marca"} />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {filteredBrands.map(b => (
                  <SelectItem key={b.codigo} value={b.codigo}>{b.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Model with filter */}
          <div>
            <Input
              placeholder="Filtrar modelo..."
              value={modelFilter}
              onChange={e => setModelFilter(e.target.value)}
              className="mb-1 h-8 text-xs"
              disabled={!brandId}
            />
            <Select value={modelId || ""} onValueChange={v => { setModelId(v); setYearId(null); }} disabled={!brandId}>
              <SelectTrigger>
                <SelectValue placeholder={loadingModels ? "Carregando..." : "Modelo"} />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {filteredModels.map((m: any) => (
                  <SelectItem key={m.codigo} value={String(m.codigo)}>{m.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Year */}
          <div>
            <div className="h-8 mb-1" /> {/* spacer to align */}
            <Select value={yearId || ""} onValueChange={setYearId} disabled={!modelId}>
              <SelectTrigger>
                <SelectValue placeholder={loadingYears ? "Carregando..." : "Ano"} />
              </SelectTrigger>
              <SelectContent>
              {years?.map((y: any) => {
                  const label = y.nome?.replace(/^32000/, "Zero KM");
                  return <SelectItem key={y.codigo} value={y.codigo}>{label}</SelectItem>;
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Price Result with image */}
        <AnimatePresence>
          {loadingPrice && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </motion.div>
          )}
          {price && !loadingPrice && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mt-4 p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Tabela FIPE — {price.MesReferencia}</p>
                      <h4 className="text-lg font-bold text-foreground">{price.Marca} {price.Modelo}</h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" /> {price.AnoModelo}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Fuel className="w-3 h-3" /> {price.Combustivel}
                        </span>
                        <span className="text-xs text-muted-foreground">FIPE: {price.CodigoFipe}</span>
                      </div>
                    </div>
                    <p className="text-2xl font-extrabold text-primary">{price.Valor}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Button size="sm" variant="outline" onClick={handleSaveFavorite} disabled={addFav.isPending}>
                      <Heart className="w-3.5 h-3.5 mr-1" /> Favoritar
                    </Button>
                    <Button size="sm" onClick={() => onSelectVehicle?.({
                      brand: price.Marca, model: price.Modelo, year: price.AnoModelo,
                      price: price.Valor, fuel: price.Combustivel, fipeCode: price.CodigoFipe,
                      brandCode: brandId, modelCode: modelId, yearCode: yearId,
                    })}>
                      <ChevronRight className="w-3.5 h-3.5 mr-1" /> Comparar
                    </Button>
                    <Button size="sm" variant="outline" onClick={saveToHistory}>
                      <History className="w-3.5 h-3.5 mr-1" /> Salvar Pesquisa
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Owner opinions (AI summary) */}
      <AnimatePresence>
        {price && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" /> Opinião de Donos — {price.Marca} {price.Modelo}
              </h3>
              {loadingOpinion ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                  <Loader2 className="w-4 h-4 animate-spin" /> Gerando resumo de opiniões...
                </div>
              ) : ownerOpinion ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{ownerOpinion}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Opiniões não disponíveis no momento.</p>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* YouTube reviews */}
      <AnimatePresence>
        {price && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-500" /> Reviews YouTube — {price.Marca} {price.Modelo}
              </h3>
              {loadingYT ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                  <Loader2 className="w-4 h-4 animate-spin" /> Buscando vídeos...
                </div>
              ) : youtubeData && youtubeData.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {youtubeData.slice(0, 6).map((video: any) => (
                    <a key={video.videoId} href={`https://www.youtube.com/watch?v=${video.videoId}`}
                      target="_blank" rel="noopener noreferrer"
                      className="flex gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors group">
                      <img src={video.thumbnail} alt={video.title}
                        className="w-28 h-20 object-cover rounded-md flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {video.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">{video.channelTitle}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(video.publishedAt).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum vídeo encontrado.</p>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exploration history */}
      <Card className="p-4 bg-card/80 backdrop-blur border-border/50">
        <button onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between text-sm font-semibold text-foreground">
          <span className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" /> Histórico de Pesquisas ({exploreHistory.length})
          </span>
          <ChevronRight className={`w-4 h-4 transition-transform ${showHistory ? "rotate-90" : ""}`} />
        </button>

        <AnimatePresence>
          {showHistory && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3">
              {exploreHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhuma pesquisa salva. Explore um veículo e clique em "Salvar Pesquisa".</p>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {exploreHistory.map((entry: any, idx: number) => {
                    const isExpanded = selectedHistoryIdx === idx;
                    return (
                      <div key={`${entry.vehicleName}-${idx}`}>
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                          <button onClick={() => setSelectedHistoryIdx(isExpanded ? null : idx)} className="flex-1 text-left">
                            <p className="text-xs font-semibold text-foreground">{entry.vehicleName}</p>
                            <p className="text-[10px] text-muted-foreground">
                              FIPE: {entry.fipePrice} · {entry.fuel} · {new Date(entry.date).toLocaleDateString("pt-BR")}
                            </p>
                          </button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => exportHistoryPDF(entry)}>
                            <Download className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                            onClick={() => deleteFromHistory(idx)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                              className="mt-2 space-y-3 p-4 rounded-lg bg-secondary/20 border border-border/50">
                              {/* Opinion */}
                              {entry.opinion && (
                                <div>
                                  <h5 className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                                    <MessageSquare className="w-3 h-3" /> Opinião de Donos
                                  </h5>
                                  <div className="prose prose-sm dark:prose-invert max-w-none text-xs">
                                    <ReactMarkdown>{entry.opinion}</ReactMarkdown>
                                  </div>
                                </div>
                              )}
                              {/* Videos */}
                              {entry.videos && entry.videos.length > 0 && (
                                <div>
                                  <h5 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                                    <Youtube className="w-3 h-3 text-destructive" /> Reviews ({entry.videos.length})
                                  </h5>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                    {entry.videos.map((video: any) => (
                                      <a key={video.videoId} href={`https://www.youtube.com/watch?v=${video.videoId}`}
                                        target="_blank" rel="noopener noreferrer"
                                        className="flex gap-2 p-2 rounded-lg hover:bg-secondary/50 transition-colors group">
                                        <img src={video.thumbnail} alt={video.title}
                                          className="w-20 h-14 object-cover rounded flex-shrink-0" />
                                        <div className="min-w-0">
                                          <p className="text-[11px] font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                                            {video.title}
                                          </p>
                                          <p className="text-[10px] text-muted-foreground">{video.channelTitle}</p>
                                        </div>
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
};

export default FipeExplorer;
