import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TIMELINE_CIVEL, TIMELINE_CRIMINAL } from '@/lib/legal-data';
import { useLanguage } from '@/contexts/LanguageContext';
import { Scale, AlertTriangle } from 'lucide-react';

export const CaseTimeline = () => {
  const { t } = useLanguage();

  const renderTimeline = (items: typeof TIMELINE_CIVEL) => (
    <div className="space-y-0">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-start gap-3 pb-6 last:pb-0">
          <div className="flex flex-col items-center">
            <div className={`w-3 h-3 rounded-full ${item.color} shrink-0`} />
            {idx < items.length - 1 && <div className="w-0.5 h-full bg-border mt-1 min-h-[24px]" />}
          </div>
          <div className="flex-1 -mt-1">
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-xs text-muted-foreground">{t('legal.day')} {item.days}</p>
          </div>
          <div className="text-right -mt-1">
            <div className="w-full bg-muted rounded-full h-2 w-24">
              <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${Math.min(100, (item.days / 120) * 100 + 10)}%` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('legal.timeline')}</CardTitle>
        <p className="text-xs text-muted-foreground">{t('legal.timelineDesc')}</p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="civel">
          <TabsList className="w-full">
            <TabsTrigger value="civel" className="flex-1 gap-1">
              <Scale className="w-3 h-3" /> {t('legal.civil')}
            </TabsTrigger>
            <TabsTrigger value="criminal" className="flex-1 gap-1">
              <AlertTriangle className="w-3 h-3" /> {t('legal.criminal')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="civel" className="mt-4">
            {renderTimeline(TIMELINE_CIVEL)}
            <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 text-xs text-emerald-600 dark:text-emerald-400">
              ✓ {t('legal.civilStats')}
            </div>
          </TabsContent>
          <TabsContent value="criminal" className="mt-4">
            {renderTimeline(TIMELINE_CRIMINAL)}
            <div className="mt-4 p-3 rounded-lg bg-amber-500/10 text-xs text-amber-600 dark:text-amber-400">
              ⚠️ {t('legal.criminalStats')}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
