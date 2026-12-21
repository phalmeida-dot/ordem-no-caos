import { useState, useEffect, useCallback, useRef } from "react";
import { FileText, Download, Sparkles, Filter, FileDown, History, Trash2, Eye, Save, Check } from "lucide-react";
import { InfoTooltip } from "@/components/InfoTooltip";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { useReportHistory, useSaveReportHistory, useDeleteReportHistory, ReportHistoryItem } from "@/hooks/useReportHistory";
import { useLanguage } from "@/contexts/LanguageContext";
import type { HouseholdProfile } from "@/lib/household";
import type { PensionProfile } from "@/lib/pension";
import type { PurchaseDecision } from "@/lib/purchase";
import type { TaxRateDaily } from "@/lib/taxes";

const MODULES = [
  { value: "ordem-financeira", label: "Ordem Financeira" },
  { value: "tributos-juros", label: "Tributos & Juros" },
  { value: "sinais-liquidez", label: "Sinais de Liquidez" },
  { value: "previdencias", label: "Previdências" },
  { value: "aquisicoes", label: "Aquisições" },
];

const COLORS = ["hsl(var(--primary))", "hsl(var(--module-finance))", "hsl(var(--module-tax))", "hsl(var(--module-pension))", "hsl(var(--module-liquidity))"];

