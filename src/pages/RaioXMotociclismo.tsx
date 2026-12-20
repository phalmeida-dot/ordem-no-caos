import { useState } from "react";
import { Bike, Search, Scale, Calculator, User } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ModulePageLayout from "@/components/ModulePageLayout";
import MotoFipeExplorer from "@/components/motociclismo/MotoFipeExplorer";
import MotoComparator from "@/components/motociclismo/MotoComparator";
import MotoCostCalculator from "@/components/motociclismo/MotoCostCalculator";
import MotoProfile from "@/components/motociclismo/MotoProfile";

interface CompareVehicle {
  brand: string; model: string; year: string | number;
  price: string; fuel: string; fipeCode?: string;
  brandCode?: string; modelCode?: string; yearCode?: string;
}

const RaioXMotociclismo = () => {
  const [compareVehicles, setCompareVehicles] = useState<CompareVehicle[]>([]);
  const [activeTab, setActiveTab] = useState("explorar");

  const handleAddToCompare = (v: CompareVehicle) => {
    if (compareVehicles.length >= 5) return;
    setCompareVehicles(prev => [...prev, v]);
    setActiveTab("comparar");
  };

  return (
    <ModulePageLayout
      title="Raio-X Motociclismo PRO"
      subtitle="FIPE Motos · Comparador IA · Custos · Reviews"
      icon={Bike}
      colorClass="primary"
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 mb-6">
          <TabsTrigger value="explorar" className="gap-1.5 text-xs">
            <Search className="w-3.5 h-3.5" /> Explorar
          </TabsTrigger>
          <TabsTrigger value="comparar" className="gap-1.5 text-xs">
            <Scale className="w-3.5 h-3.5" /> Comparar
            {compareVehicles.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {compareVehicles.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="custos" className="gap-1.5 text-xs">
            <Calculator className="w-3.5 h-3.5" /> Custos
          </TabsTrigger>
          <TabsTrigger value="perfil" className="gap-1.5 text-xs">
            <User className="w-3.5 h-3.5" /> Perfil
          </TabsTrigger>
        </TabsList>

        <TabsContent value="explorar">
          <MotoFipeExplorer onSelectVehicle={handleAddToCompare} />
        </TabsContent>
        <TabsContent value="comparar">
          <MotoComparator
            vehicles={compareVehicles}
            onRemove={(idx) => setCompareVehicles(prev => prev.filter((_, i) => i !== idx))}
            onClear={() => setCompareVehicles([])}
            onAddVehicle={handleAddToCompare}
          />
        </TabsContent>
        <TabsContent value="custos">
          <MotoCostCalculator />
        </TabsContent>
        <TabsContent value="perfil">
          <MotoProfile />
        </TabsContent>
      </Tabs>
    </ModulePageLayout>
  );
};

export default RaioXMotociclismo;
