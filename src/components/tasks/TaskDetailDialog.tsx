import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Eye, Download, Trash2, Paperclip, Link2, Flag, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  Demand, DemandAttachment, DemandPriority,
  STATUS_I18N_KEYS, STATUS_COLORS, PRIORITY_I18N_KEYS, PRIORITY_COLORS,
  uploadFile, addDemandAttachment, deleteDemandAttachment,
} from '@/lib/demands-api';
import { AttachmentViewer, getAttachmentIcon } from './AttachmentViewer';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TaskDetailDialogProps {
  demand: Demand | null;
  open: boolean;
  onClose: () => void;
  t: (key: string) => string;
}

export const TaskDetailDialog = ({ demand, open, onClose, t }: TaskDetailDialogProps) => {
  const { user } = useAuth();
  const [attachments, setAttachments] = useState<(DemandAttachment & { link_url?: string | null })[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [linkNameInput, setLinkNameInput] = useState('');
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [viewAttachment, setViewAttachment] = useState<(DemandAttachment & { link_url?: string | null }) | null>(null);

  const loadAttachments = async (demandId: string) => {
    try {
      const { data, error } = await supabase
        .from('demand_attachments')
        .select('*')
        .eq('demand_id', demandId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setAttachments((data || []) as any);
    } catch { setAttachments([]); }
  };

  useEffect(() => {
    if (open && demand) {
      setShowLinkForm(false);
      setLinkInput('');
      setLinkNameInput('');
      loadAttachments(demand.id);
    }
  }, [open, demand?.id]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !user || !demand) return;
    const file = e.target.files[0];
    if (file.size > 20 * 1024 * 1024) {
      toast.error(t('tasks.fileTooLarge'));
      return;
    }
    try {
      const path = await uploadFile(user.id, file, `demands/${demand.id}`);
      await addDemandAttachment({ demand_id: demand.id, user_id: user.id, file_name: file.name, file_path: path, file_type: file.type });
      await loadAttachments(demand.id);
      toast.success(t('tasks.fileAttached'));
    } catch { toast.error(t('tasks.fileError')); }
    e.target.value = '';
  };

  const handleAddLink = async () => {
    if (!linkInput.trim() || !user || !demand) return;
    let name = linkNameInput.trim();
    if (!name) {
      try { name = new URL(linkInput.trim()).hostname; } catch { name = linkInput.trim(); }
    }
    try {
      const { error } = await supabase.from('demand_attachments').insert({
        demand_id: demand.id,
        user_id: user.id,
        file_name: name,
        file_path: 'link',
        file_type: 'link/url',
        link_url: linkInput.trim(),
      } as any);
      if (error) throw error;
      await loadAttachments(demand.id);
      setLinkInput('');
      setLinkNameInput('');
      setShowLinkForm(false);
      toast.success(t('tasks.linkAdded'));
    } catch { toast.error(t('tasks.linkError')); }
  };

  const handleDeleteAttachment = async (att: DemandAttachment & { link_url?: string | null }) => {
    if (!demand) return;
    try {
      if (!att.link_url && att.file_path !== 'link') {
        await deleteDemandAttachment(att.id, att.file_path);
      } else {
        const { error } = await supabase.from('demand_attachments').delete().eq('id', att.id);
        if (error) throw error;
      }
      await loadAttachments(demand.id);
      toast.success(t('tasks.fileRemoved'));
    } catch { toast.error(t('tasks.fileRemoveError')); }
  };

  const handleDownload = async (att: DemandAttachment & { link_url?: string | null }) => {
    if (att.link_url) { window.open(att.link_url, '_blank'); return; }
    const { data } = await supabase.storage.from('attachments').createSignedUrl(att.file_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  const priorityIcon = (p: DemandPriority) => {
    if (p === 'alta') return <Flag className="w-3 h-3 text-destructive" />;
    if (p === 'baixa') return <Flag className="w-3 h-3 text-muted-foreground" />;
    return <Flag className="w-3 h-3 text-amber-500" />;
  };

  const formatDate = (d: string | null) => d ? format(new Date(d), 'dd/MM/yyyy', { locale: ptBR }) : '—';

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {demand && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[demand.status]}`}>{t(STATUS_I18N_KEYS[demand.status])}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${PRIORITY_COLORS[demand.priority || 'media']}`}>
                    {priorityIcon(demand.priority || 'media')} {t(PRIORITY_I18N_KEYS[demand.priority || 'media'])}
                  </span>
                  {demand.title}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {demand.process_number && <div><span className="text-muted-foreground">{t('tasks.processNumber')}:</span> {demand.process_number}</div>}
                  <div className="flex items-center gap-1"><Calendar className="w-3 h-3 text-muted-foreground" /><span className="text-muted-foreground">{t('tasks.startDate')}:</span> {formatDate(demand.scheduled_start)}</div>
                  <div className="flex items-center gap-1"><Calendar className="w-3 h-3 text-muted-foreground" /><span className="text-muted-foreground">{t('tasks.endDate')}:</span> {formatDate(demand.scheduled_end)}</div>
                  <div><span className="text-muted-foreground">{t('tasks.created_at')}:</span> {formatDate(demand.created_at)}</div>
                </div>
                {demand.description && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{t('tasks.description')}:</p>
                    <p className="text-sm whitespace-pre-wrap bg-muted/50 p-3 rounded-md">{demand.description}</p>
                  </div>
                )}

                {/* Attachments section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium">{t('tasks.attachments')}</p>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setShowLinkForm(!showLinkForm)} className="gap-1">
                        <Link2 className="w-3 h-3" /> {t('tasks.addLink')}
                      </Button>
                      <label className="cursor-pointer">
                        <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.doc,.docx,.txt,.md,.csv,.jpg,.jpeg,.png,.gif,.webp,.mp4,.mov,.avi,.webm,.zip,.rar" />
                        <Button variant="outline" size="sm" asChild><span><Paperclip className="w-3 h-3 mr-1" /> {t('tasks.attach')}</span></Button>
                      </label>
                    </div>
                  </div>

                  {showLinkForm && (
                    <div className="flex flex-col gap-2 p-3 rounded-lg bg-muted/50 mb-3">
                      <Input placeholder={t('tasks.linkUrlPlaceholder')} value={linkInput} onChange={(e) => setLinkInput(e.target.value)} type="url" />
                      <div className="flex gap-2">
                        <Input placeholder={t('tasks.linkNamePlaceholder')} value={linkNameInput} onChange={(e) => setLinkNameInput(e.target.value)} className="flex-1" />
                        <Button size="sm" onClick={handleAddLink} disabled={!linkInput.trim()}>
                          <Plus className="w-3 h-3 mr-1" /> {t('tasks.saveBtn')}
                        </Button>
                      </div>
                    </div>
                  )}

                  {attachments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('tasks.noAttachments')}</p>
                  ) : (
                    <div className="space-y-2">
                      {attachments.map((att) => (
                        <div key={att.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50 text-sm group">
                          <div className="flex items-center gap-2 truncate cursor-pointer flex-1 min-w-0" onClick={() => setViewAttachment(att)}>
                            {getAttachmentIcon(att)}
                            <div className="truncate">
                              <span className="truncate block">{att.file_name}</span>
                              {att.link_url && <span className="text-[10px] text-muted-foreground truncate block">{att.link_url}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button variant="ghost" size="sm" onClick={() => setViewAttachment(att)} title={t('tasks.preview')}><Eye className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDownload(att)}><Download className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteAttachment(att)} className="text-destructive"><Trash2 className="w-3 h-3" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {viewAttachment && (
        <AttachmentViewer attachment={viewAttachment} open={!!viewAttachment} onClose={() => setViewAttachment(null)} t={t} />
      )}
    </>
  );
};
