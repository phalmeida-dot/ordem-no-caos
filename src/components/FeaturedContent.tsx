import { useState, useEffect } from "react";
import { Video, Newspaper, ExternalLink, Plus, Trash2, Edit2, Save, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface FeaturedItem {
  id: string;
  type: "video" | "news";
  title: string;
  url: string;
  description: string | null;
  thumbnail_url: string | null;
  sort_order: number;
}

function getYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([^?&]+)/);
  return match ? match[1] : null;
}

export function FeaturedContent() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState<FeaturedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState<"video" | "news" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", url: "", description: "" });

  const fetchItems = async () => {
    const { data } = await supabase
      .from("featured_content")
      .select("*")
      .order("sort_order", { ascending: true });
    setItems((data || []) as FeaturedItem[]);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, []);

  const videos = items.filter(i => i.type === "video").slice(0, 3);
  const news = items.filter(i => i.type === "news").slice(0, 3);

  if (!loading && videos.length === 0 && news.length === 0 && !isAdmin) return null;

  const handleAdd = async () => {
    if (!adding || !form.title.trim() || !form.url.trim()) return;
    const count = items.filter(i => i.type === adding).length;
    if (count >= 3) { toast.error(`Máximo de 3 ${adding === "video" ? "vídeos" : "notícias"}.`); return; }
    const { error } = await supabase.from("featured_content").insert({
      type: adding,
      title: form.title.trim(),
      url: form.url.trim(),
      description: form.description.trim() || null,
      sort_order: count,
    });
    if (error) { toast.error("Erro: " + error.message); return; }
    toast.success("Adicionado!");
    setAdding(null);
    setForm({ title: "", url: "", description: "" });
    fetchItems();
  };

  const handleUpdate = async (id: string) => {
    const { error } = await supabase.from("featured_content").update({
      title: form.title.trim(),
      url: form.url.trim(),
      description: form.description.trim() || null,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) { toast.error("Erro: " + error.message); return; }
    toast.success("Atualizado!");
    setEditingId(null);
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("featured_content").delete().eq("id", id);
    if (error) { toast.error("Erro: " + error.message); return; }
    toast.success("Removido!");
    fetchItems();
  };

  const startEdit = (item: FeaturedItem) => {
    setEditingId(item.id);
    setForm({ title: item.title, url: item.url, description: item.description || "" });
  };

  const renderVideoCard = (item: FeaturedItem) => {
    const ytId = getYouTubeId(item.url);
    return (
      <motion.div key={item.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-lg overflow-hidden group">
        {editingId === item.id ? (
          <div className="p-2 space-y-1.5">
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Título" className="bg-secondary border-border text-[10px] h-7" />
            <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="URL" className="bg-secondary border-border text-[10px] h-7" />
            <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descrição" className="bg-secondary border-border text-[10px] h-7" />
            <div className="flex gap-1.5">
              <Button size="sm" onClick={() => handleUpdate(item.id)} className="flex-1 gap-1 text-[10px] h-6"><Save className="w-2.5 h-2.5" />Salvar</Button>
              <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="text-[10px] h-6"><X className="w-2.5 h-2.5" /></Button>
            </div>
          </div>
        ) : (
          <>
            {ytId ? (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
                <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt={item.title} className="w-full h-20 object-cover" />
              </a>
            ) : (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center h-20 bg-secondary">
                <Video className="w-6 h-6 text-muted-foreground" />
              </a>
            )}
            <div className="p-2">
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-[10px] font-medium text-foreground hover:text-primary transition-colors line-clamp-2 leading-tight">
                {item.title}
              </a>
              {item.description && <p className="text-[9px] text-muted-foreground mt-0.5 line-clamp-1">{item.description}</p>}
              {isAdmin && (
                <div className="flex gap-1 mt-1">
                  <button onClick={() => startEdit(item)} className="text-muted-foreground hover:text-primary p-0.5"><Edit2 className="w-2.5 h-2.5" /></button>
                  <button onClick={() => handleDelete(item.id)} className="text-muted-foreground hover:text-destructive p-0.5"><Trash2 className="w-2.5 h-2.5" /></button>
                </div>
              )}
            </div>
          </>
        )}
      </motion.div>
    );
  };

  const renderNewsCard = (item: FeaturedItem) => (
    <motion.a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer"
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2 p-2 bg-card border border-border rounded-lg hover:border-primary/40 transition-all group">
      <Newspaper className="w-3 h-3 text-primary mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        {editingId === item.id ? (
          <div className="space-y-1.5" onClick={e => e.preventDefault()}>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Título" className="bg-secondary border-border text-[10px] h-7" />
            <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="URL" className="bg-secondary border-border text-[10px] h-7" />
            <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descrição" className="bg-secondary border-border text-[10px] h-7" />
            <div className="flex gap-1.5">
              <Button size="sm" onClick={() => handleUpdate(item.id)} className="flex-1 gap-1 text-[10px] h-6"><Save className="w-2.5 h-2.5" />Salvar</Button>
              <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="text-[10px] h-6"><X className="w-2.5 h-2.5" /></Button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-tight">{item.title}</p>
            {item.description && <p className="text-[9px] text-muted-foreground mt-0.5 line-clamp-1">{item.description}</p>}
            <div className="flex items-center gap-1 mt-0.5">
              <ExternalLink className="w-2.5 h-2.5 text-muted-foreground" />
              <span className="text-[9px] text-muted-foreground">Ler mais</span>
            </div>
          </>
        )}
      </div>
      {isAdmin && editingId !== item.id && (
        <div className="flex gap-0.5 shrink-0" onClick={e => e.preventDefault()}>
          <button onClick={() => startEdit(item)} className="text-muted-foreground hover:text-primary p-0.5"><Edit2 className="w-2.5 h-2.5" /></button>
          <button onClick={() => handleDelete(item.id)} className="text-muted-foreground hover:text-destructive p-0.5"><Trash2 className="w-2.5 h-2.5" /></button>
        </div>
      )}
    </motion.a>
  );

  const renderAddForm = () => (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
      className="bg-card border border-border rounded-lg p-3 space-y-2">
      <h4 className="text-[10px] font-semibold text-foreground">
        Adicionar {adding === "video" ? "vídeo" : "notícia"}
      </h4>
      <div className="space-y-1.5">
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Título *</Label>
          <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Título" className="bg-secondary border-border text-[10px] h-7" />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">URL *</Label>
          <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder={adding === "video" ? "https://youtube.com/..." : "https://..."} className="bg-secondary border-border text-[10px] h-7" />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Descrição (opcional)</Label>
          <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Breve descrição" className="bg-secondary border-border text-[10px] h-7" />
        </div>
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" onClick={handleAdd} disabled={!form.title.trim() || !form.url.trim()} className="flex-1 text-[10px] h-6">Adicionar</Button>
        <Button size="sm" variant="outline" onClick={() => { setAdding(null); setForm({ title: "", url: "", description: "" }); }} className="text-[10px] h-6">Cancelar</Button>
      </div>
    </motion.div>
  );

  const hasVideos = videos.length > 0 || isAdmin;
  const hasNews = news.length > 0 || isAdmin;

  return (
    <section className="px-4 pb-4">
      <div className="max-w-3xl mx-auto">
        <Tabs defaultValue="" className="w-full">
          <TabsList className="w-full h-7 bg-secondary/50 p-0.5">
            {hasVideos && (
              <TabsTrigger value="videos" className="flex-1 gap-1 text-[10px] h-6 data-[state=active]:bg-card">
                <Video className="w-3 h-3" />
                Vídeos ({videos.length})
              </TabsTrigger>
            )}
            {hasNews && (
              <TabsTrigger value="news" className="flex-1 gap-1 text-[10px] h-6 data-[state=active]:bg-card">
                <Newspaper className="w-3 h-3" />
                Notícias ({news.length})
              </TabsTrigger>
            )}
          </TabsList>

          {hasVideos && (
            <TabsContent value="videos" className="mt-2 space-y-2">
              {isAdmin && videos.length < 3 && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => { setAdding("video"); setForm({ title: "", url: "", description: "" }); }} className="gap-1 text-[10px] h-6">
                    <Plus className="w-2.5 h-2.5" /> Adicionar
                  </Button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {videos.map(renderVideoCard)}
              </div>
              <AnimatePresence>{adding === "video" && renderAddForm()}</AnimatePresence>
            </TabsContent>
          )}

          {hasNews && (
            <TabsContent value="news" className="mt-2 space-y-2">
              {isAdmin && news.length < 3 && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => { setAdding("news"); setForm({ title: "", url: "", description: "" }); }} className="gap-1 text-[10px] h-6">
                    <Plus className="w-2.5 h-2.5" /> Adicionar
                  </Button>
                </div>
              )}
              <div className="space-y-1.5">
                {news.map(renderNewsCard)}
              </div>
              <AnimatePresence>{adding === "news" && renderAddForm()}</AnimatePresence>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </section>
  );
}
