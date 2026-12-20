import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download } from 'lucide-react';
import { Demand, STATUS_I18N_KEYS, fetchAllDemands } from '@/lib/demands-api';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#f59e0b', '#06b6d4', '#eab308', '#22c55e', '#ef4444'];

interface ReportsTabProps {
  t: (key: string) => string;
}

export const ReportsTab = ({ t }: ReportsTabProps) => {
  const [demands, setDemands] = useState<Demand[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllDemands().then(d => { setDemands(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const filtered = filterCategory === 'all' ? demands : demands.filter(d => d.category === filterCategory);

  const statusData = Object.entries(STATUS_I18N_KEYS).map(([key, i18nKey]) => ({
    name: t(i18nKey), value: filtered.filter(d => d.status === key).length, status: key,
  })).filter(d => d.value > 0);

  const monthlyData: Record<string, number> = {};
  filtered.forEach(d => {
    const month = format(new Date(d.created_at), 'MMM/yy', { locale: ptBR });
    monthlyData[month] = (monthlyData[month] || 0) + 1;
  });
  const monthlyChartData = Object.entries(monthlyData).map(([name, total]) => ({ name, total }));

  const exportCSV = () => {
    const headers = [t('tasks.titleField'), t('tasks.category'), t('tasks.status'), t('tasks.processNumber'), t('tasks.startDate'), t('tasks.endDate'), t('tasks.created_at')];
    const rows = filtered.map(d => [
      d.title, d.category === 'casa' ? t('tasks.home') : t('tasks.work'), t(STATUS_I18N_KEYS[d.status]),
      d.process_number || '', d.scheduled_start || '', d.scheduled_end || '',
      format(new Date(d.created_at), 'dd/MM/yyyy', { locale: ptBR }),
    ]);
    const csv = [headers, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  if (loading) return <div className="text-center py-8 text-muted-foreground">{t('tasks.loading')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{t('tasks.reportsTitle')}</h2>
        <div className="flex items-center gap-3">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('tasks.all')}</SelectItem>
              <SelectItem value="casa">{t('tasks.home')}</SelectItem>
              <SelectItem value="trabalho">{t('tasks.work')}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={exportCSV}><Download className="w-4 h-4 mr-1" /> {t('tasks.exportCsv')}</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold">{filtered.length}</p><p className="text-xs text-muted-foreground">{t('tasks.total')}</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-primary">{filtered.filter(d => d.status === 'concluido').length}</p><p className="text-xs text-muted-foreground">{t('tasks.completed')}</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-accent-foreground">{filtered.filter(d => d.status === 'em_andamento').length}</p><p className="text-xs text-muted-foreground">{t('tasks.inProgress')}</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-muted-foreground">{filtered.filter(d => d.status === 'planejamento').length}</p><p className="text-xs text-muted-foreground">{t('tasks.planning')}</p></CardContent></Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{t('tasks.byStatus')}</CardTitle></CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart><Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie><Tooltip /></PieChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-muted-foreground py-8">{t('tasks.noData')}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{t('tasks.byMonth')}</CardTitle></CardHeader>
          <CardContent>
            {monthlyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} />
                  <Tooltip /><Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-muted-foreground py-8">{t('tasks.noData')}</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
