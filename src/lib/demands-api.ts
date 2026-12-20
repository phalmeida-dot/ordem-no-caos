import { supabase } from '@/integrations/supabase/client';

export type DemandStatus = 'planejamento' | 'desenvolvimento' | 'em_andamento' | 'pausado' | 'concluido' | 'cancelado';
export type DemandCategory = 'casa' | 'trabalho';
export type DemandPriority = 'alta' | 'media' | 'baixa';

export interface Demand {
  id: string;
  user_id: string;
  category: DemandCategory;
  title: string;
  description: string | null;
  process_number: string | null;
  status: DemandStatus;
  priority: DemandPriority;
  priority_order: number;
  scheduled_start: string | null;
  scheduled_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface DemandAttachment {
  id: string;
  demand_id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  created_at: string;
}

export interface ScratchNote {
  id: string;
  user_id: string;
  category: DemandCategory;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface ScratchAttachment {
  id: string;
  scratch_note_id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  created_at: string;
}

export const STATUS_I18N_KEYS: Record<DemandStatus, string> = {
  planejamento: 'status.planning',
  desenvolvimento: 'status.development',
  em_andamento: 'status.inProgress',
  pausado: 'status.paused',
  concluido: 'status.completed',
  cancelado: 'status.cancelled',
};

export const STATUS_LABELS: Record<DemandStatus, string> = {
  planejamento: 'Planejamento',
  desenvolvimento: 'Desenvolvimento',
  em_andamento: 'Em Andamento',
  pausado: 'Pausado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export const STATUS_COLORS: Record<DemandStatus, string> = {
  planejamento: 'bg-primary/10 text-primary',
  desenvolvimento: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  em_andamento: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  pausado: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  concluido: 'bg-muted text-muted-foreground',
  cancelado: 'bg-destructive/10 text-destructive',
};

export const PRIORITY_I18N_KEYS: Record<DemandPriority, string> = {
  alta: 'tasks.priorityHigh',
  media: 'tasks.priorityMedium',
  baixa: 'tasks.priorityLow',
};

export const PRIORITY_COLORS: Record<DemandPriority, string> = {
  alta: 'bg-destructive/10 text-destructive',
  media: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  baixa: 'bg-muted text-muted-foreground',
};

export const fetchDemands = async (category: DemandCategory) => {
  const { data, error } = await supabase
    .from('demands')
    .select('*')
    .eq('category', category)
    .order('priority_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Demand[];
};

export const fetchAllDemands = async () => {
  const { data, error } = await supabase.from('demands').select('*').order('priority_order', { ascending: true });
  if (error) throw error;
  return data as Demand[];
};

export const createDemand = async (demand: Omit<Demand, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase.from('demands').insert(demand).select().single();
  if (error) throw error;
  return data as Demand;
};

export const updateDemand = async (id: string, updates: Partial<Demand>) => {
  const { data, error } = await supabase.from('demands').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data as Demand;
};

export const deleteDemand = async (id: string) => {
  const { error } = await supabase.from('demands').delete().eq('id', id);
  if (error) throw error;
};

export const searchDemands = async (query: string, category?: DemandCategory) => {
  let q = supabase
    .from('demands')
    .select('*')
    .or(`title.ilike.%${query}%,description.ilike.%${query}%,process_number.ilike.%${query}%`);
  if (category) q = q.eq('category', category);
  const { data, error } = await q.order('priority_order', { ascending: true });
  if (error) throw error;
  return data as Demand[];
};

export const updatePriorityOrders = async (updates: { id: string; priority_order: number }[]) => {
  for (const u of updates) {
    const { error } = await supabase.from('demands').update({ priority_order: u.priority_order }).eq('id', u.id);
    if (error) throw error;
  }
};

export const fetchScratchNote = async (category: DemandCategory) => {
  const { data: existing } = await supabase
    .from('scratch_notes')
    .select('*')
    .eq('category', category)
    .maybeSingle();
  
  if (existing) return existing as ScratchNote;
  
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('Not authenticated');
  
  const { data, error } = await supabase
    .from('scratch_notes')
    .insert({ user_id: user.user.id, category, content: '' })
    .select()
    .single();
  if (error) throw error;
  return data as ScratchNote;
};

export const updateScratchNote = async (id: string, content: string) => {
  const { data, error } = await supabase.from('scratch_notes').update({ content }).eq('id', id).select().single();
  if (error) throw error;
  return data as ScratchNote;
};

export const fetchDemandAttachments = async (demandId: string) => {
  const { data, error } = await supabase
    .from('demand_attachments')
    .select('*')
    .eq('demand_id', demandId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as DemandAttachment[];
};

export const fetchScratchAttachments = async (scratchNoteId: string) => {
  const { data, error } = await supabase
    .from('scratch_attachments')
    .select('*')
    .eq('scratch_note_id', scratchNoteId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as ScratchAttachment[];
};

export const uploadFile = async (userId: string, file: File, folder: string) => {
  const path = `${userId}/${folder}/${Date.now()}_${file.name}`;
  const { error } = await supabase.storage.from('attachments').upload(path, file);
  if (error) throw error;
  return path;
};

export const deleteFile = async (path: string) => {
  const { error } = await supabase.storage.from('attachments').remove([path]);
  if (error) throw error;
};

export const addDemandAttachment = async (attachment: Omit<DemandAttachment, 'id' | 'created_at'>) => {
  const { data, error } = await supabase.from('demand_attachments').insert(attachment).select().single();
  if (error) throw error;
  return data as DemandAttachment;
};

export const deleteDemandAttachment = async (id: string, filePath: string) => {
  await deleteFile(filePath);
  const { error } = await supabase.from('demand_attachments').delete().eq('id', id);
  if (error) throw error;
};

export const addScratchAttachment = async (attachment: Omit<ScratchAttachment, 'id' | 'created_at'>) => {
  const { data, error } = await supabase.from('scratch_attachments').insert(attachment).select().single();
  if (error) throw error;
  return data as ScratchAttachment;
};

export const deleteScratchAttachment = async (id: string, filePath: string) => {
  await deleteFile(filePath);
  const { error } = await supabase.from('scratch_attachments').delete().eq('id', id);
  if (error) throw error;
};
