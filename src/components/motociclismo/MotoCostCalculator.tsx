import { useState, useMemo, useEffect } from "react";
import { Calculator, Bike, Shield, Wrench, TrendingDown, DollarSign, User, Heart, Download, History, Fuel, Info, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useMotoProfile, useMotoFavorites } from "@/hooks/useMotoSearch";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getFuelPrices, FUEL_PRICES_REFERENCE_DATE, ANP_SURVEY_PERIOD } from "@/lib/fuel-prices";
import { createStyledPDF, addSection, addTable, addKeyValue, addDivider, addSpacer, finalizePDF } from "@/lib/pdf-style";

const STATES_IPVA_MOTO: Record<string, number> = {
  AM: 2, AC: 1, AL: 2.5, AP: 2, BA: 2.5, CE: 2.5, DF: 2, ES: 1, GO: 3.75,
  MA: 2, MT: 2, MS: 2, MG: 2, PA: 2.5, PB: 2.5, PR: 3.5, PE: 2.5,
  PI: 2, RJ: 2, RN: 2.5, RS: 2, RO: 2, RR: 2, SC: 1, SP: 2, SE: 2.5, TO: 2,
};

type FuelType = "gasolina" | "etanol" | "eletrico";

const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  gasolina: "Gasolina",
  etanol: "Etanol",
  eletrico: "Elétrico",
};

// Tanque médio de motos no Brasil (litros)
const AVG_TANK_LITERS = 15;
// Bateria média de motos elétricas no Brasil (kWh)
const AVG_BATTERY_KWH = 4;

interface CostEntry {
  label: string; fipeValue: number; state: string; yearAge: number; kmYear: number; total: number; date: string;
}

