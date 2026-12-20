import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { RefreshCw, Loader2, TrendingUp, AlertTriangle, Fuel, Zap } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line, PieChart, Pie, Cell,
} from "recharts";
import { getFuelPrices, BRENT_USD, FUEL_PRICES_REFERENCE_DATE, ANP_SURVEY_PERIOD, type FuelPrices } from "@/lib/fuel-prices";

const ESTADOS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA",
  "PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"
];

const IPCA_GROUPS_WEIGHTS: Record<string, { field: string; label: string }> = {
  "Transportes": { field: "gasto_combustivel", label: "Combustível/Transporte" },
  "Habitação": { field: "gasto_habitacao", label: "Habitação" },
  "Alimentação e bebidas": { field: "gasto_alimentacao", label: "Alimentação" },
  "Vestuário": { field: "gasto_vestuario", label: "Vestuário" },
  "Saúde e cuidados pessoais": { field: "gasto_saude", label: "Saúde" },
  "Educação": { field: "gasto_educacao", label: "Educação" },
  "Comunicação": { field: "gasto_comunicacao", label: "Comunicação" },
};

const COLORS = [
  "hsl(var(--primary))", "hsl(var(--module-finance))", "hsl(var(--module-tax))",
  "hsl(var(--module-liquidity))", "hsl(var(--module-pension))", "hsl(142 76% 36%)",
  "hsl(280 65% 60%)", "hsl(30 80% 55%)",
];

interface IpcaData {
  competencia: string;
  grupo: string;
  variacao_pct: number;
  acumulado_12m_pct: number | null;
}

interface UserProfile {
  estado: string;
  km_mes: number;
  consumo_kml: number;
  gasto_combustivel: number;
  gasto_energia: number;
  gasto_habitacao: number;
  gasto_alimentacao: number;
  gasto_vestuario: number;
  gasto_saude: number;
  gasto_educacao: number;
  gasto_comunicacao: number;
  gasto_outros: number;
}

const defaultProfile: UserProfile = {
  estado: "SP", km_mes: 1000, consumo_kml: 10,
  gasto_combustivel: 500, gasto_energia: 300, gasto_habitacao: 800, gasto_alimentacao: 1500,
  gasto_vestuario: 200, gasto_saude: 400, gasto_educacao: 0, gasto_comunicacao: 150, gasto_outros: 500,
};

