import { useState, useEffect, useMemo, useCallback } from "react";
import { Shield, Calculator, UserCheck, TrendingUp, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar,
} from "recharts";
import { toast } from "sonner";
import {
  type PensionProfile,
  type PublicDataMatch,
  REGIME_OPTIONS,
  UF_OPTIONS,
  STOCK_PROFILES,
  comparePensions,
  generateProjectionData,
  generateComparisonProjection,
  formatCPF,
  validateCPF,
  TETO_INSS_2026,
  SALARIO_MINIMO_2026,
} from "@/lib/pension";
import { InfoTooltip, DigaMais } from "@/components/InfoTooltip";

const fmt = (val: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(val);

const Previdencias = () => {
  const [profile, setProfile] = useState<PensionProfile | null>(null);
  const [matches, setMatches] = useState<PublicDataMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedUF, setSelectedUF] = useState("SP");

  const [form, setForm] = useState({
    cpf: "", birth_date: "", gender: "M", regime: "RGPS",
    contribution_start_date: "", contribution_time_years: 0,
    average_contrib_brl: 0, private_pension_balance_brl: 0,
    private_pension_monthly_contrib_brl: 0, target_retirement_age: 65,
    employer_match_pct: 0,
  });

  const [simRate, setSimRate] = useState(0.10);
  const [enrichLoading, setEnrichLoading] = useState(false);

  const handleEnrichCpf = async () => {
    if (!form.cpf) return;
    setEnrichLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Faça login."); return; }

      const { data, error } = await supabase.functions.invoke("enrich-cpf", {
        body: { cpf: form.cpf },
      });
      if (error) throw error;

      if (data?.data?.results) {
        await supabase.from("public_data_matches").delete().eq("user_id", user.id);

        const newMatches = data.data.results
          .filter((r: any) => r.count > 0 || r.error)
          .map((r: any) => ({
            user_id: user.id,
            cpf: form.cpf.replace(/\D/g, ''),
            source: `Portal da Transparência — ${r.source}`,
            description: r.count > 0
              ? `${r.count} registro(s) encontrado(s)`
              : r.error || "Nenhum registro",
            url_reference: "https://portaldatransparencia.gov.br",
          }));

        if (newMatches.length > 0) {
          await supabase.from("public_data_matches").insert(newMatches);
        }

        if (newMatches.length === 0) {
          await supabase.from("public_data_matches").insert({
            user_id: user.id,
            cpf: form.cpf.replace(/\D/g, ''),
            source: "Portal da Transparência — Resumo",
            description: data.data.simulated
              ? "API não configurada. Configure a chave PORTAL_TRANSPARENCIA_API_KEY."
              : `Nenhum registro encontrado em ${data.data.results.length} bases consultadas.`,
          });
        }

        toast.success(data.data.simulated
          ? "Consulta simulada — configure a chave API para dados reais."
          : `Consulta concluída: ${data.data.total_records} registro(s) encontrado(s).`
        );
        await fetchData();
      }
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    } finally {
      setEnrichLoading(false);
    }
  };

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const [{ data: pension }, { data: pubData }] = await Promise.all([
        supabase.from("pension_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("public_data_matches").select("*").eq("user_id", user.id).order("last_checked", { ascending: false }),
      ]);
      if (pension) {
        setProfile(pension as PensionProfile);
        setForm({
          cpf: (pension as PensionProfile).cpf || "",
          birth_date: (pension as PensionProfile).birth_date || "",
          gender: (pension as PensionProfile).gender || "M",
          regime: (pension as PensionProfile).regime,
          contribution_start_date: (pension as PensionProfile).contribution_start_date || "",
          contribution_time_years: Number((pension as PensionProfile).contribution_time_years) || 0,
          average_contrib_brl: Number((pension as PensionProfile).average_contrib_brl) || 0,
          private_pension_balance_brl: Number((pension as PensionProfile).private_pension_balance_brl) || 0,
          private_pension_monthly_contrib_brl: Number((pension as PensionProfile).private_pension_monthly_contrib_brl) || 0,
          target_retirement_age: (pension as PensionProfile).target_retirement_age || 65,
          employer_match_pct: Number((pension as PensionProfile).employer_match_pct) || 0,
        });
      }
      setMatches((pubData || []) as PublicDataMatch[]);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Faça login primeiro."); return; }
      if (form.cpf && !validateCPF(form.cpf)) { toast.error("CPF inválido."); setSaving(false); return; }
      const payload = {
        user_id: user.id,
        cpf: form.cpf.replace(/\D/g, '') || null,
        birth_date: form.birth_date || null,
        gender: form.gender,
        regime: form.regime,
        contribution_start_date: form.contribution_start_date || null,
        contribution_time_years: form.contribution_time_years,
        average_contrib_brl: form.average_contrib_brl,
        private_pension_balance_brl: form.private_pension_balance_brl,
        private_pension_monthly_contrib_brl: form.private_pension_monthly_contrib_brl,
        target_retirement_age: form.target_retirement_age,
        employer_match_pct: form.employer_match_pct,
        updated_at: new Date().toISOString(),
      };
      if (profile) {
        const { error } = await supabase.from("pension_profiles").update(payload).eq("id", profile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("pension_profiles").insert(payload);
        if (error) throw error;
      }
      toast.success("Perfil previdenciário salvo!");
      setEditMode(false);
      await fetchData();
    } catch (err: any) {
      toast.error("Erro: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const currentAge = useMemo(() => {
    if (!form.birth_date) return 30;
    const birth = new Date(form.birth_date);
    return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  }, [form.birth_date]);

  const projection = useMemo(() => comparePensions({
    avgSalary: form.average_contrib_brl,
    yearsContrib: form.contribution_time_years,
    gender: form.gender,
    targetAge: form.target_retirement_age,
    currentAge,
    privatePensionBalance: form.private_pension_balance_brl,
    privateMonthlyContrib: form.private_pension_monthly_contrib_brl,
    employerMatchPct: form.employer_match_pct,
    annualRate: simRate,
    regime: form.regime,
    uf: selectedUF,
  }), [form, currentAge, simRate, selectedUF]);

  const projectionChartData = useMemo(() => generateProjectionData({
    currentAge,
    targetAge: form.target_retirement_age,
    privatePensionBalance: form.private_pension_balance_brl,
    privateMonthlyContrib: form.private_pension_monthly_contrib_brl,
    employerMatchPct: form.employer_match_pct,
    annualRate: simRate,
  }), [form, currentAge, simRate]);

  // Income comparison bar chart data (including stock profiles)
  const incomeCompare = useMemo(() => {
    const items = [
      { tipo: form.regime.startsWith("RPPS") ? "RPPS" : "INSS", renda: Math.round(projection.inssBenefit) },
      { tipo: "Prev. Privada", renda: Math.round(projection.privateMonthlyIncome) },
      ...projection.stockProjections.map(s => ({
        tipo: `Bolsa ${s.label}`, renda: Math.round(s.monthlyIncome),
      })),
      { tipo: "INSS + Privada", renda: Math.round(projection.totalMonthlyIncome) },
    ];
    return items;
  }, [projection, form.regime]);

  // Comparison chart data (evolution over time)
  const comparisonChartData = useMemo(() => generateComparisonProjection({
    currentAge,
    targetAge: form.target_retirement_age,
    privatePensionBalance: form.private_pension_balance_brl,
    privateMonthlyContrib: form.private_pension_monthly_contrib_brl,
    employerMatchPct: form.employer_match_pct,
    annualRate: simRate,
  }), [form, currentAge, simRate]);

  const showForm = !profile || editMode;
  const isRPPS = form.regime.startsWith("RPPS");

  return (
    <ModulePageLayout title="Previdências & Cautelas" subtitle="INSS · RPPS · RPC · 2026" icon={Shield} colorClass="module-pension">
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <Tabs defaultValue={showForm ? "profile" : "simulator"} className="w-full">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="profile"><UserCheck className="w-4 h-4 mr-1" /> Perfil</TabsTrigger>
            <TabsTrigger value="simulator"><Calculator className="w-4 h-4 mr-1" /> Simulador</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="mt-4 space-y-4">
            {showForm ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Perfil previdenciário</h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">CPF</Label>
                    <Input value={formatCPF(form.cpf)} onChange={(e) => setForm({ ...form, cpf: e.target.value })} placeholder="000.000.000-00" maxLength={14} className="bg-secondary border-border" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Data de nascimento</Label>
                    <Input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} className="bg-secondary border-border" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Gênero</Label>
                    <div className="flex gap-2">
                      {[{ v: "M", l: "Masculino" }, { v: "F", l: "Feminino" }].map(({ v, l }) => (
                        <button key={v} onClick={() => setForm({ ...form, gender: v })} className={`flex-1 p-2 rounded-lg border text-xs font-medium transition-all ${form.gender === v ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}>{l}</button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Regime previdenciário</Label>
                    <select value={form.regime} onChange={(e) => setForm({ ...form, regime: e.target.value })} className="w-full p-2 rounded-lg border border-border bg-secondary text-foreground text-xs">
                      {REGIME_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                </div>

                {isRPPS && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Unidade da Federação (UF)</Label>
                    <select value={selectedUF} onChange={(e) => setSelectedUF(e.target.value)} className="w-full p-2 rounded-lg border border-border bg-secondary text-foreground text-xs">
                      {UF_OPTIONS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Início da contribuição</Label>
                    <Input type="date" value={form.contribution_start_date} onChange={(e) => setForm({ ...form, contribution_start_date: e.target.value })} className="bg-secondary border-border" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Anos contribuídos</Label>
                    <Input type="number" value={form.contribution_time_years || ""} onChange={(e) => setForm({ ...form, contribution_time_years: Number(e.target.value) })} className="bg-secondary border-border" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Média salarial de contribuição (BRL)</Label>
                  <Input type="number" value={form.average_contrib_brl || ""} onChange={(e) => setForm({ ...form, average_contrib_brl: Number(e.target.value) })} className="bg-secondary border-border" />
                </div>

                <div className="border-t border-border pt-3 space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Previdência privada / RPC</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Saldo atual (BRL)</Label>
                      <Input type="number" value={form.private_pension_balance_brl || ""} onChange={(e) => setForm({ ...form, private_pension_balance_brl: Number(e.target.value) })} className="bg-secondary border-border" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Aporte mensal (BRL)</Label>
                      <Input type="number" value={form.private_pension_monthly_contrib_brl || ""} onChange={(e) => setForm({ ...form, private_pension_monthly_contrib_brl: Number(e.target.value) })} className="bg-secondary border-border" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Idade alvo aposentadoria</Label>
                      <Input type="number" value={form.target_retirement_age || ""} onChange={(e) => setForm({ ...form, target_retirement_age: Number(e.target.value) })} className="bg-secondary border-border" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Match patronal (%)</Label>
                      <Input type="number" value={form.employer_match_pct || ""} onChange={(e) => setForm({ ...form, employer_match_pct: Number(e.target.value) })} className="bg-secondary border-border" />
                    </div>
                  </div>
                </div>

                <div className="bg-secondary/50 border border-border rounded-lg p-3 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">Referências 2026</p>
                  <p className="text-xs text-muted-foreground">Salário mínimo: {fmt(SALARIO_MINIMO_2026)} · Teto INSS: {fmt(TETO_INSS_2026)}</p>
                </div>

                <div className="flex gap-3 pt-2">
                  {profile && <Button variant="outline" onClick={() => setEditMode(false)} className="flex-1">Cancelar</Button>}
                  <Button onClick={handleSave} disabled={saving} className="flex-1">{saving ? "Salvando..." : "Salvar perfil"}</Button>
                </div>
              </motion.div>
            ) : (
              <ProfileSummary profile={profile!} onEdit={() => setEditMode(true)} />
            )}
          </TabsContent>

          {/* Simulator Tab */}
          <TabsContent value="simulator" className="mt-4 space-y-4">
            {/* Controls */}
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-module-pension" />
                <h3 className="text-sm font-semibold text-foreground">Parâmetros da Simulação</h3>
                <InfoTooltip tooltip="Ajuste a taxa da previdência privada e UF para comparar cenários" />
              </div>
              {isRPPS && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">UF do regime</Label>
                  <select value={selectedUF} onChange={(e) => setSelectedUF(e.target.value)} className="w-full p-2 rounded-lg border border-border bg-secondary text-foreground text-xs">
                    {UF_OPTIONS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Taxa de rendimento anual (privada)</Label>
                <div className="flex items-center gap-2">
                  <Input type="number" step="0.01" value={(simRate * 100).toFixed(1)} onChange={(e) => setSimRate(Number(e.target.value) / 100)} className="bg-secondary border-border w-24" />
                  <span className="text-xs text-muted-foreground">% a.a.</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Idade atual: <strong>{currentAge}</strong> · Faltam <strong>{projection.remainingYears} anos</strong> para aposentadoria aos <strong>{form.target_retirement_age}</strong> · Aporte mensal: <strong>{fmt(form.private_pension_monthly_contrib_brl * (1 + form.employer_match_pct / 100))}</strong>
              </p>
            </div>

            {/* ==================== RANKING / VERDICT ==================== */}
            {(() => {
              const RISK_DATA: Record<string, { volatility: string; riskLevel: string; lossRisk: string; exposure: string; color: string }> = {
                public: { volatility: "0%", riskLevel: "Muito Baixo", lossRisk: "Nenhum (garantido)", exposure: "Vitalício", color: "text-emerald-500" },
                private: { volatility: "3-8%", riskLevel: "Baixo-Médio", lossRisk: "Baixo (depende do fundo)", exposure: "Até resgate", color: "text-blue-400" },
                stock: { volatility: "10-30%", riskLevel: "Médio-Alto", lossRisk: "Moderado a alto", exposure: "Permanente", color: "text-amber-400" },
              };

              const allOptions = [
                {
                  name: isRPPS ? "RPPS (Pública)" : "INSS (Pública)",
                  monthlyIncome: projection.inssBenefit,
                  balance: null as number | null,
                  type: "public" as const,
                  desc: isRPPS
                    ? "Benefício garantido pelo governo. Sem risco de mercado, limitado ao teto do regime."
                    : "Benefício obrigatório do INSS. Sem risco de mercado, limitado ao teto de " + fmt(TETO_INSS_2026) + ".",
                  color: "hsl(var(--module-pension))",
                  risk: RISK_DATA.public,
                },
                {
                  name: `Prev. Privada (${(simRate * 100).toFixed(0)}% a.a.)`,
                  monthlyIncome: projection.privateMonthlyIncome,
                  balance: projection.futureBalance,
                  type: "private" as const,
                  desc: "PGBL/VGBL ou fundo complementar. Rendimento depende do fundo.",
                  color: "hsl(var(--module-finance))",
                  risk: RISK_DATA.private,
                },
                ...projection.stockProjections.map((sp, idx) => ({
                  name: `Bolsa — ${sp.label}`,
                  monthlyIncome: sp.monthlyIncome,
                  balance: sp.balance,
                  type: "stock" as const,
                  desc: STOCK_PROFILES[idx].desc,
                  color: STOCK_PROFILES[idx].color,
                  risk: RISK_DATA.stock,
                })),
              ];
              const sorted = [...allOptions].sort((a, b) => b.monthlyIncome - a.monthlyIncome);
              const best = sorted[0];
              const combinedIncome = projection.inssBenefit + (sorted.find(o => o.type !== "public")?.monthlyIncome || 0);

              return (
                <>
                  {/* Verdict */}
                  <div className="bg-primary/5 border-2 border-primary/30 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🏆</span>
                      <h3 className="text-sm font-semibold text-foreground">Veredicto: Qual aporte rende mais?</h3>
                      <InfoTooltip tooltip="Ranking baseado na renda mensal projetada na aposentadoria usando a regra dos 4%" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Considerando o mesmo aporte mensal de <strong>{fmt(form.private_pension_monthly_contrib_brl * (1 + form.employer_match_pct / 100))}</strong> durante <strong>{projection.remainingYears} anos</strong>, com juros compostos mensais:
                    </p>
                    <div className="space-y-2">
                      {sorted.map((opt, idx) => {
                        const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "  ";
                        const pctOfBest = best.monthlyIncome > 0 ? (opt.monthlyIncome / best.monthlyIncome * 100) : 0;
                        return (
                          <div key={opt.name} className={`flex items-center gap-3 p-3 rounded-lg border ${idx === 0 ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}>
                            <span className="text-base shrink-0">{medal}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                                <span className="text-xs font-semibold text-foreground truncate">{opt.name}</span>
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{opt.desc}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold font-mono" style={{ color: opt.color }}>{fmt(opt.monthlyIncome)}</p>
                              <p className="text-[10px] text-muted-foreground">/mês</p>
                            </div>
                            <div className="w-12 shrink-0">
                              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: `${pctOfBest}%`, backgroundColor: opt.color }} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="border-t border-border pt-3 space-y-1">
                      <p className="text-xs text-muted-foreground">
                        💡 <strong>Estratégia ideal:</strong> Combine {isRPPS ? "RPPS" : "INSS"} ({fmt(projection.inssBenefit)}) + a melhor opção. Renda combinada: <strong className="text-primary">{fmt(combinedIncome)}/mês</strong>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        A previdência pública é obrigatória — a questão é onde alocar o aporte <em>adicional</em>.
                      </p>
                    </div>
                  </div>

                  {/* Risk analysis section */}
                  <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">⚠️</span>
                      <h3 className="text-sm font-semibold text-foreground">Análise de Riscos</h3>
                      <InfoTooltip tooltip="Riscos intrínsecos de cada modalidade" details={"Cada tipo de investimento previdenciário tem riscos diferentes:\n\n• Volatilidade: Variação do valor ao longo do tempo\n• Risco de perdimento: Chance de perder parte do capital\n• Tempo de exposição: Duração do risco ao longo da vida\n\nA previdência pública é garantida mas limitada. Bolsa rende mais mas com risco proporcional."} />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-muted-foreground border-b border-border">
                            <th className="text-left py-2">Estratégia</th>
                            <th className="text-center py-2">Volatilidade</th>
                            <th className="text-center py-2">Risco</th>
                            <th className="text-center py-2">Perdimento</th>
                            <th className="text-center py-2">Exposição</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allOptions.map(opt => (
                            <tr key={opt.name} className="border-b border-border/50">
                              <td className="py-2 text-foreground font-medium">{opt.name.length > 20 ? opt.name.slice(0, 20) + "…" : opt.name}</td>
                              <td className="py-2 text-center text-muted-foreground">{opt.risk.volatility}</td>
                              <td className={`py-2 text-center font-medium ${opt.risk.color}`}>{opt.risk.riskLevel}</td>
                              <td className="py-2 text-center text-muted-foreground">{opt.risk.lossRisk}</td>
                              <td className="py-2 text-center text-muted-foreground">{opt.risk.exposure}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Detailed cards per option */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-foreground">Detalhamento por Estratégia</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {allOptions.map(opt => (
                        <div key={opt.name} className="bg-card border border-border rounded-xl p-4 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                            <span className="text-xs font-semibold text-foreground">{opt.name}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-relaxed">{opt.desc}</p>
                          <div className="border-t border-border pt-2 space-y-1">
                            {opt.balance !== null && (
                              <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Patrimônio aos {form.target_retirement_age}</span>
                                <span className="text-foreground font-bold font-mono">{fmt(opt.balance)}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Renda mensal</span>
                              <span className="font-bold font-mono" style={{ color: opt.color }}>{fmt(opt.monthlyIncome)}</span>
                            </div>
                            {opt.type === "public" && (
                              <p className="text-[10px] text-muted-foreground italic">Benefício fixo calculado pela regra 60% + 2%/ano acima do mínimo.</p>
                            )}
                            {opt.type !== "public" && (
                              <p className="text-[10px] text-muted-foreground italic">Renda = patrimônio × 4% ÷ 12 (regra dos 4%).</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <DigaMais title="Entenda a comparação">
                    <p><strong>Por que comparar?</strong> A previdência pública (INSS/RPPS) é obrigatória, mas o benefício tem teto. A questão central é: onde investir o aporte <em>extra</em> — previdência privada ou mercado financeiro?</p>
                    <p><strong>Juros compostos:</strong> Todos os cenários usam capitalização mensal sobre o mesmo aporte de {fmt(form.private_pension_monthly_contrib_brl * (1 + form.employer_match_pct / 100))} ao longo de {projection.remainingYears} anos.</p>
                    <p><strong>Previdência Pública:</strong> Benefício calculado pela regra da EC 103/2019: 60% da média + 2% por ano acima de {form.gender === "F" ? 15 : 20} anos de contribuição (mulher/homem).</p>
                    <p><strong>Previdência Privada:</strong> PGBL/VGBL com taxa definida acima ({(simRate * 100).toFixed(1)}% a.a.). Vantagem fiscal no PGBL (dedução até 12% da renda bruta).</p>
                    <p><strong>Conservador (9% a.a.):</strong> 70% Renda Fixa (Tesouro IPCA+, CDBs) + 30% FIIs. Baixa volatilidade (5-8% a.a.).</p>
                    <p><strong>Moderado (12% a.a.):</strong> 50% RF + 50% RV. Diversificação Brasil + internacional. Vol 10-15%.</p>
                    <p><strong>Agressivo (16% a.a.):</strong> 20% RF + 80% RV. Ações growth, ETFs globais, 5-10% crypto. Vol 18-30%.</p>
                    <p><strong>Regra dos 4% (William Bengen, 1994):</strong> Retirar 4% ao ano do patrimônio garante 95%+ de chance de durar 30+ anos.</p>
                    <p><strong>⚠️ Importante:</strong> Retornos passados não garantem futuros. Não considera tributação sobre ganhos, inflação variável ou eventos extremos.</p>
                  </DigaMais>
                </>
              );
            })()}

            {/* Income comparison chart */}
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">Renda Mensal — Todos os Cenários</h3>
                <InfoTooltip tooltip="Compara a renda mensal de cada estratégia" details={"Cada barra mostra a renda mensal projetada na aposentadoria.\nA barra 'INSS + Melhor' combina o benefício público com o melhor investimento."} />
              </div>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={incomeCompare}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="tipo" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }} angle={-15} textAnchor="end" height={50} />
                    <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Bar dataKey="renda" fill="hsl(var(--module-pension))" radius={[4, 4, 0, 0]} name="Renda mensal" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Comparison evolution chart */}
            {comparisonChartData.length > 1 && (
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">Evolução Comparativa — Juros Compostos</h3>
                  <InfoTooltip tooltip="Evolução do patrimônio ao longo dos anos em cada cenário" details={"Mesmo aporte mensal, capitalizado mensalmente.\nNote como a diferença entre os perfis cresce exponencialmente — esse é o poder dos juros compostos ao longo de décadas."} />
                </div>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={comparisonChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="idade" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} label={{ value: "Idade", position: "insideBottom", offset: -5, fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Legend />
                      <Area type="monotone" dataKey="previdencia" stroke="hsl(var(--module-pension))" fill="hsl(var(--module-pension))" fillOpacity={0.15} name={`Prev. Privada (${(simRate * 100).toFixed(0)}%)`} />
                      <Area type="monotone" dataKey="conservador" stroke={STOCK_PROFILES[0].color} fill={STOCK_PROFILES[0].color} fillOpacity={0.1} name="Conservador (9%)" />
                      <Area type="monotone" dataKey="moderado" stroke={STOCK_PROFILES[1].color} fill={STOCK_PROFILES[1].color} fillOpacity={0.1} name="Moderado (12%)" />
                      <Area type="monotone" dataKey="agressivo" stroke={STOCK_PROFILES[2].color} fill={STOCK_PROFILES[2].color} fillOpacity={0.1} name="Agressivo (16%)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </TabsContent>

        </Tabs>
      )}
    </ModulePageLayout>
  );
};

const SimCard = ({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) => (
  <div className="bg-card border border-border rounded-xl p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={`text-xl font-bold ${color}`}>{value}</p>
    <p className="text-xs text-muted-foreground mt-1">{sub}</p>
  </div>
);

const ProfileSummary = ({ profile, onEdit }: { profile: PensionProfile; onEdit: () => void }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <h3 className="text-lg font-semibold text-foreground">Seu perfil</h3>
      <Button variant="outline" size="sm" onClick={onEdit}>Editar</Button>
    </div>
    <div className="bg-card border border-border rounded-xl p-4 space-y-2">
      {[
        ["Regime", REGIME_OPTIONS.find(r => r.value === profile.regime)?.label || profile.regime],
        ["Gênero", profile.gender === "M" ? "Masculino" : "Feminino"],
        ["Nascimento", profile.birth_date || "—"],
        ["Anos contribuição", String(profile.contribution_time_years)],
        ["Média salarial", fmt(Number(profile.average_contrib_brl))],
        ["Saldo privada", fmt(Number(profile.private_pension_balance_brl))],
        ["Aporte mensal", fmt(Number(profile.private_pension_monthly_contrib_brl))],
        ["Idade alvo", String(profile.target_retirement_age)],
      ].map(([l, v]) => (
        <div key={l} className="flex justify-between text-sm">
          <span className="text-muted-foreground">{l}</span>
          <span className="text-foreground font-medium">{v}</span>
        </div>
      ))}
    </div>
  </div>
);

export default Previdencias;
