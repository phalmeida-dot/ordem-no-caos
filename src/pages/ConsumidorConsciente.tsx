import { useState, lazy, Suspense } from "react";
import { ShoppingBasket, LayoutDashboard, Camera, Star, ShoppingCart, Clock, Scale } from "lucide-react";
import ModulePageLayout, { EmbeddedModeContext } from "@/components/ModulePageLayout";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import GroupedTabs from "@/components/GroupedTabs";

const ConsumidorDashboard = lazy(() => import("@/components/consumidor/ConsumidorDashboard"));
const NewAnalysis = lazy(() => import("@/components/consumidor/NewAnalysis"));
const AnalysisReview = lazy(() => import("@/components/consumidor/AnalysisReview"));
const ProductDetail = lazy(() => import("@/components/consumidor/ProductDetail"));
const FavoritesList = lazy(() => import("@/components/consumidor/FavoritesList"));
const ShoppingListView = lazy(() => import("@/components/consumidor/ShoppingListView"));
const AnalysisHistory = lazy(() => import("@/components/consumidor/AnalysisHistory"));
const ComparadorTab = lazy(() => import("@/components/consumidor/ComparadorTab"));

const tabs = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { value: "nova-avaliacao", label: "Nova Avaliação", icon: Camera },
  { value: "comparador", label: "Comparador", icon: Scale },
  { value: "favoritos", label: "Favoritos", icon: Star },
  { value: "lista-compras", label: "Lista de Compras", icon: ShoppingCart },
  { value: "historico", label: "Histórico", icon: Clock },
];

const Loader = () => (
  <div className="flex justify-center py-12">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const ConsumidorConsciente = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [reviewRunId, setReviewRunId] = useState<string | null>(null);
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

  const navigateTo = (tab: string) => setActiveTab(tab);
  const openReview = (runId: string) => { setReviewRunId(runId); setActiveTab("review"); };
  const openDetail = (productId: string) => { setDetailProductId(productId); setActiveTab("detail"); };

  return (
    <ModulePageLayout
      title="Consumidor Consciente"
      subtitle="Análise · Comparação · Economia"
      icon={ShoppingBasket}
      colorClass="primary"
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <GroupedTabs tabs={tabs} activeTab={activeTab} maxEssential={5} />
        <EmbeddedModeContext.Provider value={true}>
          <TabsContent value="dashboard">
            <Suspense fallback={<Loader />}>
              <ConsumidorDashboard
                onNewAnalysis={() => navigateTo("nova-avaliacao")}
                onOpenFavorites={() => navigateTo("favoritos")}
                onOpenShopping={() => navigateTo("lista-compras")}
                onOpenProduct={openDetail}
                onOpenAnalysis={openReview}
              />
            </Suspense>
          </TabsContent>
          <TabsContent value="nova-avaliacao">
            <Suspense fallback={<Loader />}>
              <NewAnalysis onAnalysisCreated={openReview} />
            </Suspense>
          </TabsContent>
          <TabsContent value="comparador">
            <Suspense fallback={<Loader />}>
              <ComparadorTab onOpenProduct={openDetail} />
            </Suspense>
          </TabsContent>
          <TabsContent value="review">
            <Suspense fallback={<Loader />}>
              <AnalysisReview
                runId={reviewRunId}
                onConfirmed={(productId) => openDetail(productId)}
                onBack={() => navigateTo("dashboard")}
              />
            </Suspense>
          </TabsContent>
          <TabsContent value="detail">
            <Suspense fallback={<Loader />}>
              <ProductDetail
                productId={detailProductId}
                onBack={() => navigateTo("dashboard")}
              />
            </Suspense>
          </TabsContent>
          <TabsContent value="favoritos">
            <Suspense fallback={<Loader />}>
              <FavoritesList onOpenProduct={openDetail} />
            </Suspense>
          </TabsContent>
          <TabsContent value="lista-compras">
            <Suspense fallback={<Loader />}>
              <ShoppingListView onOpenProduct={openDetail} />
            </Suspense>
          </TabsContent>
          <TabsContent value="historico">
            <Suspense fallback={<Loader />}>
              <AnalysisHistory onOpenAnalysis={openReview} onOpenProduct={openDetail} />
            </Suspense>
          </TabsContent>
        </EmbeddedModeContext.Provider>
      </Tabs>
    </ModulePageLayout>
  );
};

export default ConsumidorConsciente;
