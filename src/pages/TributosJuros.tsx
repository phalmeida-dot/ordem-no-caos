import { useState, useEffect, useMemo, useCallback } from "react";
import { Receipt, TrendingUp, Calculator, RefreshCw, DollarSign, Info, Sparkles, Scale, List, ShoppingCart, Landmark } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { InfoTooltip, DigaMais } from "@/components/InfoTooltip";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import {
  type TaxRateDaily,
  calculateNetSalary,
  calculateSalaryRange,
  IRPF_TABLE_2026,
  IRPF_REDUTOR_2026,
  IRPF_REDUTOR_ANUAL_2026,
  IRPF_TABLE_ANUAL_2026,
  IRPF_DEDUCOES_2026,
  INSS_TABLE_2026,
} from "@/lib/taxes";
import { BR_MUNICIPAL_TAXES, BR_STATE_TAXES, BR_FEDERAL_TAXES, US_FEDERAL_TAXES, US_STATE_TAXES } from "@/lib/tax-catalog";
import TaxItemSimulator from "@/components/TaxItemSimulator";
import ReformaTributariaTab from "@/components/ReformaTributariaTab";
import { RytenbandLessons } from "@/components/RytenbandLessons";

import { toast } from "sonner";

const EXAMPLE_SALARIES = [3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000];
const CHART_SALARIES = [2000, 3000, 4000, 5000, 6000, 7500, 10000, 12500, 15000, 20000, 30000, 50000];

