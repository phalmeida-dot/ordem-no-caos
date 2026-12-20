import InflacaoSentidaTab from "@/components/InflacaoSentidaTab";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Flame } from "lucide-react";

const OFInflacaoSentida = () => (
  <ModulePageLayout title="Inflação Sentida" subtitle="Sua inflação real vs oficial" icon={Flame} colorClass="module-finance">
    <InflacaoSentidaTab />
  </ModulePageLayout>
);

export default OFInflacaoSentida;
