import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Pencil, Trash2, Calendar, Hash, Eye, ArrowUp, ArrowDown, Flag } from 'lucide-react';
import { toast } from 'sonner';
import {
  Demand, DemandCategory, DemandPriority,
  STATUS_I18N_KEYS, STATUS_COLORS, PRIORITY_I18N_KEYS, PRIORITY_COLORS,
  fetchDemands, deleteDemand, searchDemands, updatePriorityOrders,
} from '@/lib/demands-api';
import { DemandForm } from './DemandForm';
import { TaskDetailDialog } from './TaskDetailDialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DemandListProps {
  category: DemandCategory;
  t: (key: string) => string;
}

export const DemandList = ({ category, t }: DemandListProps) => {
  const { user } = useAuth();
  const [demands, setDemands] = useState<Demand[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editDemand, setEditDemand] = useState<Demand | null>(null);
  const [detailDemand, setDetailDemand] = useState<Demand | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDemands = useCallback(async () => {
    setLoading(true);
    try {
      const data = search ? await searchDemands(search, category) : await fetchDemands(category);
      setDemands(statusFilter === 'all' ? data : data.filter(d => d.status === statusFilter));
    } catch { toast.error(t('tasks.errorLoading')); }
    setLoading(false);
  }, [category, search, statusFilter]);

  useEffect(() => { loadDemands(); }, [loadDemands]);

  const handleDelete = async (id: string) => {
    if (!confirm(t('tasks.confirmDelete'))) return;
    try { await deleteDemand(id); toast.success(t('tasks.deleted')); loadDemands(); } catch { toast.error(t('tasks.errorDeleting')); }
  };

  const movePriority = async (index: number, direction: 'up' | 'down') => {
    const newDemands = [...demands];
    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= newDemands.length) return;
    [newDemands[index], newDemands[swapIdx]] = [newDemands[swapIdx], newDemands[index]];
    const updates = newDemands.map((d, i) => ({ id: d.id, priority_order: i + 1 }));
    setDemands(newDemands);
    try {
      await updatePriorityOrders(updates);
    } catch { toast.error('Erro ao reordenar'); loadDemands(); }
  };

  const formatDate = (d: string | null) => d ? format(new Date(d), 'dd/MM/yyyy', { locale: ptBR }) : '—';

  const priorityIcon = (p: DemandPriority) => {
    if (p === 'alta') return <Flag className="w-3 h-3 text-destructive" />;
    if (p === 'baixa') return <Flag className="w-3 h-3 text-muted-foreground" />;
    return <Flag className="w-3 h-3 text-amber-500" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={t('tasks.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder={t('tasks.status')} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('tasks.allStatus')}</SelectItem>
            {Object.entries(STATUS_I18N_KEYS).map(([key, i18nKey]) => (<SelectItem key={key} value={key}>{t(i18nKey)}</SelectItem>))}
          </SelectContent>
        </Select>
        <Button onClick={() => { setEditDemand(null); setFormOpen(true); }}><Plus className="w-4 h-4 mr-1" /> {t('tasks.new')}</Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">{t('tasks.loading')}</div>
      ) : demands.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">{t('tasks.noDemands')}</p>
          <p className="text-sm mt-1">{t('tasks.noDemandsHint')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {demands.map((d, idx) => (
            <Card key={d.id} className="border-border/50 cursor-pointer hover:border-primary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono text-muted-foreground w-5 text-center">{idx + 1}</span>
                    <div className="flex flex-col gap-0.5">
                      <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => movePriority(idx, 'up')} disabled={idx === 0}>
                        <ArrowUp className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => movePriority(idx, 'down')} disabled={idx === demands.length - 1}>
                        <ArrowDown className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0" onClick={() => setDetailDemand(d)}>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[d.status]}`}>{t(STATUS_I18N_KEYS[d.status])}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${PRIORITY_COLORS[d.priority || 'media']}`}>
                        {priorityIcon(d.priority || 'media')} {t(PRIORITY_I18N_KEYS[d.priority || 'media'])}
                      </span>
                      {d.process_number && <span className="text-xs text-muted-foreground flex items-center gap-1"><Hash className="w-3 h-3" />{d.process_number}</span>}
                    </div>
                    <h3 className="font-medium truncate">{d.title}</h3>
                    {d.description && <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">{d.description}</p>}
                    {(d.scheduled_start || d.scheduled_end) && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" /> {formatDate(d.scheduled_start)} → {formatDate(d.scheduled_end)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => setDetailDemand(d)}><Eye className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => { setEditDemand(d); setFormOpen(true); }}><Pencil className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(d.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {formOpen && <DemandForm category={category} demand={editDemand} open={formOpen} onClose={() => setFormOpen(false)} onSaved={loadDemands} t={t} />}

      <TaskDetailDialog demand={detailDemand} open={!!detailDemand} onClose={() => setDetailDemand(null)} t={t} />
    </div>
  );
};
