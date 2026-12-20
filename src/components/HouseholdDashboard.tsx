import { motion } from "framer-motion";
import { Award, Users, Briefcase, TrendingUp, Landmark, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type HouseholdProfile, BADGE_COLORS } from "@/lib/household";

interface HouseholdDashboardProps {
  profile: HouseholdProfile;
  onEdit: () => void;
}

const fmt = (val: number, currency: string) =>
  new Intl.NumberFormat(currency === "BRL" ? "pt-BR" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(val);

const HouseholdDashboard = ({ profile, onEdit }: HouseholdDashboardProps) => {
  const badgeGradient = BADGE_COLORS[profile.wealth_badge || ""] || "from-gray-400 to-gray-600";

  return (
    <div className="space-y-6">
      {/* Badge hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r ${badgeGradient} text-primary-foreground font-bold text-lg shadow-lg`}>
          <Award className="w-5 h-5" />
          {profile.wealth_badge}
        </div>
        <p className="mt-3 text-muted-foreground text-sm capitalize">{profile.wealth_class}</p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={Users}
          label="Integrantes"
          value={String(profile.family_members_count)}
        />
        <StatCard
          icon={Briefcase}
          label="Emprego"
          value={profile.employment_type}
        />
        <StatCard
          icon={TrendingUp}
          label="Renda mensal"
          value={
            profile.monthly_income_brl > 0
              ? fmt(profile.monthly_income_brl, "BRL")
              : fmt(profile.monthly_income_usd, "USD")
          }
        />
        <StatCard
          icon={Landmark}
          label="Patrimônio"
          value={
            profile.net_worth_brl > 0
              ? fmt(profile.net_worth_brl, "BRL")
              : fmt(profile.net_worth_usd, "USD")
          }
        />
      </div>

      {/* Details */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">País</span>
          <span className="text-foreground font-medium">{profile.main_country}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Regime tributário BR</span>
          <span className="text-foreground font-medium capitalize">{profile.tax_regime_br}</span>
        </div>
        {profile.tax_regime_us && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Regime tributário US</span>
            <span className="text-foreground font-medium">{profile.tax_regime_us}</span>
          </div>
        )}
        {profile.monthly_income_brl > 0 && profile.monthly_income_usd > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Renda USD</span>
            <span className="text-foreground font-medium">{fmt(profile.monthly_income_usd, "USD")}</span>
          </div>
        )}
        {profile.net_worth_brl > 0 && profile.net_worth_usd > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Patrimônio USD</span>
            <span className="text-foreground font-medium">{fmt(profile.net_worth_usd, "USD")}</span>
          </div>
        )}
      </div>

      <Button variant="outline" onClick={onEdit} className="w-full gap-2">
        <RefreshCw className="w-4 h-4" /> Atualizar dados
      </Button>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) => (
  <div className="bg-card border border-border rounded-xl p-4">
    <Icon className="w-4 h-4 text-muted-foreground mb-2" />
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-base font-semibold text-foreground truncate">{value}</p>
  </div>
);

export default HouseholdDashboard;