export default function InflacaoSentidaTab() {
  const { user } = useAuth();
  const [ipcaData, setIpcaData] = useState<IpcaData[]>([]);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load IPCA data and user profile
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: ipca }, { data: prof }] = await Promise.all([
          supabase.from("ipca_mensal").select("*").order("competencia", { ascending: true }),
          supabase.from("usuario_perfil_inflacao").select("*").maybeSingle(),
        ]);
        if (ipca) setIpcaData(ipca as IpcaData[]);
        if (prof) {
          setProfile({
            estado: prof.estado || "SP",
            km_mes: Number(prof.km_mes) || 0,
            consumo_kml: Number(prof.consumo_kml) || 10,
            gasto_combustivel: Number(prof.gasto_combustivel) || 0,
            gasto_energia: Number(prof.gasto_energia) || 0,
            gasto_habitacao: Number((prof as any).gasto_habitacao) || 0,
            gasto_alimentacao: Number(prof.gasto_alimentacao) || 0,
            gasto_vestuario: Number(prof.gasto_vestuario) || 0,
            gasto_saude: Number(prof.gasto_saude) || 0,
            gasto_educacao: Number(prof.gasto_educacao) || 0,
            gasto_comunicacao: Number((prof as any).gasto_comunicacao) || 0,
            gasto_outros: Number(prof.gasto_outros) || 0,
          });
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, []);

  const syncIpca = async () => {
    setSyncing(true);
    try {
      const { error } = await supabase.functions.invoke("sync-ipca");
      if (error) throw error;
      toast.success("Dados IPCA atualizados!");
      const { data } = await supabase.from("ipca_mensal").select("*").order("competencia", { ascending: true });
      if (data) setIpcaData(data as IpcaData[]);
    } catch (e: any) { toast.error("Erro: " + e.message); }
    setSyncing(false);
  };

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("usuario_perfil_inflacao").upsert({
        user_id: user.id, ...profile,
      }, { onConflict: "user_id" });
      if (error) throw error;
      toast.success("Perfil salvo!");
    } catch (e: any) { toast.error("Erro: " + e.message); }
    setSaving(false);
  };

  // Calculate personal inflation
  const totalGastos = useMemo(() => {
    return profile.gasto_combustivel + profile.gasto_energia + profile.gasto_habitacao +
      profile.gasto_alimentacao + profile.gasto_vestuario + profile.gasto_saude +
      profile.gasto_educacao + profile.gasto_comunicacao + profile.gasto_outros;
  }, [profile]);

  const weights = useMemo(() => {
    if (totalGastos === 0) return {};
    return {
      "Transportes": profile.gasto_combustivel / totalGastos,
      "Habitação": profile.gasto_habitacao / totalGastos,
      "Alimentação e bebidas": profile.gasto_alimentacao / totalGastos,
      "Vestuário": profile.gasto_vestuario / totalGastos,
      "Saúde e cuidados pessoais": profile.gasto_saude / totalGastos,
      "Educação": profile.gasto_educacao / totalGastos,
      "Comunicação": profile.gasto_comunicacao / totalGastos,
    };
  }, [profile, totalGastos]);

  // Get latest month data
  const latestMonth = useMemo(() => {
    if (ipcaData.length === 0) return null;
    const months = [...new Set(ipcaData.map(d => d.competencia))].sort();
    return months[months.length - 1];
  }, [ipcaData]);

  const latestData = useMemo(() => {
    if (!latestMonth) return {};
    const result: Record<string, number> = {};
    ipcaData.filter(d => d.competencia === latestMonth).forEach(d => { result[d.grupo] = d.variacao_pct; });
    return result;
  }, [ipcaData, latestMonth]);

  const ipcaOficial = latestData["Geral"] || 0;
  const acumulado12m = useMemo(() => {
    if (!latestMonth) return null;
    const row = ipcaData.find(d => d.competencia === latestMonth && d.grupo === "Geral");
    return row?.acumulado_12m_pct ?? null;
  }, [ipcaData, latestMonth]);

  const ipcaPessoal = useMemo(() => {
    if (totalGastos === 0) return 0;
    let pessoal = 0;
    for (const [grupo, peso] of Object.entries(weights)) {
      const variacao = latestData[grupo] || 0;
      pessoal += variacao * (peso as number);
    }
    // "energia" and "outros" use Geral rate as proxy
    const pesoEnergia = profile.gasto_energia / totalGastos;
    const pesoOutros = profile.gasto_outros / totalGastos;
    pessoal += ipcaOficial * (pesoEnergia + pesoOutros);
    return pessoal;
  }, [weights, latestData, ipcaOficial, totalGastos, profile.gasto_energia, profile.gasto_outros]);

  const diferenca = ipcaPessoal - ipcaOficial;

  // Chart data: IPCA oficial vs pessoal over time
  const timeSeriesData = useMemo(() => {
    const months = [...new Set(ipcaData.map(d => d.competencia))].sort().slice(-12);
    return months.map(comp => {
      const monthData: Record<string, number> = {};
      ipcaData.filter(d => d.competencia === comp).forEach(d => { monthData[d.grupo] = d.variacao_pct; });
      
      const oficial = monthData["Geral"] || 0;
      let pessoal = 0;
      if (totalGastos > 0) {
        for (const [grupo, peso] of Object.entries(weights)) {
          pessoal += (monthData[grupo] || 0) * (peso as number);
        }
        const pesoEnergia = profile.gasto_energia / totalGastos;
        const pesoOutros = profile.gasto_outros / totalGastos;
        pessoal += oficial * (pesoEnergia + pesoOutros);
      }

      return {
        mes: comp.slice(5) + "/" + comp.slice(2, 4),
        "IPCA Oficial": parseFloat(oficial.toFixed(2)),
        "Inflação Pessoal": parseFloat(pessoal.toFixed(2)),
      };
    });
  }, [ipcaData, weights, totalGastos, profile.gasto_energia, profile.gasto_outros]);

  // Pie chart data
  const pieData = useMemo(() => {
    if (totalGastos === 0) return [];
    return [
      { name: "Combustível", value: profile.gasto_combustivel },
      { name: "Energia", value: profile.gasto_energia },
      { name: "Habitação", value: profile.gasto_habitacao },
      { name: "Alimentação", value: profile.gasto_alimentacao },
      { name: "Vestuário", value: profile.gasto_vestuario },
      { name: "Saúde", value: profile.gasto_saude },
      { name: "Educação", value: profile.gasto_educacao },
      { name: "Comunicação", value: profile.gasto_comunicacao },
      { name: "Outros", value: profile.gasto_outros },
    ].filter(d => d.value > 0);
  }, [profile, totalGastos]);

  // Bar chart: IPCA by group
  const groupBarData = useMemo(() => {
    if (!latestMonth) return [];
    return ipcaData
      .filter(d => d.competencia === latestMonth && d.grupo !== "Geral")
      .map(d => ({ grupo: d.grupo.length > 12 ? d.grupo.slice(0, 12) + "…" : d.grupo, variacao: d.variacao_pct }))
      .sort((a, b) => b.variacao - a.variacao);
  }, [ipcaData, latestMonth]);

  // Fuel prices by state
  const fuelPrices = useMemo<FuelPrices>(() => getFuelPrices(profile.estado), [profile.estado]);

  // Cost per km (auto-calculated from state fuel price)
  const custoKm = useMemo(() => {
    if (profile.consumo_kml <= 0) return 0;
    return fuelPrices.gasolina / profile.consumo_kml;
  }, [profile.consumo_kml, fuelPrices.gasolina]);

  // Auto-update gasto_combustivel when state/km changes
  const gastoCombustivelEstimado = useMemo(() => {
    if (profile.km_mes <= 0 || profile.consumo_kml <= 0) return 0;
    const litrosMes = profile.km_mes / profile.consumo_kml;
    return litrosMes * fuelPrices.gasolina;
  }, [profile.km_mes, profile.consumo_kml, fuelPrices.gasolina]);

  // Tributos estimados
  const tributosComb = profile.gasto_combustivel * 0.45;
  const tributosEnergia = profile.gasto_energia * 0.35;

  const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  if (loading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground">📊 Inflação Sentida</h3>
          <p className="text-xs text-muted-foreground">Compare sua inflação pessoal com o IPCA oficial</p>
        </div>
        <Button variant="outline" size="sm" onClick={syncIpca} disabled={syncing} className="gap-1">
          <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Sincronizando..." : "Atualizar IPCA"}
        </Button>
      </div>

      {/* Results cards */}
      {latestMonth && totalGastos > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-[10px] text-muted-foreground">IPCA Oficial</p>
              <p className="text-lg font-bold text-foreground">{ipcaOficial.toFixed(2)}%</p>
              <p className="text-[10px] text-muted-foreground">{latestMonth}</p>
              {acumulado12m !== null && (
                <p className="text-[10px] font-semibold text-primary mt-1">12m: {acumulado12m.toFixed(2)}%</p>
              )}
            </CardContent>
          </Card>
          <Card className={`border-2 ${diferenca > 0 ? "border-destructive/50" : "border-emerald-500/50"}`}>
            <CardContent className="p-3 text-center">
              <p className="text-[10px] text-muted-foreground">Sua Inflação</p>
              <p className={`text-lg font-bold ${diferenca > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}>
                {ipcaPessoal.toFixed(2)}%
              </p>
              <p className={`text-[10px] ${diferenca > 0 ? "text-destructive" : "text-emerald-600"}`}>
                {diferenca > 0 ? "+" : ""}{diferenca.toFixed(2)}pp vs oficial
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-[10px] text-muted-foreground">Gasto Total/mês</p>
              <p className="text-lg font-bold text-foreground">{fmt(totalGastos)}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-[10px] text-muted-foreground">Custo/km</p>
              <p className="text-lg font-bold text-foreground">{fmt(custoKm)}</p>
              <p className="text-[10px] text-muted-foreground">Tributos comb: {fmt(tributosComb)}</p>
            </CardContent>
          </Card>
        </div>
      )}


      {/* Fuel & Energy Prices by State */}
      <Card className="bg-card border-border">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1">
              <Fuel className="w-3.5 h-3.5" /> Preços de Combustíveis & Energia — {profile.estado}
            </h4>
            <span className="text-[10px] text-muted-foreground">🛢️ Brent: US$ {BRENT_USD.toFixed(2)}/bbl</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-muted/50 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground">Gasolina</p>
              <p className="text-sm font-bold text-foreground">{fmt(fuelPrices.gasolina)}/L</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground">Etanol</p>
              <p className="text-sm font-bold text-foreground">{fmt(fuelPrices.etanol)}/L</p>
              <p className="text-[9px] text-muted-foreground">
                {((fuelPrices.etanol / fuelPrices.gasolina) * 100).toFixed(0)}% da gasolina
                {fuelPrices.etanol / fuelPrices.gasolina <= 0.7 ? " ✅" : " ⚠️"}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground">Diesel</p>
              <p className="text-sm font-bold text-foreground">{fmt(fuelPrices.diesel)}/L</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-0.5"><Zap className="w-3 h-3" /> kWh</p>
              <p className="text-sm font-bold text-foreground">{fmt(fuelPrices.kwh)}</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground">Custo/km</p>
              <p className="text-sm font-bold text-primary">{fmt(custoKm)}</p>
              <p className="text-[9px] text-muted-foreground">{profile.consumo_kml} km/L</p>
            </div>
          </div>
          {gastoCombustivelEstimado > 0 && Math.abs(profile.gasto_combustivel - Math.round(gastoCombustivelEstimado)) > 50 && (
            <div className="flex items-center justify-between bg-muted/30 rounded p-2">
              <p className="text-[10px] text-muted-foreground">
                💡 Com {profile.km_mes} km/mês a {profile.consumo_kml} km/L, gasto estimado: <strong className="text-foreground">{fmt(gastoCombustivelEstimado)}</strong>
              </p>
              <Button variant="outline" size="sm" className="text-[10px] h-6 px-2" onClick={() => setProfile(p => ({ ...p, gasto_combustivel: Math.round(gastoCombustivelEstimado) }))}>
                Usar estimativa
              </Button>
            </div>
          )}
          <p className="text-[9px] text-muted-foreground">* Fonte: ANP (semana {ANP_SURVEY_PERIOD}) · ANEEL · Brent {FUEL_PRICES_REFERENCE_DATE}. Etanol compensa se ≤70% do preço da gasolina.</p>
        </CardContent>
      </Card>


      {latestMonth && totalGastos > 0 && diferenca > 0.05 && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-destructive">Atenção: sua inflação está acima da oficial</p>
            <p className="text-[10px] text-muted-foreground">
              Sua inflação sentida ({ipcaPessoal.toFixed(2)}%) está {diferenca.toFixed(2)}pp acima do IPCA oficial ({ipcaOficial.toFixed(2)}%).
              Seus gastos com {Object.entries(weights).sort(([,a],[,b]) => (b as number) - (a as number))[0]?.[0] || "consumo"} pesam mais no seu orçamento.
            </p>
          </div>
        </div>
      )}

      {/* Profile form */}
      <Card className="bg-card border-border">
        <CardContent className="p-4 space-y-4">
          <h4 className="text-xs font-bold text-foreground">🏠 Seu Perfil de Gastos Mensais</h4>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-[10px]">Estado</Label>
              <Select value={profile.estado} onValueChange={v => setProfile(p => ({ ...p, estado: v }))}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Km/mês</Label>
              <Input type="number" className="h-8 text-xs" value={profile.km_mes} onChange={e => setProfile(p => ({ ...p, km_mes: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Consumo (km/L)</Label>
              <Input type="number" className="h-8 text-xs" value={profile.consumo_kml} onChange={e => setProfile(p => ({ ...p, consumo_kml: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Combustível R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_combustivel} onChange={e => setProfile(p => ({ ...p, gasto_combustivel: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Energia R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_energia} onChange={e => setProfile(p => ({ ...p, gasto_energia: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Habitação R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_habitacao} onChange={e => setProfile(p => ({ ...p, gasto_habitacao: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Comunicação R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_comunicacao} onChange={e => setProfile(p => ({ ...p, gasto_comunicacao: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Alimentação R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_alimentacao} onChange={e => setProfile(p => ({ ...p, gasto_alimentacao: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Vestuário R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_vestuario} onChange={e => setProfile(p => ({ ...p, gasto_vestuario: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Saúde R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_saude} onChange={e => setProfile(p => ({ ...p, gasto_saude: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Educação R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_educacao} onChange={e => setProfile(p => ({ ...p, gasto_educacao: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Outros R$</Label>
              <Input type="number" className="h-8 text-xs" value={profile.gasto_outros} onChange={e => setProfile(p => ({ ...p, gasto_outros: Number(e.target.value) }))} />
            </div>
          </div>

          <Button size="sm" onClick={saveProfile} disabled={saving} className="gap-1">
            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            {saving ? "Salvando..." : "Salvar Perfil"}
          </Button>
        </CardContent>
      </Card>

      {/* Charts */}
      {ipcaData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Line chart: IPCA oficial vs pessoal */}
          {timeSeriesData.length > 0 && totalGastos > 0 && (() => {
            const last = timeSeriesData[timeSeriesData.length - 1];
            const first = timeSeriesData[0];
            const lastOficial = last?.["IPCA Oficial"] ?? 0;
            const lastPessoal = last?.["Inflação Pessoal"] ?? 0;
            const diff = lastPessoal - lastOficial;
            const acumOficial = timeSeriesData.reduce((acc, d) => acc * (1 + (d["IPCA Oficial"] || 0) / 100), 1) - 1;
            const acumPessoal = timeSeriesData.reduce((acc, d) => acc * (1 + (d["Inflação Pessoal"] || 0) / 100), 1) - 1;
            const mesesAcima = timeSeriesData.filter(d => (d["Inflação Pessoal"] || 0) > (d["IPCA Oficial"] || 0)).length;
            const maiorGasto = Object.entries(weights).sort(([,a],[,b]) => (b as number) - (a as number))[0];

            return (
              <Card className="bg-card border-border">
                <CardContent className="p-4 space-y-3">
                  <h4 className="text-xs font-bold text-foreground mb-1">📈 IPCA Oficial × Inflação Pessoal</h4>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Comparação mês a mês entre o IPCA oficial (IBGE) e a inflação calculada com base no seu perfil de gastos, nos últimos {timeSeriesData.length} meses.
                  </p>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={timeSeriesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="mes" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" unit="%" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }}
                        formatter={(v: number) => [`${v.toFixed(2)}%`]}
                      />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Line type="monotone" dataKey="IPCA Oficial" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 2 }} />
                      <Line type="monotone" dataKey="Inflação Pessoal" stroke="hsl(var(--destructive))" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                    <p className="text-[10px] font-semibold text-foreground">📝 Interpretação</p>
                    <p className="text-[10px] text-muted-foreground">
                      <span className="font-medium">Último mês ({last?.mes}):</span> IPCA oficial {lastOficial.toFixed(2)}% vs. sua inflação {lastPessoal.toFixed(2)}%
                      {diff > 0.05 ? ` — você sentiu ${diff.toFixed(2)}pp a mais que a média.` : diff < -0.05 ? ` — sua inflação ficou ${Math.abs(diff).toFixed(2)}pp abaixo da oficial.` : " — valores próximos da média oficial."}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      <span className="font-medium">Acumulado no período:</span> oficial {(acumOficial * 100).toFixed(2)}% vs. pessoal {(acumPessoal * 100).toFixed(2)}%.
                      {mesesAcima > timeSeriesData.length / 2
                        ? ` Em ${mesesAcima} de ${timeSeriesData.length} meses sua inflação ficou acima da oficial.`
                        : ` Em ${timeSeriesData.length - mesesAcima} de ${timeSeriesData.length} meses sua inflação ficou igual ou abaixo da oficial.`}
                    </p>
                    {maiorGasto && (
                      <p className="text-[10px] text-muted-foreground">
                        <span className="font-medium">Maior peso:</span> {maiorGasto[0]} ({((maiorGasto[1] as number) * 100).toFixed(0)}% do orçamento) — variações neste grupo impactam mais a sua inflação sentida.
                      </p>
                    )}
                    <p className="text-[9px] text-muted-foreground italic mt-1">
                      A linha tracejada (Inflação Pessoal) é calculada ponderando cada grupo do IPCA pelo peso dos seus gastos reais. Quanto mais distante da linha sólida (oficial), maior a diferença entre o que o IBGE mede e o que você realmente sente no bolso.
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* Bar chart: IPCA by group */}
          {groupBarData.length > 0 && (() => {
            const sorted = [...groupBarData].sort((a, b) => (b.variacao as number) - (a.variacao as number));
            const altas = sorted.filter(g => (g.variacao as number) > 0.05);
            const quedas = sorted.filter(g => (g.variacao as number) < -0.05);
            const estaveis = sorted.filter(g => Math.abs(g.variacao as number) <= 0.05);
            const maiorAlta = sorted[0];
            const maiorQueda = sorted[sorted.length - 1];
            const mesLabel = latestMonth ? (() => {
              const [y, m] = latestMonth.split("-");
              const meses = ["", "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
              return `${meses[parseInt(m)]}/${y}`;
            })() : latestMonth;

            return (
              <Card className="bg-card border-border">
                <CardContent className="p-4 space-y-3">
                  <h4 className="text-xs font-bold text-foreground mb-1">📊 IPCA por Grupo — {mesLabel}</h4>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Variação percentual mensal do IPCA por grupo de produtos e serviços (fonte: IBGE/SIDRA, período de coleta {latestMonth}).
                  </p>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={groupBarData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" unit="%" />
                      <YAxis type="category" dataKey="grupo" width={100} tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }}
                        formatter={(v: number) => [`${v.toFixed(2)}%`, "Variação"]}
                      />
                      <Bar dataKey="variacao" radius={[0, 4, 4, 0]}>
                        {groupBarData.map((entry, i) => (
                          <Cell key={i} fill={(entry.variacao as number) >= 0 ? "hsl(var(--primary))" : "hsl(var(--destructive))"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                    <p className="text-[10px] font-semibold text-foreground">📝 Interpretação</p>
                    {altas.length > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        <span className="text-destructive font-medium">Altas:</span>{" "}
                        {altas.map(g => `${g.grupo} (${(g.variacao as number) > 0 ? "+" : ""}${(g.variacao as number).toFixed(2)}%)`).join(", ")}.
                        {maiorAlta && (g => (g.variacao as number) > 1)(maiorAlta) && ` Destaque para ${maiorAlta.grupo} com alta expressiva.`}
                      </p>
                    )}
                    {quedas.length > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        <span className="text-primary font-medium">Quedas:</span>{" "}
                        {quedas.map(g => `${g.grupo} (${(g.variacao as number).toFixed(2)}%)`).join(", ")}.
                      </p>
                    )}
                    {estaveis.length > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        <span className="font-medium">Estáveis:</span>{" "}
                        {estaveis.map(g => `${g.grupo} (${(g.variacao as number).toFixed(2)}%)`).join(", ")}.
                      </p>
                    )}
                    <p className="text-[9px] text-muted-foreground italic mt-1">
                      Dados do IPCA mensal oficial divulgado pelo IBGE. Grupos com variação positiva indicam encarecimento; negativa, deflação no período.
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })()}


          {/* Pie chart: spending weights */}
          {pieData.length > 0 && (
            <Card className="bg-card border-border">
              <CardContent className="p-4">
                <h4 className="text-xs font-bold text-foreground mb-3">🥧 Composição dos Gastos</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Tributos estimados */}
          <Card className="bg-card border-border">
            <CardContent className="p-4 space-y-3">
              <h4 className="text-xs font-bold text-foreground">💰 Carga Tributária Estimada no Consumo</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Combustível (~45% tributos)</span>
                  <span className="font-mono text-foreground">{fmt(tributosComb)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Energia (~35% tributos)</span>
                  <span className="font-mono text-foreground">{fmt(tributosEnergia)}</span>
                </div>
                <div className="flex justify-between text-xs border-t border-border pt-1">
                  <span className="font-semibold text-foreground">Total tributos estimados</span>
                  <span className="font-mono font-semibold text-foreground">{fmt(tributosComb + tributosEnergia)}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">* Estimativas baseadas em carga tributária média. Valores reais podem variar por estado e bandeira tarifária.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {ipcaData.length === 0 && (
        <div className="text-center py-8 text-muted-foreground space-y-2">
          <TrendingUp className="w-8 h-8 mx-auto opacity-50" />
          <p className="text-sm">Nenhum dado IPCA disponível</p>
          <p className="text-xs">Clique em "Atualizar IPCA" para sincronizar dados do IBGE/BCB</p>
        </div>
      )}
    </div>
  );
}