const fmt = (val: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(val);

// Modo 100% offline: relatórios são consolidados localmente no aparelho.

const BADGE_EMOJIS: Record<string, string> = {
  "Sobrevivente": "🪖", "Resiliente": "🛡️", "Formiga": "🐜", "Construtor": "🏗️",
  "Independente": "🏔️", "Acumulador": "💎", "Elite Estratégica": "👑",
};

interface Transaction { id: string; amount: number; type: string; date: string; description: string; categories?: { name: string } | null; }
interface Investment { id: string; name: string; type: string; quantity: number; average_price: number; current_price: number; }

const RelatoriosONC = () => {
  const { t } = useLanguage();
  const [selectedModules, setSelectedModules] = useState<string[]>(MODULES.map(m => m.value));
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const reportRef = useRef<HTMLDivElement>(null);
  const [reportTitle, setReportTitle] = useState("");

  const [household, setHousehold] = useState<HouseholdProfile | null>(null);
  const [taxRates, setTaxRates] = useState<TaxRateDaily[]>([]);
  const [pension, setPension] = useState<PensionProfile | null>(null);
  const [purchases, setPurchases] = useState<PurchaseDecision[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [aiReport, setAiReport] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [viewingHistoryItem, setViewingHistoryItem] = useState<ReportHistoryItem | null>(null);

  const { data: history, isLoading: historyLoading } = useReportHistory();
  const saveReport = useSaveReportHistory();
  const deleteReport = useDeleteReportHistory();

  const toggleModule = (value: string) => {
    setSelectedModules(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  };

  const selectAll = () => setSelectedModules(MODULES.map(m => m.value));
  const selectNone = () => setSelectedModules([]);

  const fetchAllData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const [{ data: hp }, { data: tr }, { data: pp }, { data: pd }, { data: tx }, { data: inv }] = await Promise.all([
        supabase.from("household_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("tax_and_rate_daily").select("*").order("date", { ascending: false }).limit(10),
        supabase.from("pension_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("purchase_decisions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("transactions").select("*, categories(name)").eq("user_id", user.id).order("date", { ascending: false }).limit(200),
        supabase.from("investments").select("*").eq("user_id", user.id),
      ]);
      setHousehold(hp as HouseholdProfile | null);
      setTaxRates((tr || []) as TaxRateDaily[]);
      setPension(pp as PensionProfile | null);
      setPurchases((pd || []) as PurchaseDecision[]);
      setTransactions((tx || []) as Transaction[]);
      setInvestments((inv || []) as Investment[]);
    } catch (err: any) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAllData(); }, []);

  const monthlyData = (() => {
    const map = new Map<string, { month: string; receitas: number; despesas: number }>();
    transactions.forEach(t => {
      const m = t.date.slice(0, 7);
      if (!map.has(m)) map.set(m, { month: m, receitas: 0, despesas: 0 });
      const entry = map.get(m)!;
      if (t.type === "income") entry.receitas += Number(t.amount);
      else entry.despesas += Number(t.amount);
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  })();

  const investmentsByType = (() => {
    const map = new Map<string, number>();
    investments.forEach(inv => {
      const val = Number(inv.quantity) * Number(inv.current_price);
      map.set(inv.type, (map.get(inv.type) || 0) + val);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  })();

  const totalInvested = investments.reduce((s, i) => s + Number(i.quantity) * Number(i.current_price), 0);

  const generateAIReport = useCallback(async () => {
    if (selectedModules.length === 0) { toast.error("Selecione ao menos um módulo"); return; }
    setAiLoading(true);
    setAiReport("");
    setViewingHistoryItem(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const moduleParam = selectedModules.length === MODULES.length ? "all" : selectedModules[0];

      toast.info("Modo 100% offline: gere o relatório consolidado local e exporte em PDF."); setAiLoading(false); return; const resp = await fetch("", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ module: moduleParam, module_keys: selectedModules, date_from: dateFrom, date_to: dateTo }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Erro desconhecido" }));
        toast.error(errData.error || `Erro ${resp.status}`);
        setAiLoading(false);
        return;
      }

      if (!resp.body) throw new Error("No response body");
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) { fullText += content; setAiReport(fullText); }
          } catch { buffer = line + "\n" + buffer; break; }
        }
      }
    } catch (err: any) { toast.error("Erro ao gerar relatório: " + err.message); }
    finally { setAiLoading(false); }
  }, [selectedModules, dateFrom, dateTo]);

  const handleSaveReport = async () => {
    const content = viewingHistoryItem?.content_markdown || aiReport;
    if (!content) { toast.error("Nenhum relatório para salvar"); return; }
    const title = reportTitle || `Relatório ${new Date().toLocaleDateString("pt-BR")}`;
    try {
      await saveReport.mutateAsync({
        id: viewingHistoryItem?.id,
        title,
        module_keys: selectedModules,
        date_from: dateFrom || null,
        date_to: dateTo || null,
        content_markdown: content,
      });
      toast.success("Relatório salvo!");
      setReportTitle("");
    } catch (err: any) { toast.error("Erro ao salvar: " + err.message); }
  };

  const handleDeleteReport = async (id: string) => {
    try {
      await deleteReport.mutateAsync(id);
      if (viewingHistoryItem?.id === id) { setViewingHistoryItem(null); setAiReport(""); }
      toast.success("Relatório excluído");
    } catch (err: any) { toast.error("Erro: " + err.message); }
  };

  const handleViewHistory = (item: ReportHistoryItem) => {
    setViewingHistoryItem(item);
    setAiReport(item.content_markdown);
    setSelectedModules(item.module_keys || []);
    setDateFrom(item.date_from || "");
    setDateTo(item.date_to || "");
    setReportTitle(item.title);
  };

  const exportCSV = (data: Record<string, any>[], filename: string) => {
    if (!data.length) { toast.error("Sem dados para exportar."); return; }
    const headers = Object.keys(data[0]);
    const csv = [headers.join(","), ...data.map(row => headers.map(h => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${filename}.csv`; a.click();
    toast.success("CSV exportado!");
  };

  const exportPDF = async () => {
    if (!reportRef.current) return;
    setPdfLoading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, backgroundColor: "#0a0a0f", logging: false });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.setFillColor(10, 10, 15);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(20);
      pdf.text("Relatório ONC", 10, 15);
      pdf.setFontSize(10);
      pdf.setTextColor(150, 150, 160);
      pdf.text(`Gerado em ${new Date().toLocaleDateString("pt-BR")}`, 10, 22);

      if (household?.wealth_badge) {
        pdf.setFontSize(12);
        pdf.setTextColor(200, 180, 100);
        pdf.text(`${BADGE_EMOJIS[household.wealth_badge] || "🏅"} ${household.wealth_badge} — ${household.wealth_class || ""}`, 10, 30);
      }

      let yOffset = 38;
      if (imgHeight > pageHeight - yOffset) {
        let firstPage = true;
        let remaining = imgHeight;
        while (remaining > 0) {
          if (!firstPage) { pdf.addPage(); pdf.setFillColor(10, 10, 15); pdf.rect(0, 0, pageWidth, pageHeight, "F"); yOffset = 10; }
          pdf.addImage(imgData, "PNG", 10, yOffset, imgWidth, imgHeight, undefined, "FAST", 0);
          remaining -= (pageHeight - yOffset);
          firstPage = false;
        }
      } else {
        pdf.addImage(imgData, "PNG", 10, yOffset, imgWidth, imgHeight);
      }
      pdf.save(`relatorio-onc-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success("PDF exportado!");
    } catch (err: any) { toast.error("Erro ao gerar PDF: " + err.message); }
    finally { setPdfLoading(false); }
  };

  const showModule = (key: string) => selectedModules.includes(key);

  return (
    <ModulePageLayout title={t("nav.reports")} subtitle="Consolidados por módulo" icon={FileText} colorClass="module-reports">
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Module selection */}
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Filter className="w-4 h-4" /> Módulos & Período
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs h-7">Todos</Button>
                <Button variant="ghost" size="sm" onClick={selectNone} className="text-xs h-7">Nenhum</Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {MODULES.map(m => (
                <label key={m.value} className="flex items-center gap-2 cursor-pointer text-sm text-foreground">
                  <Checkbox checked={selectedModules.includes(m.value)} onCheckedChange={() => toggleModule(m.value)} />
                  {m.label}
                </label>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">De</Label>
                <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-secondary border-border" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Até</Label>
                <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-secondary border-border" />
              </div>
            </div>
          </div>

          <Tabs defaultValue="ai" className="w-full">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="ai"><Sparkles className="w-4 h-4 mr-1" /> Relatório IA</TabsTrigger>
              <TabsTrigger value="history"><History className="w-4 h-4 mr-1" /> Histórico</TabsTrigger>
              <TabsTrigger value="data"><Download className="w-4 h-4 mr-1" /> Dados</TabsTrigger>
            </TabsList>

            {/* AI Report Tab */}
            <TabsContent value="ai" className="mt-4 space-y-4">
              <div className="flex gap-2">
                <Button onClick={generateAIReport} disabled={aiLoading || selectedModules.length === 0} className="flex-1 gap-2">
                  <Sparkles className={`w-4 h-4 ${aiLoading ? "animate-pulse" : ""}`} />
                  {aiLoading ? "Gerando relatório..." : "Gerar relatório com IA"}
                </Button>
                {aiReport && (
                  <>
                    <Button onClick={exportPDF} disabled={pdfLoading} variant="outline" className="gap-2">
                      <FileDown className={`w-4 h-4 ${pdfLoading ? "animate-spin" : ""}`} /> PDF
                    </Button>
                  </>
                )}
              </div>

              {/* Save bar */}
              {aiReport && (
                <div className="flex items-center gap-2 bg-secondary/30 border border-border rounded-lg p-3">
                  <Input
                    placeholder="Título do relatório (opcional)"
                    value={reportTitle}
                    onChange={e => setReportTitle(e.target.value)}
                    className="flex-1 h-8 text-sm"
                  />
                  <Button size="sm" onClick={handleSaveReport} disabled={saveReport.isPending} className="gap-1">
                    <Save className="w-3.5 h-3.5" />
                    {viewingHistoryItem ? "Atualizar" : "Salvar"}
                  </Button>
                </div>
              )}

              <div ref={reportRef} className="space-y-4">
                {household && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-r from-primary/20 to-primary/5 border border-primary/30 rounded-xl p-4 flex items-center gap-4">
                    <span className="text-4xl">{BADGE_EMOJIS[household.wealth_badge || ""] || "🏅"}</span>
                    <div>
                      <p className="text-lg font-bold text-foreground">{household.wealth_badge}</p>
                      <p className="text-sm text-muted-foreground capitalize">{household.wealth_class}</p>
                      <p className="text-xs text-muted-foreground">Patrimônio: {fmt(household.net_worth_brl)} · Renda: {fmt(household.monthly_income_brl)}/mês</p>
                    </div>
                  </motion.div>
                )}

                {monthlyData.length > 0 && showModule("ordem-financeira") && (
                  <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">Receitas vs Despesas — Últimos meses</h3>
                    <div className="h-[200px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                          <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                          <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                          <Legend />
                          <Bar dataKey="receitas" fill="hsl(var(--module-finance))" radius={[4, 4, 0, 0]} name="Receitas" />
                          <Bar dataKey="despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Despesas" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {investmentsByType.length > 0 && showModule("ordem-financeira") && (
                  <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">Patrimônio Investido: {fmt(totalInvested)}</h3>
                    <div className="h-[180px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={investmentsByType} cx="50%" cy="50%" outerRadius={65} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {investmentsByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {aiReport && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-card border border-border rounded-xl p-5 prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{aiReport}</ReactMarkdown>
                  </motion.div>
                )}
              </div>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="mt-4 space-y-3">
              {historyLoading ? (
                <div className="text-center py-8 text-muted-foreground">Carregando histórico...</div>
              ) : !history?.length ? (
                <div className="text-center py-12 text-muted-foreground">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhum relatório salvo ainda.</p>
                  <p className="text-xs mt-1">Gere um relatório com IA e clique em "Salvar".</p>
                </div>
              ) : (
                history.map(item => (
                  <div key={item.id} className="bg-card border border-border rounded-lg p-4 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground">{new Date(item.created_at).toLocaleDateString("pt-BR")}</span>
                        <div className="flex gap-1">
                          {item.module_keys?.map(k => (
                            <span key={k} className="text-[9px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">{k}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewHistory(item)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteReport(item.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>

            {/* Data & Export Tab */}
            <TabsContent value="data" className="mt-4 space-y-4">
              {showModule("ordem-financeira") && household && (
                <DataSection title="Ordem Financeira" onExport={() => exportCSV([household], "ordem-financeira")}>
                  <TableRow label="Classe" value={household.wealth_class || "—"} />
                  <TableRow label="Insígnia" value={household.wealth_badge || "—"} />
                  <TableRow label="Renda BRL" value={fmt(household.monthly_income_brl)} />
                  <TableRow label="Patrimônio BRL" value={fmt(household.net_worth_brl)} />
                  <TableRow label="Emprego" value={household.employment_type} />
                  <TableRow label="Membros" value={String(household.family_members_count)} />
                </DataSection>
              )}

              {showModule("tributos-juros") && taxRates.length > 0 && (
                <DataSection title="Tributos & Juros" onExport={() => exportCSV(taxRates, "tributos-juros")}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead><tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-1.5">Data</th><th className="text-right py-1.5">Selic</th><th className="text-right py-1.5">CDI</th><th className="text-right py-1.5">IPCA</th>
                      </tr></thead>
                      <tbody>
                        {taxRates.filter(r => r.country === "BR").map(r => (
                          <tr key={r.id} className="border-b border-border/50">
                            <td className="py-1.5 text-foreground">{r.date}</td>
                            <td className="py-1.5 text-right text-foreground">{r.selic_annual?.toFixed(2) ?? "—"}%</td>
                            <td className="py-1.5 text-right text-foreground">{r.cdi_annual?.toFixed(4) ?? "—"}%</td>
                            <td className="py-1.5 text-right text-foreground">{r.ipca_12m?.toFixed(2) ?? "—"}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </DataSection>
              )}

              {showModule("previdencias") && pension && (
                <DataSection title="Previdência" onExport={() => exportCSV([pension], "previdencia")}>
                  <TableRow label="Regime" value={pension.regime} />
                  <TableRow label="Anos contribuição" value={String(pension.contribution_time_years)} />
                  <TableRow label="Média salarial" value={fmt(Number(pension.average_contrib_brl))} />
                </DataSection>
              )}

              {showModule("aquisicoes") && purchases.length > 0 && (
                <DataSection title={`Aquisições (${purchases.length})`} onExport={() => exportCSV(purchases, "aquisicoes")}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead><tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-1.5">Item</th><th className="text-right py-1.5">Preço</th><th className="text-left py-1.5">Recomendação</th>
                      </tr></thead>
                      <tbody>
                        {purchases.map(d => (
                          <tr key={d.id} className="border-b border-border/50">
                            <td className="py-1.5 text-foreground truncate max-w-[120px]">{d.item_name}</td>
                            <td className="py-1.5 text-right text-foreground">{fmt(Number(d.price_brl))}</td>
                            <td className="py-1.5 text-foreground capitalize">{d.recommendation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </DataSection>
              )}

              {!household && taxRates.length === 0 && !pension && purchases.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-12">Nenhum dado encontrado. Preencha seus perfis nos módulos.</p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      )}
    </ModulePageLayout>
  );
};

const DataSection = ({ title, onExport, children }: { title: string; onExport: () => void; children: React.ReactNode }) => (
  <div className="bg-card border border-border rounded-xl p-4 space-y-3">
    <div className="flex justify-between items-center">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <Button variant="outline" size="sm" onClick={onExport} className="gap-1"><Download className="w-3 h-3" /> CSV</Button>
    </div>
    {children}
  </div>
);

const TableRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-foreground font-medium">{value}</span>
  </div>
);

export default RelatoriosONC;