const MotoCostCalculator = () => {
  const { data: profile } = useMotoProfile();
  const { data: favorites } = useMotoFavorites();
  const [fipeValue, setFipeValue] = useState(20000);
  const [state, setState] = useState("SP");
  const [yearAge, setYearAge] = useState(1);
  const [kmYear, setKmYear] = useState(12000);
  const [consumoKml, setConsumoKml] = useState(35);
  const [fuelType, setFuelType] = useState<FuelType>("gasolina");
  const [vehicleLabel, setVehicleLabel] = useState("Moto");
  const [costHistory, setCostHistory] = useState<CostEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem("moto-cost-history") || "[]"); } catch { return []; }
  });
  const [showHistory, setShowHistory] = useState(false);

  const profileVehicles = useMemo(() => {
    if (!profile?.current_vehicle) return [];
    const cv = profile.current_vehicle as any;
    return Array.isArray(cv) ? cv : [cv];
  }, [profile]);

  useEffect(() => { if (profile?.state) setState(profile.state); }, [profile]);

  // Estimate typical consumption based on FIPE price/engine size proxy
  const estimateConsumption = (price: number, fuel: FuelType): number => {
    if (fuel === "eletrico") {
      if (price <= 20000) return 35; // scooter elétrica (Voltz, Shineray)
      if (price <= 50000) return 25; // moto elétrica média
      return 18; // moto elétrica premium
    }
    if (fuel === "etanol") {
      if (price <= 15000) return 28; // 125-160cc (CG, Factor)
      if (price <= 30000) return 22; // 250cc (Fazer, CB 300)
      if (price <= 60000) return 16; // 500-650cc (CB 500, Versys)
      return 12; // 800cc+ (BMW, Tiger)
    }
    // Gasolina
    if (price <= 15000) return 40; // 125-160cc (CG 160, Factor 150)
    if (price <= 30000) return 30; // 250cc (Fazer 250, CB 300)
    if (price <= 60000) return 22; // 500-650cc (CB 500, Versys 650)
    return 16; // 800cc+ (BMW, Tiger, MT-09)
  };

  const loadFromFavorite = (fav: any) => {
    setVehicleLabel(`${fav.brand} ${fav.model}`);
    const price = fav.fipe_price || 20000;
    setFipeValue(price);
    const yearNum = parseInt(fav.year_label) || 2024;
    setYearAge(new Date().getFullYear() - yearNum);
    const fuel = (fav.fuel || "").toLowerCase();
    let detectedFuel: FuelType = "gasolina";
    if (fuel.includes("elétrico") || fuel.includes("eletrico") || fuel.includes("electric")) {
      detectedFuel = "eletrico";
    } else if (fuel.includes("etanol") || fuel.includes("álcool")) {
      detectedFuel = "etanol";
    }
    setFuelType(detectedFuel);
    setConsumoKml(estimateConsumption(price, detectedFuel));
  };

  const fuelPrices = useMemo(() => getFuelPrices(state), [state]);
  const isElectric = fuelType === "eletrico";

  const costs = useMemo(() => {
    const ipvaRate = STATES_IPVA_MOTO[state] || 2;
    const ipva = fipeValue * (ipvaRate / 100);
    const dpvat = 5.23;
    const licenciamento = 98.91;
    const seguroRate = yearAge <= 2 ? 0.06 : yearAge <= 5 ? 0.08 : 0.10;
    const seguro = fipeValue * seguroRate;
    const manutencao = isElectric
      ? (yearAge <= 3 ? 400 : yearAge <= 5 ? 800 : 1500)
      : (yearAge <= 3 ? 800 : yearAge <= 5 ? 1500 : 2500);

    let energiaCusto: number;
    let unidadesAno: number;
    let abastecimentos: number;

    if (isElectric) {
      unidadesAno = kmYear / Math.max(0.1, consumoKml); // kWh/ano
      energiaCusto = unidadesAno * fuelPrices.kwh;
      abastecimentos = Math.ceil(unidadesAno / AVG_BATTERY_KWH);
    } else {
      const precoLitro = fuelType === "etanol" ? fuelPrices.etanol : fuelPrices.gasolina;
      unidadesAno = kmYear / Math.max(1, consumoKml); // litros/ano
      energiaCusto = unidadesAno * precoLitro;
      abastecimentos = Math.ceil(unidadesAno / AVG_TANK_LITERS);
    }

    const depreciacao = fipeValue * (yearAge <= 1 ? 0.15 : yearAge <= 3 ? 0.10 : 0.07);
    const total = ipva + dpvat + licenciamento + seguro + manutencao + energiaCusto + depreciacao;
    return { ipva, dpvat, licenciamento, seguro, manutencao, energiaCusto, depreciacao, total, ipvaRate, seguroRate, unidadesAno, abastecimentos };
  }, [fipeValue, state, yearAge, kmYear, consumoKml, fuelPrices, isElectric, fuelType]);

  const energiaLabel = isElectric
    ? `Energia (${costs.unidadesAno.toFixed(0)} kWh × R$${fuelPrices.kwh.toFixed(2)}) · ${costs.abastecimentos} recargas/ano`
    : `Combustível (${costs.unidadesAno.toFixed(0)}L × R$${(fuelType === "etanol" ? fuelPrices.etanol : fuelPrices.gasolina).toFixed(2)}) · ${costs.abastecimentos} abastecimentos/ano`;

  const energiaSource = isElectric
    ? `Fonte: ANEEL (mar/2026) — kWh ${state}: R$${fuelPrices.kwh.toFixed(2)}`
    : `Fonte: ANP semana ${ANP_SURVEY_PERIOD} — ${FUEL_TYPE_LABELS[fuelType]} ${state}`;

  const pieData = [
    { name: "IPVA", value: costs.ipva, color: "hsl(var(--primary))" },
    { name: "Seguro", value: costs.seguro, color: "hsl(45, 90%, 55%)" },
    { name: "Manutenção", value: costs.manutencao, color: "hsl(150, 60%, 50%)" },
    { name: isElectric ? "Energia" : "Combustível", value: costs.energiaCusto, color: "hsl(200, 70%, 50%)" },
    { name: "Depreciação", value: costs.depreciacao, color: "hsl(0, 60%, 50%)" },
  ];

  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

  const saveCostToHistory = () => {
    const entry: CostEntry = { label: vehicleLabel, fipeValue, state, yearAge, kmYear, total: costs.total, date: new Date().toISOString() };
    const updated = [entry, ...costHistory].slice(0, 30);
    setCostHistory(updated);
    localStorage.setItem("moto-cost-history", JSON.stringify(updated));
    toast.success("Análise salva!");
  };

  const loadCostFromHistory = (entry: CostEntry) => {
    setVehicleLabel(entry.label); setFipeValue(entry.fipeValue); setState(entry.state);
    setYearAge(entry.yearAge); setKmYear(entry.kmYear); setShowHistory(false);
  };

  const handleExportPDF = () => {
    const consumoUnit = isElectric ? "km/kWh" : "km/l";
    const ctx = createStyledPDF({
      title: `Custos — ${vehicleLabel}`,
      subtitle: `Estado: ${state} | FIPE: ${fmt(fipeValue)} | Idade: ${yearAge} anos | Km/ano: ${kmYear.toLocaleString()} | ${consumoKml} ${consumoUnit} | ${FUEL_TYPE_LABELS[fuelType]}`,
      module: "Raio-X Motociclismo",
    });
    addSection(ctx, "Custos Anuais Detalhados");
    const items: [string, number][] = [
      [`IPVA ${state} (${costs.ipvaRate}%)`, costs.ipva],
      [`Seguro estimado (${(costs.seguroRate * 100).toFixed(0)}% FIPE)`, costs.seguro],
      ["Manutenção/revisões", costs.manutencao],
      [energiaLabel, costs.energiaCusto],
      ["Depreciação", costs.depreciacao],
      ["DPVAT", costs.dpvat],
      ["Licenciamento", costs.licenciamento],
    ];
    addTable(ctx, { headers: ["Item", "Valor Anual"], rows: items.map(([l, v]) => [l, fmt(v)]), colWidths: [ctx.usable * 0.65, ctx.usable * 0.35] });
    addDivider(ctx);
    addKeyValue(ctx, "TOTAL ANUAL", fmt(costs.total), true);
    addKeyValue(ctx, "MENSAL ESTIMADO", fmt(costs.total / 12), true);
    finalizePDF(ctx, `custos-moto-${vehicleLabel.replace(/\s/g, "-")}.pdf`);
    toast.success("PDF exportado!");
  };

  return (
    <div className="space-y-6">
      {favorites && favorites.length > 0 && (
        <Card className="p-4 bg-card/80 backdrop-blur border-primary/20">
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1"><Heart className="w-3 h-3 text-primary" /> Calcular custos do favorito</h4>
          <div className="flex flex-wrap gap-2">
            {favorites.map((f: any) => (
              <Button key={f.id} size="sm" variant="outline" onClick={() => loadFromFavorite(f)} className="text-xs">
                {f.brand} {f.model} {f.year_label} — {f.fipe_price?.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {profileVehicles.length > 0 && (
        <Card className="p-4 bg-card/80 backdrop-blur border-border/50">
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1"><User className="w-3 h-3" /> Calcular para minha moto</h4>
          <div className="flex flex-wrap gap-2">
            {profileVehicles.map((v: any, idx: number) => (
              <Button key={idx} size="sm" variant="outline" onClick={() => {
                setVehicleLabel(v.model || "Moto");
                if (v.year) setYearAge(new Date().getFullYear() - parseInt(v.year));
              }} className="text-xs">
                <Bike className="w-3 h-3 mr-1" /> {v.model || "Moto"} {v.year || ""}
              </Button>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Calculator className="w-4 h-4 text-primary" /> Parâmetros — {vehicleLabel}</h3>
          <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)} className="text-xs gap-1"><History className="w-3 h-3" /> Histórico</Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div><Label className="text-xs">Valor FIPE (R$)</Label><Input type="number" value={fipeValue} onChange={e => setFipeValue(Number(e.target.value))} /></div>
          <div>
            <Label className="text-xs">Estado</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-48">
                {Object.keys(STATES_IPVA_MOTO).sort().map(s => <SelectItem key={s} value={s}>{s} ({STATES_IPVA_MOTO[s]}%)</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Propulsão</Label>
            <Select value={fuelType} onValueChange={(v) => setFuelType(v as FuelType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="gasolina">Gasolina</SelectItem>
                <SelectItem value="etanol">Etanol</SelectItem>
                <SelectItem value="eletrico">Elétrico</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Idade (anos)</Label><Input type="number" min={0} max={30} value={yearAge} onChange={e => setYearAge(Number(e.target.value))} /></div>
          <div><Label className="text-xs">Km/ano</Label><Input type="number" value={kmYear} onChange={e => setKmYear(Number(e.target.value))} /></div>
          <div><Label className="text-xs">{isElectric ? "Consumo (km/kWh)" : "Consumo (km/l)"}</Label><Input type="number" min={0.1} max={isElectric ? 50 : 80} step={0.5} value={consumoKml} onChange={e => setConsumoKml(Number(e.target.value))} /></div>
        </div>
      </Card>

      <AnimatePresence>
        {showHistory && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><History className="w-4 h-4 text-primary" /> Histórico de Custos</h3>
              {costHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhuma análise salva.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {costHistory.map((entry, idx) => (
                    <button key={idx} onClick={() => loadCostFromHistory(entry)} className="w-full text-left p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-foreground">{entry.label}</p>
                        <p className="text-xs font-bold text-primary">{fmt(entry.total)}/ano</p>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{entry.state} · FIPE: {fmt(entry.fipeValue)} · {new Date(entry.date).toLocaleDateString("pt-BR")}</p>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
          <h3 className="text-sm font-semibold text-foreground mb-3">Custos Anuais Estimados</h3>
          <div className="space-y-2">
            {[
              { icon: DollarSign, label: `IPVA ${state} (${costs.ipvaRate}%)`, value: costs.ipva },
              { icon: Shield, label: `Seguro (${(costs.seguroRate * 100).toFixed(0)}% FIPE)`, value: costs.seguro },
              { icon: Wrench, label: "Manutenção/revisões", value: costs.manutencao },
              { icon: isElectric ? Zap : Fuel, label: energiaLabel, value: costs.energiaCusto },
              { icon: TrendingDown, label: "Depreciação", value: costs.depreciacao },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30">
                <span className="flex items-center gap-2 text-xs text-muted-foreground"><item.icon className="w-3.5 h-3.5 text-primary" /> {item.label}</span>
                <span className="text-sm font-semibold text-foreground">{fmt(item.value)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10 border border-primary/20 mt-2">
              <span className="text-sm font-bold text-foreground">Total Anual</span>
              <span className="text-lg font-extrabold text-primary">{fmt(costs.total)}</span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Mensal estimado: <strong className="text-foreground">{fmt(costs.total / 12)}</strong></p>
            <p className="text-[9px] text-muted-foreground mt-1 italic">
              {isElectric
                ? `Energia: ANEEL (mar/2026) · kWh ${state}: R$${fuelPrices.kwh.toFixed(2)} · Bateria média: ${AVG_BATTERY_KWH} kWh`
                : `Combustível: ANP (${FUEL_PRICES_REFERENCE_DATE}) · ${FUEL_TYPE_LABELS[fuelType]} ${state}: R$${(fuelType === "etanol" ? fuelPrices.etanol : fuelPrices.gasolina).toFixed(2)}/L · Tanque médio: ${AVG_TANK_LITERS}L`
              }
            </p>
          </div>
          <div className="flex gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={saveCostToHistory} className="text-xs gap-1 flex-1"><History className="w-3 h-3" /> Salvar</Button>
            <Button size="sm" variant="outline" onClick={handleExportPDF} className="text-xs gap-1 flex-1"><Download className="w-3 h-3" /> PDF</Button>
          </div>
        </Card>
        <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
          <h3 className="text-sm font-semibold text-foreground mb-3">Distribuição de Custos</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => fmt(v)} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
};

export default MotoCostCalculator;
