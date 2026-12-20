import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import ModulePageLayout from '@/components/ModulePageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Home, Briefcase, BarChart3, ClipboardList, CalendarDays, List } from 'lucide-react';
import { ScratchPad } from '@/components/tasks/ScratchPad';
import { DemandList } from '@/components/tasks/DemandList';
import { ReportsTab } from '@/components/tasks/ReportsTab';
import { TaskCalendar } from '@/components/tasks/TaskCalendar';
import { Button } from '@/components/ui/button';
import { Demand, DemandCategory, fetchDemands } from '@/lib/demands-api';
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog';

const OrganizadorTarefas = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('casa');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [allDemands, setAllDemands] = useState<Demand[]>([]);
  const [detailDemand, setDetailDemand] = useState<Demand | null>(null);
  const [editDemand, setEditDemand] = useState<Demand | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadAllDemands = useCallback(async () => {
    try {
      const category = activeTab === 'casa' ? 'casa' : 'trabalho';
      const data = await fetchDemands(category as DemandCategory);
      setAllDemands(data);
    } catch {}
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'relatorios') loadAllDemands();
  }, [activeTab, loadAllDemands]);

  const handleTaskClick = (demand: Demand) => {
    setDetailDemand(demand);
  };

  return (
    <ModulePageLayout title={t("mod.tasks")} subtitle={t("mod.tasksDesc")} icon={ClipboardList} colorClass="primary">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="casa" className="gap-1.5"><Home className="w-4 h-4" /> {t('tasks.home')}</TabsTrigger>
            <TabsTrigger value="trabalho" className="gap-1.5"><Briefcase className="w-4 h-4" /> {t('tasks.work')}</TabsTrigger>
            <TabsTrigger value="relatorios" className="gap-1.5"><BarChart3 className="w-4 h-4" /> {t('tasks.reports')}</TabsTrigger>
          </TabsList>

          {activeTab !== 'relatorios' && (
            <div className="flex gap-1 border border-border rounded-lg p-0.5">
              <Button variant={viewMode === 'calendar' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('calendar')} className="gap-1 h-7">
                <CalendarDays className="w-3.5 h-3.5" /> {t('view.calendar')}
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="gap-1 h-7">
                <List className="w-3.5 h-3.5" /> {t('view.list')}
              </Button>
            </div>
          )}
        </div>

        {activeTab !== 'relatorios' && (
          <ScratchPad category={activeTab === 'casa' ? 'casa' : 'trabalho'} t={t} />
        )}

        <TabsContent value="casa" className="space-y-6">
          {viewMode === 'calendar' ? (
            <TaskCalendar demands={allDemands} t={t} onTaskClick={handleTaskClick} />
          ) : (
            <DemandList category="casa" t={t} />
          )}
        </TabsContent>
        <TabsContent value="trabalho" className="space-y-6">
          {viewMode === 'calendar' ? (
            <TaskCalendar demands={allDemands} t={t} onTaskClick={handleTaskClick} />
          ) : (
            <DemandList category="trabalho" t={t} />
          )}
        </TabsContent>
        <TabsContent value="relatorios">
          <ReportsTab t={t} />
        </TabsContent>
      </Tabs>

      <TaskDetailDialog demand={detailDemand} open={!!detailDemand} onClose={() => setDetailDemand(null)} t={t} />
    </ModulePageLayout>
  );
};

export default OrganizadorTarefas;
