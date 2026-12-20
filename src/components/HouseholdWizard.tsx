import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Briefcase, Globe, DollarSign, Building, ChevronRight, ChevronLeft, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  EMPLOYMENT_OPTIONS,
  COUNTRY_OPTIONS,
  TAX_REGIME_BR_OPTIONS,
  type EmploymentType,
  type MainCountry,
  type TaxRegimeBR,
} from "@/lib/household";

export interface MemberData {
  name: string;
  relationship: string;
  employment_type: EmploymentType;
  country: MainCountry;
  monthly_income_brl: number;
}

export interface WizardData {
  family_members_count: number;
  employment_type: EmploymentType;
  main_country: MainCountry;
  monthly_income_brl: number;
  monthly_income_usd: number;
  net_worth_brl: number;
  net_worth_usd: number;
  tax_regime_br: TaxRegimeBR;
  tax_regime_us: string;
  members: MemberData[];
}

interface HouseholdWizardProps {
  onComplete: (data: WizardData) => void;
  loading?: boolean;
}

const STEPS = [
  { title: "Família", icon: Users },
  { title: "Membros", icon: UserPlus },
  { title: "País", icon: Globe },
  { title: "Patrimônio", icon: Building },
];

const HouseholdWizard = ({ onComplete, loading }: HouseholdWizardProps) => {
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(1);
  const [members, setMembers] = useState<MemberData[]>([
    { name: "", relationship: "titular", employment_type: "CLT", country: "BR", monthly_income_brl: 0 },
  ]);
  const [netWorthBrl, setNetWorthBrl] = useState(0);
  const [netWorthUsd, setNetWorthUsd] = useState(0);
  const [taxRegimeBr, setTaxRegimeBr] = useState<TaxRegimeBR>("simplificado");

  const syncMembersToCount = (newCount: number) => {
    setCount(newCount);
    setMembers((prev) => {
      if (newCount > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: newCount - prev.length }, () => ({
            name: "",
            relationship: "",
            employment_type: "CLT" as EmploymentType,
            country: "BR" as MainCountry,
            monthly_income_brl: 0,
          })),
        ];
      }
      return prev.slice(0, newCount);
    });
  };

  const updateMember = (i: number, field: keyof MemberData, value: any) => {
    setMembers((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  };

  const [memberPage, setMemberPage] = useState(0);

  const next = () => step < STEPS.length - 1 && setStep(step + 1);
  const prev = () => step > 0 && setStep(step - 1);
  const isLast = step === STEPS.length - 1;

  const handleSubmit = () => {
    if (isLast) {
      const totalIncomeBrl = members.reduce((s, m) => s + m.monthly_income_brl, 0);
      const mainCountry = members[0]?.country || "BR";
      onComplete({
        family_members_count: count,
        employment_type: members[0]?.employment_type || "CLT",
        main_country: mainCountry,
        monthly_income_brl: totalIncomeBrl,
        monthly_income_usd: 0,
        net_worth_brl: netWorthBrl,
        net_worth_usd: netWorthUsd,
        tax_regime_br: taxRegimeBr,
        tax_regime_us: "",
        members,
      });
    } else {
      if (step === 1 && memberPage < count - 1) {
        setMemberPage(memberPage + 1);
        return;
      }
      setMemberPage(0);
      next();
    }
  };

  const handlePrev = () => {
    if (step === 1 && memberPage > 0) {
      setMemberPage(memberPage - 1);
      return;
    }
    prev();
  };

  const currentMember = members[memberPage];

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Progress */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="flex items-center flex-1">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                  i <= step ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-1 transition-colors ${i < step ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${step}-${memberPage}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          {step === 0 && (
            <>
              <h3 className="text-xl font-semibold text-foreground">Quantos membros na família?</h3>
              <p className="text-sm text-muted-foreground">Inclua todos os dependentes financeiros (incluindo você).</p>
              <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => syncMembersToCount(Math.max(1, count - 1))}>-</Button>
                <span className="text-3xl font-bold text-primary w-12 text-center">{count}</span>
                <Button variant="outline" size="icon" onClick={() => syncMembersToCount(count + 1)}>+</Button>
              </div>
            </>
          )}

          {step === 1 && currentMember && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-foreground">
                  Membro {memberPage + 1} de {count}
                </h3>
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
                  {memberPage === 0 ? "Titular" : `Membro ${memberPage + 1}`}
                </span>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Nome</Label>
                <Input
                  value={currentMember.name}
                  onChange={(e) => updateMember(memberPage, "name", e.target.value)}
                  placeholder={memberPage === 0 ? "Seu nome" : "Nome do membro"}
                  className="bg-secondary border-border"
                />
              </div>

              {memberPage > 0 && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Relação</Label>
                  <Input
                    value={currentMember.relationship}
                    onChange={(e) => updateMember(memberPage, "relationship", e.target.value)}
                    placeholder="Cônjuge, filho(a), pai, mãe..."
                    className="bg-secondary border-border"
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Tipo de vínculo / ocupação</Label>
                <div className="grid grid-cols-2 gap-2">
                  {EMPLOYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => updateMember(memberPage, "employment_type", opt.value)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                        currentMember.employment_type === opt.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card text-foreground hover:border-muted-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">País de residência</Label>
                <div className="grid grid-cols-3 gap-2">
                  {COUNTRY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => updateMember(memberPage, "country", opt.value)}
                      className={`p-2.5 rounded-lg border text-xs font-medium transition-all ${
                        currentMember.country === opt.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card text-foreground hover:border-muted-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Renda mensal (BRL) — pode ser R$ 0</Label>
                <Input
                  type="number"
                  value={currentMember.monthly_income_brl || ""}
                  onChange={(e) => updateMember(memberPage, "monthly_income_brl", Number(e.target.value))}
                  placeholder="R$ 0"
                  className="bg-secondary border-border"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 className="text-xl font-semibold text-foreground">Regime tributário</h3>
              <p className="text-sm text-muted-foreground">Escolha o regime tributário principal da família.</p>
              <div className="grid grid-cols-2 gap-2">
                {TAX_REGIME_BR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTaxRegimeBr(opt.value)}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      taxRegimeBr === opt.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-foreground hover:border-muted-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h3 className="text-xl font-semibold text-foreground">Patrimônio líquido familiar</h3>
              <p className="text-sm text-muted-foreground">Ativos menos passivos (dívidas) de toda a família.</p>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Patrimônio (BRL)</Label>
                  <Input
                    type="number"
                    value={netWorthBrl || ""}
                    onChange={(e) => setNetWorthBrl(Number(e.target.value))}
                    placeholder="R$ 0"
                    className="bg-secondary border-border"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Patrimônio (USD) — opcional</Label>
                  <Input
                    type="number"
                    value={netWorthUsd || ""}
                    onChange={(e) => setNetWorthUsd(Number(e.target.value))}
                    placeholder="$ 0"
                    className="bg-secondary border-border"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="bg-secondary/50 border border-border rounded-lg p-3 space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Resumo</p>
                <p className="text-xs text-muted-foreground">
                  {count} membro(s) · Renda familiar total: R$ {members.reduce((s, m) => s + m.monthly_income_brl, 0).toLocaleString("pt-BR")}
                </p>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex justify-between mt-8">
        <Button variant="outline" onClick={handlePrev} disabled={step === 0 && memberPage === 0} className="gap-1">
          <ChevronLeft className="w-4 h-4" /> Voltar
        </Button>
        <Button onClick={handleSubmit} disabled={loading} className="gap-1">
          {loading ? "Salvando..." : isLast ? "Finalizar" : step === 1 && memberPage < count - 1 ? `Próximo membro` : "Próximo"}{" "}
          {!(isLast && loading) && <ChevronRight className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
};

export default HouseholdWizard;
