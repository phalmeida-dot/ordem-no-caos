import { useState, useEffect, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Wallet,
  BarChart3,
  TrendingUp,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  CheckSquare,
  Target,
  Scale,
  Car,
} from "lucide-react";
import ModulePageLayout, { EmbeddedModeContext } from "@/components/ModulePageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const OFProfile = lazy(() => import("./ordem-financeira/OFProfile"));
const OFDashboard = lazy(() => import("./ordem-financeira/OFDashboard"));
const OFTransactions = lazy(() => import("./ordem-financeira/OFTransactions"));
const OFBankAccounts = lazy(() => import("./ordem-financeira/OFBankAccounts"));
const OFBillsChecklist = lazy(() => import("./ordem-financeira/OFBillsChecklist"));
const OFInvestments = lazy(() => import("./ordem-financeira/OFInvestments"));
const OFDividends = lazy(() => import("./ordem-financeira/OFDividends"));
const OFPatrimony = lazy(() => import("./ordem-financeira/OFPatrimony"));
const OFInstallments = lazy(() => import("./ordem-financeira/OFInstallments"));
const OFGoals = lazy(() => import("./ordem-financeira/OFGoals"));
const OFCardInvoices = lazy(() => import("./ordem-financeira/OFCardInvoices"));
const OFInflacaoSentida = lazy(() => import("./ordem-financeira/OFInflacaoSentida"));
const OFFinanceDocuments = lazy(() => import("./ordem-financeira/OFFinanceDocuments"));
const OFDividendGoal = lazy(() => import("./ordem-financeira/OFDividendGoal"));
const OFReserveComparison = lazy(() => import("./ordem-financeira/OFReserveComparison"));
const OFPostPayoffSurplus = lazy(() => import("./ordem-financeira/OFPostPayoffSurplus"));
const ImpostoRenda = lazy(() => import("./ImpostoRenda"));

const Loader = () => (
  <div className="flex justify-center py-12">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const wrap = (node: React.ReactNode) => <Suspense fallback={<Loader />}>{node}</Suspense>;

// Abas unificadas — sempre visíveis
const groups = [
  { value: "dashboard", label: "Dashboard & Perfil", icon: BarChart3 },
  { value: "meta-dividendos", label: "Meta US$ 2.000/mês", icon: Target },
  { value: "reserva-usd", label: "Reserva BRL × USD", icon: Scale },
  { value: "folga-hrv", label: "Folga HR-V", icon: Car },
  { value: "contas-transacoes-checklist", label: "Contas & Transações", icon: Landmark },
  { value: "patrimonio-investimentos", label: "Patrimônio & Invest.", icon: TrendingUp },
  { value: "parcelamentos-faturas", label: "Parcelamentos & Faturas", icon: CreditCard },
  { value: "ir-inflacao", label: "IR & Inflação", icon: FileSpreadsheet },
];

const VALID_TABS = new Set(groups.map((g) => g.value));

// Sub-abas internas (estilo "pill toggle" enxuto, sem TabsList grande)
const SubTabs = ({ items, defaultValue }: { items: { value: string; label: string; node: React.ReactNode }[]; defaultValue: string }) => {
  const [active, setActive] = useState(defaultValue);
  return (
    <div className="space-y-3">
      <div className="inline-flex flex-wrap items-center gap-1 bg-secondary/40 p-1 rounded-lg border border-border/30">
        {items.map((it) => (
          <button
            key={it.value}
            type="button"
            onClick={() => setActive(it.value)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              active === it.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            }`}
          >
            {it.label}
          </button>
        ))}
      </div>
      {items.map((it) =>
        active === it.value ? <div key={it.value}>{it.node}</div> : null
      )}
    </div>
  );
};

const OrdemFinanceira = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") || "dashboard";
  const initialTab = VALID_TABS.has(tabParam) ? tabParam : "dashboard";
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && VALID_TABS.has(t) && t !== activeTab) {
      setActiveTab(t);
    }
  }, [searchParams, activeTab]);

  const handleTabChange = (next: string) => {
    setActiveTab(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next === "dashboard") {
      nextParams.delete("tab");
    } else {
      nextParams.set("tab", next);
    }
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <ModulePageLayout title="Ordem Financeira" subtitle="Patrimônio, Metas & Estratégia" icon={Wallet} colorClass="module-finance">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-secondary/50 p-1.5 rounded-xl">
          {groups.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs">
                <Icon className="w-3.5 h-3.5 shrink-0" /> {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <EmbeddedModeContext.Provider value={true}>
          <TabsContent value="dashboard">
            <SubTabs
              defaultValue="dashboard"
              items={[
                { value: "dashboard", label: "Dashboard", node: wrap(<OFDashboard />) },
                { value: "perfil", label: "Perfil", node: wrap(<OFProfile />) },
              ]}
            />
          </TabsContent>

          <TabsContent value="meta-dividendos">
            {wrap(<OFDividendGoal />)}
          </TabsContent>

          <TabsContent value="reserva-usd">
            {wrap(<OFReserveComparison />)}
          </TabsContent>

          <TabsContent value="folga-hrv">
            {wrap(<OFPostPayoffSurplus />)}
          </TabsContent>

          {/* Contas + Transações (sub-abas) com Checklist em coluna lateral à direita */}
          <TabsContent value="contas-transacoes-checklist">
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_240px] 2xl:grid-cols-[minmax(0,1fr)_280px] gap-3">
              <div className="min-w-0 overflow-hidden">
                <SubTabs
                  defaultValue="transacoes"
                  items={[
                    { value: "transacoes", label: "Transações", node: wrap(<OFTransactions />) },
                    { value: "contas", label: "Contas", node: wrap(<OFBankAccounts />) },
                    { value: "documentos", label: "Documentos", node: wrap(<OFFinanceDocuments />) },
                  ]}
                />
              </div>
              <aside className="min-w-0 xl:border-l xl:border-border/40 xl:pl-3">
                <div className="flex items-center gap-1.5 mb-2 text-[10px] font-semibold text-foreground uppercase tracking-wide">
                  <CheckSquare className="w-3 h-3 text-primary" /> Checklist de Contas
                </div>
                {wrap(<OFBillsChecklist compact />)}
              </aside>
            </div>
          </TabsContent>

          <TabsContent value="patrimonio-investimentos">
            <SubTabs
              defaultValue="patrimonio"
              items={[
                { value: "patrimonio", label: "Patrimônio", node: wrap(<OFPatrimony />) },
                { value: "investimentos", label: "Investimentos", node: wrap(<OFInvestments />) },
                { value: "dividendos", label: "Dividendos", node: wrap(<OFDividends />) },
                { value: "metas", label: "Metas", node: wrap(<OFGoals />) },
              ]}
            />
          </TabsContent>

          <TabsContent value="parcelamentos-faturas">
            <SubTabs
              defaultValue="parcelamentos"
              items={[
                { value: "parcelamentos", label: "Parcelamentos", node: wrap(<OFInstallments />) },
                { value: "faturas", label: "Faturas", node: wrap(<OFCardInvoices />) },
              ]}
            />
          </TabsContent>

          <TabsContent value="ir-inflacao">
            <SubTabs
              defaultValue="inflacao"
              items={[
                { value: "inflacao", label: "Inflação Sentida", node: wrap(<OFInflacaoSentida />) },
                { value: "ir", label: "Imposto de Renda", node: wrap(<ImpostoRenda />) },
              ]}
            />
          </TabsContent>
        </EmbeddedModeContext.Provider>
      </Tabs>
    </ModulePageLayout>
  );
};

export default OrdemFinanceira;
