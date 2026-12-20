import { Scale } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TreeDeciduous, FileText, MapPin, Clock, Search } from 'lucide-react';
import ModulePageLayout from '@/components/ModulePageLayout';
import { DecisionTree } from '@/components/legal/DecisionTree';
import { TemplateLibrary } from '@/components/legal/TemplateLibrary';
import { JecLocator } from '@/components/legal/JecLocator';
import { CaseTimeline } from '@/components/legal/CaseTimeline';
import { ConsultaProcessual } from '@/components/legal/ConsultaProcessual';
import { useLanguage } from '@/contexts/LanguageContext';
import { getSMLimits } from '@/lib/salario-minimo';

const LidesProcessos = () => {
  const { t } = useLanguage();
  const { sm, sm20, sm40 } = getSMLimits();

  return (
    <ModulePageLayout
      title={t('legal.title')}
      subtitle={t('legal.subtitle')}
      icon={Scale}
      colorClass="module-legal"
    >
      <div className="space-y-6">
        {/* Disclaimer */}
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20">
          <p className="text-sm text-destructive font-medium">
            ⚠️ {t('legal.mainDisclaimer').replace('{sm40}', sm40).replace('{sm20}', sm20).replace('{sm}', sm)}
          </p>
          <p className="text-xs text-destructive/80 mt-1">{t('legal.mainDisclaimerDetail')}</p>
        </div>

        <Tabs defaultValue="consulta" className="w-full">
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="consulta" className="gap-1 text-xs">
              <Search className="w-3 h-3" /> Consulta
            </TabsTrigger>
            <TabsTrigger value="tree" className="gap-1 text-xs">
              <TreeDeciduous className="w-3 h-3" /> {t('legal.tabTree')}
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-1 text-xs">
              <FileText className="w-3 h-3" /> {t('legal.tabTemplates')}
            </TabsTrigger>
            <TabsTrigger value="jec" className="gap-1 text-xs">
              <MapPin className="w-3 h-3" /> {t('legal.tabJecContatos')}
            </TabsTrigger>
            <TabsTrigger value="timeline" className="gap-1 text-xs">
              <Clock className="w-3 h-3" /> {t('legal.tabTimeline')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="consulta" className="mt-4">
            <ConsultaProcessual />
          </TabsContent>
          <TabsContent value="tree" className="mt-4">
            <DecisionTree />
          </TabsContent>
          <TabsContent value="templates" className="mt-4">
            <TemplateLibrary />
          </TabsContent>
          <TabsContent value="jec" className="mt-4">
            <JecLocator />
          </TabsContent>
          <TabsContent value="timeline" className="mt-4">
            <CaseTimeline />
          </TabsContent>
        </Tabs>
      </div>
    </ModulePageLayout>
  );
};

export default LidesProcessos;
