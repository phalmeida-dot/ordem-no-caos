import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Save } from 'lucide-react';
import { toast } from 'sonner';
import { DemandCategory, ScratchNote, fetchScratchNote, updateScratchNote } from '@/lib/demands-api';

interface ScratchPadProps {
  category: DemandCategory;
  t: (key: string) => string;
}

export const ScratchPad = ({ category, t }: ScratchPadProps) => {
  const [note, setNote] = useState<ScratchNote | null>(null);
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    fetchScratchNote(category).then((n) => { setNote(n); setContent(n.content); }).catch(() => {});
  }, [category]);

  const handleSave = async () => {
    if (!note) return;
    setSaving(true);
    try { await updateScratchNote(note.id, content); setDirty(false); toast.success(t('tasks.saved')); }
    catch { toast.error(t('tasks.saveError')); }
    setSaving(false);
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> {t('tasks.scratchpad')}</CardTitle>
          <div className="flex items-center gap-2">
            {dirty && <span className="text-xs text-muted-foreground">{t('tasks.unsaved')}</span>}
            <Button size="sm" onClick={handleSave} disabled={saving || !dirty}><Save className="w-3 h-3 mr-1" />{saving ? t('tasks.saving') : t('tasks.save')}</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Textarea value={content} onChange={(e) => { setContent(e.target.value); setDirty(true); }} placeholder={t('tasks.scratchPlaceholder')} className="min-h-[120px] resize-y" />
      </CardContent>
    </Card>
  );
};