const fmt = (val: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
const pct = (val: number) => `${val.toFixed(2)}%`;

const COLORS = ["hsl(var(--module-finance))", "hsl(var(--module-tax))", "hsl(var(--module-liquidity))", "hsl(var(--module-pension))"];

type PensionRegime = 'RGPS' | 'RPPS' | 'RPC';

const PENSION_REGIMES: { value: PensionRegime; label: string; desc: string }[] = [
  { value: 'RGPS', label: 'RGPS (INSS)', desc: 'Regime Geral — CLT, autônomos' },
  { value: 'RPPS', label: 'RPPS', desc: 'Regime Próprio — Servidores públicos' },
  { value: 'RPC', label: 'RPC', desc: 'Regime Complementar — Previdência privada' },
];

// RPPS uses same progressive rates but different ceiling for some UFs
const RPPS_TETO = 44168.34; // teto do funcionalismo 2026 (ministros STF)

function calculateRPPSContribution(salary: number) {
  // RPPS uses progressive rates similar to INSS but with higher ceiling
  // Rates: 7.5% up to SM, 9% up to 2xSM, 12% up to teto RGPS, 14% up to teto RPPS
  // For simplicity, using the federal RPPS rates (EC 103/2019)
  const faixas = [
    { max: 1583.67, rate: 0.075 },
    { max: 2914.92, rate: 0.09 },
    { max: 4372.06, rate: 0.12 },
    { max: 8510.73, rate: 0.14 },
    { max: 13020.00, rate: 0.145 },
    { max: 25000.00, rate: 0.165 },
    { max: RPPS_TETO, rate: 0.19 },
  ];
  let contrib = 0;
  let prev = 0;
  for (const f of faixas) {
    const base = Math.min(salary, f.max) - prev;
    if (base <= 0) break;
    contrib += base * f.rate;
    prev = f.max;
  }
  return contrib;
}

interface IncomeBreakdown {
  remuneratory: number; // verbas remuneratórias (taxable)
  compensatory: number; // verbas indenizatórias (non-taxable)
}

function calculateWithRegime(grossSalary: number, regime: PensionRegime, income: IncomeBreakdown) {
  const taxableBase = income.remuneratory; // Only remuneratory income is taxed
  
  let pensionContrib = 0;
  let pensionLabel = '';
  
  if (regime === 'RGPS') {
    pensionContrib = calculateINSS(taxableBase);
    pensionLabel = 'INSS';
  } else if (regime === 'RPPS') {
    pensionContrib = calculateRPPSContribution(taxableBase);
    pensionLabel = 'RPPS';
  } else {
    // RPC - voluntary, no mandatory contribution
    pensionContrib = 0;
    pensionLabel = 'RPC (voluntário)';
  }
  
  const baseIRPF = taxableBase - pensionContrib;
  const irpf = calculateIRPF(baseIRPF, taxableBase);
  const netSalary = grossSalary - pensionContrib - irpf;
  
  // Calcular IR sem redutor para mostrar economia
  const faixa = IRPF_TABLE_2026.find(f => baseIRPF <= f.faixa_max) || IRPF_TABLE_2026[IRPF_TABLE_2026.length - 1];
  const irpfSemReducao = Math.max(0, baseIRPF * faixa.aliquota - faixa.deducao);
  const economiaReducao = irpfSemReducao - irpf;
  
  return {
    grossSalary,
    taxableBase,
    compensatory: income.compensatory,
    pensionContrib,
    pensionLabel,
    irpf,
    baseIRPF,
    netSalary,
    aliquotaEfetiva: grossSalary > 0 ? ((pensionContrib + irpf) / grossSalary) * 100 : 0,
    aliquotaPension: taxableBase > 0 ? (pensionContrib / taxableBase) * 100 : 0,
    aliquotaIR: baseIRPF > 0 ? (irpf / baseIRPF) * 100 : 0,
    economiaReducao,
  };
}

// Import the raw calculation functions
import { calculateINSS, calculateIRPF } from "@/lib/taxes";

const TributosJuros = () => {
  const [brRates, setBrRates] = useState<TaxRateDaily | null>(null);
  const [usRates, setUsRates] = useState<TaxRateDaily | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [customSalary, setCustomSalary] = useState<number>(10000);
  const [regime, setRegime] = useState<PensionRegime>('RGPS');
  const [remuneratory, setRemuneratory] = useState<number>(10000);
  const [compensatory, setCompensatory] = useState<number>(0);
  const [showIncomeHelp, setShowIncomeHelp] = useState(false);
  const [taxCompare, setTaxCompare] = useState("");
  const [taxCompareLoading, setTaxCompareLoading] = useState(false);

  const generateTaxComparison = useCallback(async () => {
    setTaxCompareLoading(true);
    setTaxCompare("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || "";
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/compare-taxes`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      if (!resp.ok) { toast.error("Erro ao gerar análise"); setTaxCompareLoading(false); return; }
      if (!resp.body) throw new Error("No body");
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const p = JSON.parse(json);
            const c = p.choices?.[0]?.delta?.content;
            if (c) { fullText += c; setTaxCompare(fullText); }
          } catch { buffer = line + "\n" + buffer; break; }
        }
      }
    } catch (err: any) {
      toast.error("Erro: " + err.message);
    } finally { setTaxCompareLoading(false); }
  }, []);

  // Keep salary in sync
  useEffect(() => {
    setCustomSalary(remuneratory + compensatory);
  }, [remuneratory, compensatory]);

  const fetchRates = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("tax_and_rate_daily")
        .select("*")
        .order("date", { ascending: false })
        .limit(2);
      if (error) throw error;
      const rates = data as TaxRateDaily[];
      setBrRates(rates.find((r) => r.country === "BR") || null);
      setUsRates(rates.find((r) => r.country === "US") || null);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const syncRates = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("sync-tax-rates");
      if (error) throw error;
      toast.success("Taxas atualizadas!");
      await fetchRates();
    } catch (err: any) {
      toast.error("Erro ao sincronizar: " + err.message);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => { fetchRates(); }, []);

  const customCalc = useMemo(() =>
    calculateWithRegime(customSalary, regime, { remuneratory, compensatory }),
    [customSalary, regime, remuneratory, compensatory]
  );

  const chartData = useMemo(() => calculateSalaryRange(CHART_SALARIES), []);

  const pieData = useMemo(() => {
    if (customCalc.grossSalary <= 0) return [];
    const data = [
      { name: "Líquido", value: customCalc.netSalary },
      { name: customCalc.pensionLabel, value: customCalc.pensionContrib },
      { name: "IRPF", value: customCalc.irpf },
    ];
    if (customCalc.compensatory > 0) {
      data.push({ name: "Indenizatório", value: customCalc.compensatory });
    }
    return data.filter(d => d.value > 0);
  }, [customCalc]);

  return (
    <ModulePageLayout title="Tributos & Juros" subtitle="BR + EUA · 2026" icon={Receipt} colorClass="module-tax">
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Sync button */}
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Taxas do dia</h2>
              {brRates && <p className="text-xs text-muted-foreground">Última atualização: {brRates.date}</p>}
            </div>
            <Button variant="outline" size="sm" onClick={syncRates} disabled={syncing} className="gap-2">
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Sincronizando..." : "Atualizar"}
            </Button>
          </div>

          <Tabs defaultValue="rates" className="w-full">
            <div className="overflow-x-auto">
              <TabsList className="w-full grid grid-cols-6 min-w-[500px]">
                <TabsTrigger value="rates" className="text-[10px] sm:text-xs"><TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Taxas</TabsTrigger>
                <TabsTrigger value="calculator" className="text-[10px] sm:text-xs"><Calculator className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Calc</TabsTrigger>
                <TabsTrigger value="catalog" className="text-[10px] sm:text-xs"><List className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Todos</TabsTrigger>
                <TabsTrigger value="simulator" className="text-[10px] sm:text-xs"><ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Simular</TabsTrigger>
                <TabsTrigger value="reforma" className="text-[10px] sm:text-xs"><Landmark className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Reforma</TabsTrigger>
                <TabsTrigger value="tables" className="text-[10px] sm:text-xs"><DollarSign className="w-3 h-3 sm:w-4 sm:h-4 mr-0.5 sm:mr-1" /> Tab</TabsTrigger>
              </TabsList>
            </div>

            {/* Rates Tab */}
            <TabsContent value="rates" className="space-y-4 mt-4">
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">🇧🇷 Taxas de Referência</h3>
                  <InfoTooltip tooltip="Taxas básicas do mercado brasileiro" details={"• Selic: Taxa básica de juros (COPOM/BCB)\n• CDI: Taxa interbancária, referência para CDBs e fundos DI"} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <RateCard label="Selic" value={brRates?.selic_annual} suffix="% a.a." />
                  <RateCard label="CDI" value={brRates?.cdi_annual} suffix="% a.a." />
                </div>
              </div>

              {/* Índices de Preços */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">📊 Índices de Preços</h3>
                
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Ao Consumidor</p>
                  <div className="grid grid-cols-1 gap-2">
                    <IndexCard 
                      code="IPCA" name="Índice Nacional de Preços ao Consumidor Amplo" 
                      source="IBGE" value={brRates?.ipca_12m ?? 5.48} suffix="% 12m"
                      desc="Oficial do governo. Famílias de 1 a 40 SM em 13 regiões metropolitanas."
                      refDate="mar/2025" link="https://www.ibge.gov.br/explica/inflacao.php"
                    />
                    <IndexCard 
                      code="INPC" name="Índice Nacional de Preços ao Consumidor" 
                      source="IBGE" value={brRates?.inpc_12m ?? 4.87} suffix="% 12m"
                      desc="Famílias até 5 SM. Maior peso em alimentos. Base para reajuste do salário mínimo."
                      refDate="mar/2025" link="https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9258-indice-nacional-de-precos-ao-consumidor.html"
                    />
                    <IndexCard 
                      code="IPC-Fipe" name="Índice de Preços ao Consumidor (FIPE)" 
                      source="FIPE/USP" value={4.72} suffix="% 12m"
                      desc="Inflação na cidade de São Paulo."
                      refDate="nov/2024" link="https://www.fipe.org.br/pt-br/indices/ipc/"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Ao Produtor / Atacado</p>
                  <div className="grid grid-cols-1 gap-2">
                    <IndexCard 
                      code="IPA" name="Índice de Preços ao Produtor Amplo" 
                      source="FGV" value={-1.48} suffix="% 12m"
                      desc="Componente principal do IGP (60%). Mede preços no atacado."
                      refDate="jan/2026" link="https://portal.fgv.br/noticias/igp-m-2026"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Compostos / Mercado</p>
                  <div className="grid grid-cols-1 gap-2">
                    <IndexCard 
                      code="IGP-M" name="Índice Geral de Preços - Mercado" 
                      source="FGV" value={-0.91} suffix="% 12m"
                      desc="60% IPA + 30% IPC + 10% INCC. Usado em aluguéis e contratos."
                      refDate="jan/2026" link="https://portal.fgv.br/noticias/igp-m-2026"
                    />
                    <IndexCard 
                      code="IGP-10" name="Índice Geral de Preços - 10" 
                      source="FGV" value={-0.42} suffix="% mês"
                      desc="Antecipa o IGP-M, calculado na primeira quinzena."
                      refDate="fev/2026" link="https://portal.fgv.br/noticias/igp-10-fevereiro-2026"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Setoriais / Outros</p>
                  <div className="grid grid-cols-1 gap-2">
                    <IndexCard 
                      code="INCC" name="Índice Nacional de Custo da Construção" 
                      source="FGV" value={0.67} suffix="% mês"
                      desc="Custos de materiais e mão de obra na construção civil. Integra o IGP-M."
                      refDate="jan/2026" link="https://portal.fgv.br/noticias/igp-m-2026"
                    />
                    <IndexCard 
                      code="IPCA-15" name="Prévia do IPCA" 
                      source="IBGE" value={1.23} suffix="% mês"
                      desc="Prévia mensal do IPCA, divulgada na metade do mês."
                      refDate="fev/2025" link="https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9262-indice-nacional-de-precos-ao-consumidor-amplo-especial.html"
                    />
                  </div>
                </div>

                <p className="text-[9px] text-muted-foreground/50 italic pt-1 border-t border-border">
                  Valores de referência. IPCA/INPC são atualizados automaticamente via banco de dados quando disponível.
                </p>
              </div>

              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">🇺🇸 Estados Unidos</h3>
                <div className="grid grid-cols-2 gap-3">
                  <RateCard label="Fed Funds" value={usRates?.us_fed_funds} suffix="%" />
                  <RateCard label="CPI 12m" value={usRates?.us_cpi_12m} suffix="%" />
                  <RateCard label="Treasury 10Y" value={usRates?.us_treasury_10y} suffix="%" />
                </div>
              </div>
            </TabsContent>

            {/* Calculator Tab */}
            <TabsContent value="calculator" className="space-y-4 mt-4">
              <ReformaBanner text="INSS e IRPF sobre renda NÃO são alterados pela reforma do consumo (EC 132/2023). As tabelas progressivas de 2026 continuam vigentes. A reforma atinge tributos sobre bens e serviços (PIS, Cofins, ICMS, ISS, IPI → CBS + IBS + Seletivo)." />
              <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">Simulação Tributária — 2026</h3>
                  <InfoTooltip tooltip="Simulador de imposto de renda e previdência" details={"Calcula INSS/RPPS + IRPF sobre seu salário bruto, considerando:\n\n• Alíquotas progressivas 2026 (cada faixa paga sua própria alíquota)\n• Separação de verbas remuneratórias (tributáveis) vs indenizatórias (isentas)\n• Três regimes: RGPS (CLT), RPPS (servidores) e RPC (voluntário)\n• Alíquota efetiva = total descontado ÷ bruto total\n\nO IRPF incide sobre a base tributável APÓS a dedução do INSS/RPPS."} />
                </div>

                {/* Pension Regime Selection */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs">Regime previdenciário</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {PENSION_REGIMES.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => setRegime(r.value)}
                        className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${
                          regime === r.value
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-foreground hover:border-muted-foreground"
                        }`}
                      >
                        <p className="font-semibold">{r.label}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{r.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Income Composition */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-muted-foreground text-xs">Composição da remuneração</Label>
                    <button onClick={() => setShowIncomeHelp(!showIncomeHelp)} className="text-muted-foreground hover:text-primary">
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  
                  {showIncomeHelp && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-secondary/50 border border-border rounded-lg p-3 text-xs text-muted-foreground space-y-1">
                      <p><strong className="text-foreground">Verbas remuneratórias</strong> (tributáveis): salário base, gratificações, comissões, horas extras, adicional noturno, 13º.</p>
                      <p><strong className="text-foreground">Verbas indenizatórias</strong> (isentas): vale-transporte, vale-refeição, diárias de viagem, ajuda de custo de mudança, FGTS, férias indenizadas.</p>
                      <p className="text-[10px] italic">Na dúvida, consulte seu holerite: verbas tributáveis têm incidência de IR/INSS marcada.</p>
                    </motion.div>
                  )}
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-muted-foreground text-[10px]">Remuneratória (tributável)</Label>
                      <Input
                        type="number"
                        value={remuneratory || ""}
                        onChange={(e) => setRemuneratory(Number(e.target.value))}
                        className="bg-secondary border-border"
                        placeholder="R$ 0"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-muted-foreground text-[10px]">Indenizatória (isenta)</Label>
                      <Input
                        type="number"
                        value={compensatory || ""}
                        onChange={(e) => setCompensatory(Number(e.target.value))}
                        className="bg-secondary border-border"
                        placeholder="R$ 0"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Bruto total: {fmt(customSalary)} (tributável: {fmt(remuneratory)} + isento: {fmt(compensatory)})
                  </p>
                </div>

                {/* Breakdown */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Bruto total</span>
                    <span className="text-foreground font-medium">{fmt(customCalc.grossSalary)}</span>
                  </div>
                  {customCalc.compensatory > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Indenizatório (isento)</span>
                      <span className="text-emerald-500 font-medium">{fmt(customCalc.compensatory)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Base tributável</span>
                    <span className="text-foreground">{fmt(customCalc.taxableBase)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{customCalc.pensionLabel} ({pct(customCalc.aliquotaPension)} efetiva)</span>
                    <span className="text-destructive font-medium">- {fmt(customCalc.pensionContrib)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Base IRPF</span>
                    <span className="text-foreground">{fmt(customCalc.baseIRPF)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">IRPF ({pct(customCalc.aliquotaIR)} efetiva)</span>
                    <span className="text-destructive font-medium">- {fmt(customCalc.irpf)}</span>
                  </div>
                  {customCalc.economiaReducao > 0 && (
                    <div className="flex justify-between text-sm bg-emerald-500/10 rounded-lg px-2 py-1">
                      <span className="text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1">
                        ✅ Economia c/ redutor 2026
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs">+ {fmt(customCalc.economiaReducao)}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-2 flex justify-between text-sm">
                    <span className="text-foreground font-semibold">Líquido</span>
                    <span className="text-primary font-bold">{fmt(customCalc.netSalary)}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground text-right">
                    Alíquota efetiva total: {pct(customCalc.aliquotaEfetiva)}
                  </p>
                </div>
              </div>

              {/* Pie chart */}
              {pieData.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Composição do Salário</h3>
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Charts */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">Líquido vs Bruto — Faixa Salarial (RGPS)</h3>
                  <InfoTooltip tooltip="Mostra como INSS e IRPF crescem por faixa salarial" details={"O gráfico mostra a decomposição do salário bruto em líquido, INSS e IRPF para faixas de R$ 2k a R$ 50k.\n\nObserve como a alíquota efetiva cresce progressivamente — quem ganha R$ 50k paga proporcionalmente mais que quem ganha R$ 5k, graças ao sistema de alíquotas progressivas."} />
                </div>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="salario" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Legend />
                      <Area type="monotone" dataKey="liquido" stroke="hsl(var(--module-finance))" fill="hsl(var(--module-finance))" fillOpacity={0.2} name="Líquido" />
                      <Area type="monotone" dataKey="inss" stroke="hsl(var(--module-tax))" fill="hsl(var(--module-tax))" fillOpacity={0.2} name="INSS" />
                      <Area type="monotone" dataKey="irpf" stroke="hsl(var(--module-pension))" fill="hsl(var(--module-pension))" fillOpacity={0.2} name="IRPF" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Alíquota efetiva */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Alíquota Efetiva Total (%)</h3>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="salario" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} unit="%" />
                      <Tooltip formatter={(v: number) => `${v.toFixed(2)}%`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Area type="monotone" dataKey="aliquota" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive))" fillOpacity={0.15} name="Alíquota efetiva" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Example salaries */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Exemplos rápidos (2026 — RGPS)</h3>
                <div className="space-y-3">
                  {EXAMPLE_SALARIES.map((salary) => {
                    const calc = calculateNetSalary(salary);
                    return (
                      <motion.div
                        key={salary}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center justify-between py-2 border-b border-border last:border-0"
                      >
                        <span className="text-sm font-medium text-foreground">{fmt(salary)}</span>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-primary">{fmt(calc.netSalary)}</span>
                          <span className="text-xs text-muted-foreground ml-2">({pct(calc.aliquotaEfetiva)} efetiva)</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            {/* Catalog - All Taxes */}
            <TabsContent value="catalog" className="space-y-4 mt-4">
              <ReformaBanner text="Os tributos marcados abaixo serão substituídos pela reforma: PIS + Cofins → CBS (federal) · ICMS + ISS → IBS (estados/municípios) · IPI parcialmente → Imposto Seletivo. A transição ocorre de 2026 a 2033." />
              <TaxCatalogSection title="🇧🇷 Municipais" taxes={BR_MUNICIPAL_TAXES} replacedCodes={["ISS"]} />
              <TaxCatalogSection title="🇧🇷 Estaduais" taxes={BR_STATE_TAXES} replacedCodes={["ICMS"]} />
              <TaxCatalogSection title="🇧🇷 Federais" taxes={BR_FEDERAL_TAXES} replacedCodes={["PIS", "COFINS", "IPI"]} />
              <TaxCatalogSection title="🇺🇸 Federais (EUA)" taxes={US_FEDERAL_TAXES} />
              <TaxCatalogSection title="🇺🇸 Estaduais (EUA)" taxes={US_STATE_TAXES} />
            </TabsContent>

            {/* Simulator */}
            <TabsContent value="simulator" className="space-y-4 mt-4">
              <ReformaBanner text="A simulação usa alíquotas do sistema vigente. Com a reforma, tributos sobre consumo (ICMS, ISS, PIS, Cofins, IPI) serão unificados em CBS + IBS, podendo alterar a carga por categoria. Nos EUA, não há mudança equivalente prevista." />
              <TaxItemSimulator />
            </TabsContent>

            {/* Reforma Tributária */}
            <TabsContent value="reforma" className="space-y-4 mt-4">
              <ReformaTributariaTab />
            </TabsContent>



);

            {/* Tables Tab */}
            <TabsContent value="tables" className="space-y-4 mt-4">
              <ReformaBanner text="A tabela progressiva do IRPF foi MANTIDA em 2026 (Lei nº 15.191/2025), mas um REDUTOR mensal foi criado (Lei nº 15.270/2025): renda até R$ 5.000 = IR zerado; entre R$ 5.000 e R$ 7.350 = redução gradual. Beneficia ~16 milhões de contribuintes." />

              {/* Redutor Mensal 2026 */}
              <div className="bg-emerald-500/5 border border-emerald-500/30 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">🆕 Redutor Mensal IRPF 2026 — Isenção até R$ 5.000</h3>
                  <InfoTooltip tooltip="Mecanismo que zera ou reduz o IR para rendas menores" details={"O redutor é aplicado APÓS o cálculo pela tabela progressiva:\n\n1. Calcula IR pela tabela normalmente\n2. Aplica o redutor conforme a faixa de renda\n3. Se o redutor zerar o IR, nada é retido\n\n⚠️ Quem tem DUAS fontes de renda pode ter retenção zero em cada uma, mas precisar acertar na declaração anual se a soma ultrapassar R$ 5.000.\n\nBase legal: Lei nº 15.270/2025 · Vigência: jan/2026"} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Renda mensal</th>
                        <th className="text-left py-2">Redutor aplicado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border/50 bg-emerald-500/5">
                        <td className="py-2 pr-2 text-foreground font-semibold">Até R$ {IRPF_REDUTOR_2026.faixaIsencaoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-emerald-600 dark:text-emerald-400 font-semibold">Até R$ {IRPF_REDUTOR_2026.redutorMaximo.toLocaleString('pt-BR', {minimumFractionDigits: 2})} → IR zerado</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="py-2 pr-2 text-foreground font-semibold">R$ {IRPF_REDUTOR_2026.faixaIsencaoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})} a R$ {IRPF_REDUTOR_2026.faixaReducaoMax.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-foreground">R$ {IRPF_REDUTOR_2026.coeficienteA.toLocaleString('pt-BR', {minimumFractionDigits: 2})} − ({IRPF_REDUTOR_2026.coeficienteB} × renda)</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-foreground font-semibold">Acima de R$ {IRPF_REDUTOR_2026.faixaReducaoMax.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-muted-foreground">Sem redutor</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Redutor Anual 2026 */}
              <div className="bg-blue-500/5 border border-blue-500/30 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">📅 Redutor Anual IRPF 2026 (Declaração 2027)</h3>
                  <InfoTooltip tooltip="Redutor para a declaração anual" details={"Na declaração anual (2027, ano-calendário 2026), aplica-se um redutor equivalente:\n\n• Renda anual até R$ 60.000: IR zerado\n• R$ 60.000 a R$ 88.200: redução gradual\n• Acima de R$ 88.200: sem redutor\n\nO redutor anual é limitado ao imposto apurado (não gera restituição extra)."} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Renda anual</th>
                        <th className="text-left py-2">Redutor aplicado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border/50 bg-blue-500/5">
                        <td className="py-2 pr-2 text-foreground font-semibold">Até R$ {IRPF_REDUTOR_ANUAL_2026.faixaIsencaoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-blue-600 dark:text-blue-400 font-semibold">Até R$ {IRPF_REDUTOR_ANUAL_2026.redutorMaximo.toLocaleString('pt-BR', {minimumFractionDigits: 2})} → IR zerado</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="py-2 pr-2 text-foreground font-semibold">R$ {IRPF_REDUTOR_ANUAL_2026.faixaIsencaoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})} a R$ {IRPF_REDUTOR_ANUAL_2026.faixaReducaoMax.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-foreground">R$ {IRPF_REDUTOR_ANUAL_2026.coeficienteA.toLocaleString('pt-BR', {minimumFractionDigits: 2})} − ({IRPF_REDUTOR_ANUAL_2026.coeficienteB} × renda anual)</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-foreground font-semibold">Acima de R$ {IRPF_REDUTOR_ANUAL_2026.faixaReducaoMax.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2 text-muted-foreground">Sem redutor</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabela Progressiva Anual */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Tabela Progressiva Anual IRPF 2026</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Base de cálculo anual</th>
                        <th className="text-right py-2 pr-2">Alíquota</th>
                        <th className="text-right py-2">Dedução</th>
                      </tr>
                    </thead>
                    <tbody>
                      {IRPF_TABLE_ANUAL_2026.map((f, i) => (
                        <tr key={i} className="border-b border-border/50 last:border-0">
                          <td className="py-2 pr-2 text-foreground">{f.faixa_max === Infinity ? "Acima" : fmt(f.faixa_max)}</td>
                          <td className="py-2 pr-2 text-right text-foreground">{f.label}</td>
                          <td className="py-2 text-right text-foreground">{fmt(f.deducao)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Efeitos da norma + deduções */}
              <div className="bg-secondary/50 border border-border rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-foreground">📋 Efeitos da norma regulamentadora e deduções</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-card rounded-lg p-2.5 border border-border">
                    <p className="text-muted-foreground">Dedução por dependente</p>
                    <p className="font-semibold text-foreground">{fmt(IRPF_DEDUCOES_2026.deducaoDependente)}/mês</p>
                  </div>
                  <div className="bg-card rounded-lg p-2.5 border border-border">
                    <p className="text-muted-foreground">Desconto simplificado</p>
                    <p className="font-semibold text-foreground">{fmt(IRPF_DEDUCOES_2026.descontoSimplificadoMensal)}/mês</p>
                  </div>
                  <div className="bg-card rounded-lg p-2.5 border border-border">
                    <p className="text-muted-foreground">Isento previd. 65+</p>
                    <p className="font-semibold text-foreground">{fmt(IRPF_DEDUCOES_2026.isentoPrevidenciario65)}/mês</p>
                  </div>
                </div>
                <ul className="text-[10px] text-muted-foreground space-y-1 list-none pt-1">
                  <li>• <strong>Isenção efetiva</strong> para ~16 milhões de contribuintes (CLT, servidores, aposentados, pensionistas)</li>
                  <li>• <strong>Tabela progressiva mantida</strong> — alíquotas de 7,5% a 27,5% sem alteração</li>
                  <li>• <strong>Redutor não gera IR negativo</strong> — limitado ao imposto apurado</li>
                  <li>• <strong>13º salário</strong> — tributado exclusivamente na fonte, redutor também se aplica</li>
                  <li>• <strong>Múltiplas fontes</strong> — isenção é por pessoa; acerto pode ocorrer na declaração anual</li>
                  <li>• <strong>Impacto fiscal estimado</strong> — ~R$ 31,2 bilhões/ano de renúncia</li>
                </ul>
                <p className="text-[10px] text-muted-foreground pt-1 border-t border-border">
                  📜 Base legal: {IRPF_DEDUCOES_2026.leiProgressiva} (tabela progressiva) · {IRPF_DEDUCOES_2026.leiRedutor} (redutor/isenção)
                </p>
              </div>

              {/* Tabela Progressiva Mensal */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">Tabela Progressiva Mensal IRPF 2026</h3>
                  <InfoTooltip tooltip="Alíquotas progressivas do IRPF" details={"Base de cálculo = salário bruto – INSS/RPPS.\nAlíquota efetiva é sempre menor que a marginal.\nCom o redutor 2026, renda até R$ 5.000 tem IR zerado."} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Base de cálculo mensal</th>
                        <th className="text-right py-2 pr-2">Alíquota</th>
                        <th className="text-right py-2">Dedução</th>
                      </tr>
                    </thead>
                    <tbody>
                      {IRPF_TABLE_2026.map((f, i) => (
                        <tr key={i} className="border-b border-border/50 last:border-0">
                          <td className="py-2 pr-2 text-foreground">{f.faixa_max === Infinity ? "Acima" : fmt(f.faixa_max)}</td>
                          <td className="py-2 pr-2 text-right text-foreground">{f.label}</td>
                          <td className="py-2 text-right text-foreground">{fmt(f.deducao)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* INSS */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Tabela INSS 2026 (progressiva — RGPS)</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Faixa até</th>
                        <th className="text-right py-2">Alíquota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INSS_TABLE_2026.map((f, i) => (
                        <tr key={i} className="border-b border-border/50 last:border-0">
                          <td className="py-2 pr-2 text-foreground">{fmt(f.faixa_max)}</td>
                          <td className="py-2 text-right text-foreground">{(f.aliquota * 100).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground">Teto INSS 2026: {fmt(INSS_TABLE_2026[INSS_TABLE_2026.length - 1].faixa_max)}</p>
              </div>

              {/* RPPS Table */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Tabela RPPS Federal 2026 (EC 103/2019)</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border">
                        <th className="text-left py-2 pr-2">Faixa até</th>
                        <th className="text-right py-2">Alíquota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { max: 1583.67, rate: 7.5 },
                        { max: 2914.92, rate: 9.0 },
                        { max: 4372.06, rate: 12.0 },
                        { max: 8510.73, rate: 14.0 },
                        { max: 13020.00, rate: 14.5 },
                        { max: 25000.00, rate: 16.5 },
                        { max: RPPS_TETO, rate: 19.0 },
                      ].map((f, i) => (
                        <tr key={i} className="border-b border-border/50 last:border-0">
                          <td className="py-2 pr-2 text-foreground">{fmt(f.max)}</td>
                          <td className="py-2 text-right text-foreground">{f.rate.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground">Teto RPPS 2026: {fmt(RPPS_TETO)} (subsídio ministros STF)</p>
              </div>

              {/* Income types reference */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Verbas Remuneratórias vs Indenizatórias</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-destructive">Tributáveis (remuneratórias)</p>
                    <ul className="text-muted-foreground space-y-0.5">
                      <li>• Salário base</li>
                      <li>• Gratificações</li>
                      <li>• Comissões</li>
                      <li>• Horas extras</li>
                      <li>• Adicional noturno</li>
                      <li>• 13º salário</li>
                      <li>• Adicional de insalubridade</li>
                    </ul>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-emerald-500">Isentas (indenizatórias)</p>
                    <ul className="text-muted-foreground space-y-0.5">
                      <li>• Vale-transporte</li>
                      <li>• Vale-refeição/alimentação</li>
                      <li>• Diárias de viagem</li>
                      <li>• Ajuda de custo mudança</li>
                      <li>• FGTS</li>
                      <li>• Férias indenizadas</li>
                      <li>• PDV/PLR (até limite)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}

      <RytenbandLessons
        collapsedByDefault
        defaultCategories={["economia", "brasil"]}
        title="Princípios de Rytenband para o Brasil tributário"
        subtitle="Lições sobre inflação, dívida pública, jurisdição e moeda fiat aplicadas ao seu bolso."
        highlight={[
          { id: 25, reason: "Inflação é imposto: ela transfere riqueza dos poupadores para o Estado endividado." },
          { id: 26, reason: "O Estado cria distorções monetárias — entender isso é parte do planejamento tributário." },
          { id: 21, reason: "Risco jurisdicional: 'uma hora o Brasil te pega' — diversifique exposição e jurisdições." },
          { id: 19, reason: "A natureza do Real é se desvalorizar — proteja patrimônio em ativos com escassez real." },
        ]}
      />
    </ModulePageLayout>
  );
};

const RateCard = ({ label, value, suffix }: { label: string; value: number | null | undefined; suffix: string }) => (
  <div className="bg-secondary/50 rounded-lg p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-base font-semibold text-foreground">
      {value != null ? `${value.toFixed(2)}${suffix}` : "—"}
    </p>
  </div>
);

const IndexCard = ({ code, name, source, value, suffix, desc, link, refDate }: { code: string; name: string; source: string; value: number | null | undefined; suffix: string; desc: string; link?: string; refDate?: string }) => (
  <div className="bg-secondary/30 rounded-lg p-3 flex items-start gap-3">
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold text-foreground">{code}</span>
        <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{source}</span>
        {value != null && (
          <span className={`text-xs font-semibold ml-auto ${value >= 0 ? "text-primary" : "text-destructive"}`}>{value >= 0 ? "+" : ""}{value.toFixed(2)}{suffix}</span>
        )}
        {value == null && <span className="text-[10px] text-muted-foreground/50 ml-auto italic">—</span>}
      </div>
      <p className="text-[10px] text-muted-foreground mt-0.5">{name}</p>
      <p className="text-[10px] text-muted-foreground/70 mt-0.5 leading-relaxed">{desc}</p>
      <div className="flex items-center gap-2 mt-1">
        {refDate && <span className="text-[9px] text-muted-foreground/50">Ref: {refDate}</span>}
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="text-[9px] text-primary/70 hover:text-primary underline">
            Fonte oficial ↗
          </a>
        )}
      </div>
    </div>
  </div>
);

const ReformaBanner = ({ text }: { text: string }) => (
  <div className="bg-amber-500/5 border border-amber-500/30 rounded-xl p-3 flex gap-2 items-start">
    <span className="text-sm mt-0.5">⚖️</span>
    <div>
      <p className="text-[10px] font-semibold text-foreground">Reforma Tributária (EC 132/2023)</p>
      <p className="text-[10px] text-muted-foreground leading-relaxed">{text}</p>
    </div>
  </div>
);

const TaxCatalogSection = ({ title, taxes, replacedCodes }: { title: string; taxes: { code: string; name: string; rate: string; base: string; notes: string }[]; replacedCodes?: string[] }) => (
  <div className="bg-card border border-border rounded-xl p-4 space-y-3">
    <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-muted-foreground border-b border-border">
            <th className="text-left py-2 pr-2">Sigla</th>
            <th className="text-left py-2 pr-2">Nome</th>
            <th className="text-right py-2 pr-2">Alíquota</th>
            <th className="text-left py-2 hidden sm:table-cell">Base</th>
            {replacedCodes && <th className="text-center py-2 hidden sm:table-cell">Reforma</th>}
          </tr>
        </thead>
        <tbody>
          {taxes.map((t, i) => {
            const isReplaced = replacedCodes?.includes(t.code);
            return (
              <tr key={i} className={`border-b border-border/50 last:border-0 ${isReplaced ? "bg-amber-500/5" : ""}`}>
                <td className="py-2 pr-2 text-foreground font-semibold">{t.code}</td>
                <td className="py-2 pr-2 text-foreground">{t.name}</td>
                <td className="py-2 pr-2 text-right text-foreground">{t.rate}</td>
                <td className="py-2 text-muted-foreground hidden sm:table-cell">{t.notes}</td>
                {replacedCodes && (
                  <td className="py-2 text-center hidden sm:table-cell">
                    {isReplaced ? <span className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-full">→ CBS/IBS</span> : "—"}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

export default TributosJuros;
