import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Demand, DemandCategory, DemandStatus, DemandPriority,
  STATUS_I18N_KEYS, PRIORITY_I18N_KEYS, createDemand, updateDemand,
} from '@/lib/demands-api';

interface DemandFormProps {
  category: DemandCategory;
  demand?: Demand | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  t: (key: string) => string;
}

export const DemandForm = ({ category, demand, open, onClose, onSaved, t }: DemandFormProps) => {
  const { user } = useAuth();
  const [title, setTitle] = useState(demand?.title || '');
  const [description, setDescription] = useState(demand?.description || '');
  const [processNumber, setProcessNumber] = useState(demand?.process_number || '');
  const [status, setStatus] = useState<DemandStatus>(demand?.status || 'planejamento');
  const [priority, setPriority] = useState<DemandPriority>(demand?.priority || 'media');
  const [scheduledStart, setScheduledStart] = useState(demand?.scheduled_start || '');
  const [scheduledEnd, setScheduledEnd] = useState(demand?.scheduled_end || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      if (demand) {
        await updateDemand(demand.id, { title, description: description || null, process_number: processNumber || null, status, priority, scheduled_start: scheduledStart || null, scheduled_end: scheduledEnd || null });
        toast.success(t('tasks.updated'));
      } else {
        await createDemand({ user_id: user.id, category, title, description: description || null, process_number: processNumber || null, status, priority, priority_order: 0, scheduled_start: scheduledStart || null, scheduled_end: scheduledEnd || null });
        toast.success(t('tasks.created'));
      }
      onSaved(); onClose();
    } catch { toast.error(t('tasks.errorSaving')); }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{demand ? t('tasks.editDemand') : t('tasks.newDemand')}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2"><Label>{t('tasks.titleRequired')}</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder={t('tasks.titlePlaceholder')} /></div>
          <div className="space-y-2"><Label>{t('tasks.description')}</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('tasks.descPlaceholder')} rows={3} /></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2"><Label>{t('tasks.processNumber')}</Label><Input value={processNumber} onChange={(e) => setProcessNumber(e.target.value)} placeholder={t('tasks.processPlaceholder')} /></div>
            <div className="space-y-2"><Label>{t('tasks.status')}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as DemandStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(STATUS_I18N_KEYS).map(([key, i18nKey]) => (<SelectItem key={key} value={key}>{t(i18nKey)}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>{t('tasks.priority')}</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as DemandPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PRIORITY_I18N_KEYS).map(([key, i18nKey]) => (<SelectItem key={key} value={key}>{t(i18nKey)}</SelectItem>))}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>{t('tasks.startDate')}</Label><Input type="date" value={scheduledStart} onChange={(e) => setScheduledStart(e.target.value)} /></div>
            <div className="space-y-2"><Label>{t('tasks.endDate')}</Label><Input type="date" value={scheduledEnd} onChange={(e) => setScheduledEnd(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>{t('tasks.cancel')}</Button>
            <Button type="submit" disabled={saving}>{saving ? t('tasks.savingBtn') : t('tasks.saveBtn')}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
