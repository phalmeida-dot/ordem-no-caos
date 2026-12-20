import { useState } from "react";
import { MapPin, LayoutDashboard, UserCheck, Search, Monitor, Tv, Cpu, MessageCircle, Youtube } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import GroupedTabs from "@/components/GroupedTabs";
import ElecOnboarding from "@/components/eletronicos/ElecOnboarding";
import ElecDashboard from "@/components/eletronicos/ElecDashboard";
import ElecProfileAnalysis from "@/components/eletronicos/ElecProfileAnalysis";
import ElecSearch from "@/components/eletronicos/ElecSearch";
import ElecCategoryInfo from "@/components/eletronicos/ElecCategoryInfo";
import ElecCategoryElectro from "@/components/eletronicos/ElecCategoryElectro";
import ElecCategoryAppliances from "@/components/eletronicos/ElecCategoryAppliances";
import ElecAgent from "@/components/eletronicos/ElecAgent";
import ElecYouTubeReviews from "@/components/eletronicos/ElecYouTubeReviews";

const tabDefs = [
  { value: "location", label: "Localização", icon: MapPin, essential: true },
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard, essential: true },
  { value: "search", label: "Busca", icon: Search, essential: true },
  { value: "agent", label: "Agente IA", icon: MessageCircle, essential: true },
  { value: "profile", label: "Perfil & IA", icon: UserCheck, essential: false },
  { value: "informatica", label: "Informática", icon: Monitor, essential: false },
  { value: "eletronicos", label: "Eletrônicos", icon: Cpu, essential: false },
  { value: "eletrodomesticos", label: "Eletrodom.", icon: Tv, essential: false },
  { value: "reviews", label: "Reviews YT", icon: Youtube, essential: false },
];

const EletronicosInformatica = () => {
  const [activeTab, setActiveTab] = useState("location");

  return (
    <ModulePageLayout
      title="Eletrônicos, Eletrodomésticos & Informática PRO"
      subtitle="Hub Inteligente · IA · Mercado"
      icon={Monitor}
      colorClass="module-electronics"
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <GroupedTabs tabs={tabDefs} activeTab={activeTab} maxEssential={4} />

        <TabsContent value="location"><ElecOnboarding onComplete={() => setActiveTab("dashboard")} /></TabsContent>
        <TabsContent value="dashboard"><ElecDashboard /></TabsContent>
        <TabsContent value="profile"><ElecProfileAnalysis /></TabsContent>
        <TabsContent value="search"><ElecSearch /></TabsContent>
        <TabsContent value="informatica"><ElecCategoryInfo /></TabsContent>
        <TabsContent value="eletronicos"><ElecCategoryElectro /></TabsContent>
        <TabsContent value="eletrodomesticos"><ElecCategoryAppliances /></TabsContent>
        <TabsContent value="reviews"><ElecYouTubeReviews /></TabsContent>
        <TabsContent value="agent"><ElecAgent /></TabsContent>
      </Tabs>
    </ModulePageLayout>
  );
};

export default EletronicosInformatica;
