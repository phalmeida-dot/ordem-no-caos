import { useState } from "react";
import { Users, Award, BarChart3, TrendingUp, Info, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import ModulePageLayout from "@/components/ModulePageLayout";
import HouseholdWizard, { WizardData } from "@/components/HouseholdWizard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useHouseholdProfile, useUpsertHouseholdProfile } from "@/hooks/useHouseholdProfile";
import {
  useFamilyMembers,
  useCreateFamilyMember,
  useUpdateFamilyMember,
  useDeleteFamilyMember,
  useDeleteAllFamilyMembers,
} from "@/hooks/useFamilyMembers";
import { classifyONC, classifyIBGE, classifyFlavioAugusto, FA_ALL_LEVELS, ONC_ALL_LEVELS, IBGE_ALL_LEVELS } from "@/lib/wealth-classifications";
import { EMPLOYMENT_OPTIONS, COUNTRY_OPTIONS, type EmploymentType, type MainCountry } from "@/lib/household";
import { toast } from "sonner";

const fmt = (v: number, cur = "BRL") =>
  new Intl.NumberFormat(cur === "BRL" ? "pt-BR" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v);

const OFProfile = () => {
  const { data: profile, isLoading } = useHouseholdProfile();
  const { data: members } = useFamilyMembers();
  const upsert = useUpsertHouseholdProfile();
  const createMember = useCreateFamilyMember();
  const deleteAllMembers = useDeleteAllFamilyMembers();
  const updateMember = useUpdateFamilyMember();
  const deleteMember = useDeleteFamilyMember();
  const [editing, setEditing] = useState(false);
  const [showFADetails, setShowFADetails] = useState(false);
  const [showONCDetails, setShowONCDetails] = useState(false);
  const [showIBGEDetails, setShowIBGEDetails] = useState(false);

  // Edit member dialog
  const [editingMember, setEditingMember] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: "", relationship: "", employment_type: "CLT" as EmploymentType, country: "BR" as MainCountry, monthly_income_brl: 0 });

  const openEditMember = (m: any) => {
    setEditingMember(m);
    setEditForm({
      name: m.name,
      relationship: m.relationship || "",
      employment_type: (m.employment_type || "CLT") as EmploymentType,
      country: (m.country || "BR") as MainCountry,
      monthly_income_brl: Number(m.monthly_income_brl || 0),
    });
  };

  const saveEditMember = async () => {
    if (!editingMember) return;
    try {
      await updateMember.mutateAsync({
        id: editingMember.id,
        name: editForm.name.trim(),
        relationship: editForm.relationship || undefined,
        employment_type: editForm.employment_type,
        country: editForm.country,
        monthly_income_brl: editForm.monthly_income_brl,
      });
      toast.success("Membro atualizado!");
      setEditingMember(null);
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const handleDeleteMember = async (id: string) => {
    try {
      await deleteMember.mutateAsync(id);
      toast.success("Membro removido.");
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const handleSave = async (data: WizardData) => {
    try {
      const { members: membersList, ...profileData } = data;
      await upsert.mutateAsync(profileData);

      // Delete all existing members and re-create from wizard
      await deleteAllMembers.mutateAsync();

      if (membersList && membersList.length > 0) {
        for (const m of membersList) {
          if (m.name.trim()) {
            await createMember.mutateAsync({
              name: m.name.trim(),
              relationship: m.relationship || undefined,
              employment_type: m.employment_type,
              country: m.country,
              monthly_income_brl: m.monthly_income_brl,
            });
          }
        }
      }
      toast.success("Perfil atualizado!");
      setEditing(false);
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  if (isLoading) {
    return (
      <ModulePageLayout title="Perfil Familiar" subtitle="Dados & Classificação" icon={Users} colorClass="module-finance">
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </ModulePageLayout>
    );
  }

  if (!profile || editing) {
    return (
      <ModulePageLayout title="Perfil Familiar" subtitle="Dados & Classificação" icon={Users} colorClass="module-finance">
        <HouseholdWizard onComplete={handleSave} loading={upsert.isPending} />
        {profile && (
          <Button variant="outline" onClick={() => setEditing(false)} className="mt-4 w-full">Cancelar</Button>
        )}
      </ModulePageLayout>
    );
  }

  const familyTotalIncome = Number(profile.monthly_income_brl);
  const perCapitaIncome = familyTotalIncome / Math.max(profile.family_members_count, 1);

  const oncClass = classifyONC(familyTotalIncome, Number(profile.net_worth_brl));
  const ibgeClass = classifyIBGE(familyTotalIncome, profile.family_members_count);
  // FA uses PER CAPITA income (family income / members)
  const faClass = classifyFlavioAugusto(perCapitaIncome);

  return (
    <ModulePageLayout title="Perfil Familiar" subtitle="Dados & Classificação" icon={Users} colorClass="module-finance">
      <div className="space-y-4">
        {/* ONC Badge Hero */}
        <Card className="bg-card border-border overflow-hidden">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className={`rounded-t-xl bg-gradient-to-br ${oncClass.color} p-6 text-center text-white`}>
            <div className="flex items-center justify-center gap-2">
              <p className="text-xs uppercase tracking-widest opacity-80">Insígnia ONC</p>
              <button onClick={() => setShowONCDetails(!showONCDetails)} className="opacity-70 hover:opacity-100 transition-opacity">
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
            <h2 className="text-3xl font-extrabold mt-1">{oncClass.emoji} {oncClass.level}</h2>
            <p className="text-sm opacity-90 mt-1 capitalize">{oncClass.class}</p>
          </motion.div>
          {showONCDetails && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-4 space-y-1.5 border-t border-border">
              <p className="text-xs font-semibold text-foreground mb-2">Todas as Insígnias ONC (por patrimônio líquido)</p>
              {ONC_ALL_LEVELS.map((lvl) => {
                const isActive = lvl.level === oncClass.level;
                return (
                  <div key={lvl.level} className={`flex items-start gap-2 text-xs p-1.5 rounded ${isActive ? 'bg-primary/10 border border-primary/20' : ''}`}>
                    <span className="text-base min-w-[24px]">{lvl.emoji}</span>
                    <div className="flex-1">
                      <span className={`font-semibold ${isActive ? 'text-primary' : 'text-foreground'}`}>{lvl.level}</span>
                      <span className="text-muted-foreground ml-1 capitalize">({lvl.class})</span>
                      <p className="text-muted-foreground">{lvl.range}</p>
                      <p className="text-muted-foreground mt-0.5">{lvl.desc}</p>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </Card>

        {/* IBGE */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Classificação IBGE</CardTitle>
              <button onClick={() => setShowIBGEDetails(!showIBGEDetails)} className="text-muted-foreground hover:text-primary transition-colors">
                <Info className="w-4 h-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-2xl font-extrabold ${ibgeClass.color}`}>{ibgeClass.label}</p>
                <p className="text-xs text-muted-foreground">{ibgeClass.desc}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Per capita</p>
                <p className="text-sm font-bold text-foreground">
                  {fmt(familyTotalIncome / Math.max(profile.family_members_count, 1))}
                </p>
                <p className="text-xs text-muted-foreground">{ibgeClass.pct}</p>
              </div>
            </div>

            {showIBGEDetails && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-1.5 border-t border-border pt-3">
                <p className="text-xs font-semibold text-foreground mb-2">Todas as Classes IBGE (SM 2026 = R$ 1.583,67)</p>
                {IBGE_ALL_LEVELS.map((lvl) => {
                  const isActive = lvl.class === ibgeClass.class;
                  return (
                    <div key={lvl.class} className={`flex items-start gap-2 text-xs p-1.5 rounded ${isActive ? 'bg-primary/10 border border-primary/20' : ''}`}>
                      <span className={`font-mono font-bold min-w-[24px] ${lvl.color}`}>{lvl.class}</span>
                      <div className="flex-1">
                        <span className={`font-semibold ${isActive ? 'text-primary' : 'text-foreground'}`}>{lvl.label}</span>
                        <span className="text-muted-foreground ml-1">— {lvl.pct}</span>
                        <p className="text-muted-foreground mt-0.5">{lvl.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Influencers de Finanças — using INDIVIDUAL income */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" />12 Níveis — Influencers de Finanças</CardTitle>
              <button onClick={() => setShowFADetails(!showFADetails)} className="text-muted-foreground hover:text-primary transition-colors">
                <Info className="w-4 h-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className={`text-lg font-extrabold ${faClass.color}`}>{faClass.emoji} {faClass.label}</p>
                <p className="text-xs text-muted-foreground">{faClass.desc}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Renda per capita</p>
                <p className="text-sm font-bold text-foreground">{fmt(perCapitaIncome)}</p>
                <p className="text-[10px] text-muted-foreground">Familiar: {fmt(familyTotalIncome)} ÷ {profile.family_members_count}</p>
              </div>
            </div>

            {/* Pyramid */}
            <div className="space-y-1">
              {[...FA_ALL_LEVELS].reverse().map((lvl) => {
                const isActive = lvl.level === faClass.level;
                const width = `${Math.max(20, lvl.level * 8)}%`;
                return (
                  <div key={lvl.level} className="flex items-center gap-2">
                    <div className={`h-4 rounded-r-sm transition-all ${isActive ? 'bg-primary' : 'bg-secondary'}`} style={{ width }} />
                    <span className={`text-[10px] font-mono whitespace-nowrap ${isActive ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                      {lvl.level} {isActive ? `— ${lvl.name}` : ''}
                    </span>
                  </div>
                );
              })}
            </div>

            {showFADetails && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-1.5 border-t border-border pt-3">
                <p className="text-xs font-semibold text-foreground mb-2">Detalhamento dos 12 Níveis</p>
                {FA_ALL_LEVELS.map((lvl) => {
                  const isActive = lvl.level === faClass.level;
                  return (
                    <div key={lvl.level} className={`flex items-start gap-2 text-xs p-1.5 rounded ${isActive ? 'bg-primary/10 border border-primary/20' : ''}`}>
                      <span className={`font-mono font-bold min-w-[20px] ${lvl.color}`}>{lvl.level}</span>
                      <div className="flex-1">
                        <span className={`font-semibold ${isActive ? 'text-primary' : 'text-foreground'}`}>{lvl.name}</span>
                        <span className="text-muted-foreground ml-1">— {lvl.range}</span>
                        <p className="text-muted-foreground mt-0.5">{lvl.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Profile Summary */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Award className="w-4 h-4" />Resumo do Perfil</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <ProfileRow label="Membros da família" value={String(profile.family_members_count)} />
            <ProfileRow label="Vínculo" value={profile.employment_type} />
            <ProfileRow label="País principal" value={profile.main_country} />
            <ProfileRow label="Renda familiar (BRL)" value={fmt(familyTotalIncome)} />
            <ProfileRow label="Renda per capita (BRL)" value={fmt(perCapitaIncome)} />
            {Number(profile.monthly_income_usd) > 0 && <ProfileRow label="Renda mensal (USD)" value={fmt(Number(profile.monthly_income_usd), "USD")} />}
            <ProfileRow label="Patrimônio líquido (BRL)" value={fmt(Number(profile.net_worth_brl))} />
            {Number(profile.net_worth_usd) > 0 && <ProfileRow label="Patrimônio líquido (USD)" value={fmt(Number(profile.net_worth_usd), "USD")} />}
            <ProfileRow label="Regime tributário" value={profile.tax_regime_br || "—"} />
          </CardContent>
        </Card>

        {/* Family Members with edit/delete */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Users className="w-4 h-4" />Membros da Família</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {members && members.length > 0 ? (
              <div className="space-y-2">
                {members.map((m: any) => (
                  <div key={m.id} className="p-3 rounded-lg bg-secondary space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-foreground">{m.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground mr-1">{m.relationship || "titular"}</span>
                        <button onClick={() => openEditMember(m)} className="p-1 text-muted-foreground hover:text-primary transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDeleteMember(m.id)} className="p-1 text-muted-foreground hover:text-destructive transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span>{m.employment_type || "—"}</span>
                      <span>·</span>
                      <span>{m.country === "BR" ? "🇧🇷" : m.country === "US" ? "🇺🇸" : "🌎"} {m.country || "—"}</span>
                      <span>·</span>
                      <span>{fmt(Number(m.monthly_income_brl || 0))}/mês</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Nenhum membro cadastrado.</p>
            )}
          </CardContent>
        </Card>

        <Button onClick={() => setEditing(true)} variant="outline" className="w-full">
          Refazer cadastro completo
        </Button>
      </div>

      {/* Edit Member Dialog */}
      <Dialog open={!!editingMember} onOpenChange={(open) => !open && setEditingMember(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar membro</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Nome</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="bg-secondary border-border" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Relação</Label>
              <Input value={editForm.relationship} onChange={(e) => setEditForm({ ...editForm, relationship: e.target.value })} placeholder="titular, cônjuge, filho(a)..." className="bg-secondary border-border" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Ocupação</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {EMPLOYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setEditForm({ ...editForm, employment_type: opt.value })}
                    className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                      editForm.employment_type === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">País</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {COUNTRY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setEditForm({ ...editForm, country: opt.value })}
                    className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                      editForm.country === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Renda mensal (BRL)</Label>
              <Input type="number" value={editForm.monthly_income_brl || ""} onChange={(e) => setEditForm({ ...editForm, monthly_income_brl: Number(e.target.value) })} className="bg-secondary border-border" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingMember(null)}>Cancelar</Button>
            <Button onClick={saveEditMember} disabled={updateMember.isPending}>
              {updateMember.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ModulePageLayout>
  );
};

const ProfileRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-foreground">{value}</span>
  </div>
);

export default OFProfile;
