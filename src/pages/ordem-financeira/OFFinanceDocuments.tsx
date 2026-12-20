import { useMemo, useState } from "react";
import { format, isBefore, parseISO, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  FileText, Upload, Trash2, Download, Eye, Pencil, AlertTriangle, Filter, Search,
  Car, Home, CreditCard, ScrollText, Receipt, Landmark, Package, FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  useFinanceDocuments, useUploadFinanceDocument, useUpdateFinanceDocument,
  useDeleteFinanceDocument, getFinanceDocumentSignedUrl,
  DOC_TYPE_LABEL, type FinanceDocType, type FinanceDocument,
} from "@/hooks/useFinanceDocuments";
import { useBillsChecklist } from "@/hooks/useBillsChecklist";

const fmt = (v: number | null | undefined) =>
  v == null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const ICONS: Record<FinanceDocType, any> = {
  boleto_carro: Car,
  boleto_imovel: Home,
  boleto_cartao: CreditCard,
  boleto_geral: Receipt,
  contrato: ScrollText,
  comprovante: FileCheck,
  fatura: Receipt,
  imposto: Landmark,
  outros: Package,
};

const COLORS: Record<FinanceDocType, string> = {
  boleto_carro: "text-sky-400 border-sky-500/40",
  boleto_imovel: "text-emerald-400 border-emerald-500/40",
  boleto_cartao: "text-amber-400 border-amber-500/40",
  boleto_geral: "text-violet-400 border-violet-500/40",
  contrato: "text-fuchsia-400 border-fuchsia-500/40",
  comprovante: "text-lime-400 border-lime-500/40",
  fatura: "text-orange-400 border-orange-500/40",
  imposto: "text-red-400 border-red-500/40",
  outros: "text-slate-400 border-slate-500/40",
};

const TYPE_ORDER: FinanceDocType[] = [
  "boleto_carro", "boleto_imovel", "boleto_cartao", "boleto_geral",
  "fatura", "imposto", "contrato", "comprovante", "outros",
];

interface Props {
  /** Modo compacto para usar como aba lateral */
  compact?: boolean;
}

export default function OFFinanceDocuments({ compact = false }: Props) {
  const { data: docs, isLoading } = useFinanceDocuments();
  const { data: bills } = useBillsChecklist();
  const upload = useUploadFinanceDocument();
  const update = useUpdateFinanceDocument();
  const remove = useDeleteFinanceDocument();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceDocument | null>(null);
  const [filterType, setFilterType] = useState<FinanceDocType | "all">("all");
  const [search, setSearch] = useState("");

  const today = startOfDay(new Date());

  const [form, setForm] = useState({
    title: "",
    doc_type: "boleto_geral" as FinanceDocType,
    description: "",
    due_date: "",
    amount: "",
    linked_bill_id: "",
    notes: "",
    file: null as File | null,
  });

  const resetForm = () => {
    setForm({
      title: "", doc_type: "boleto_geral", description: "", due_date: "",
      amount: "", linked_bill_id: "", notes: "", file: null,
    });
    setEditing(null);
  };

  const startEdit = (d: FinanceDocument) => {
    setEditing(d);
    setForm({
      title: d.title,
      doc_type: d.doc_type,
      description: d.description || "",
      due_date: d.due_date || "",
      amount: d.amount?.toString() || "",
      linked_bill_id: d.linked_bill_id || "",
      notes: d.notes || "",
      file: null,
    });
    setOpen(true);
  };

  const filtered = useMemo(() => {
    if (!docs) return [];
    return docs.filter((d) => {
      if (filterType !== "all" && d.doc_type !== filterType) return false;
      if (search && !`${d.title} ${d.description || ""} ${d.notes || ""}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [docs, filterType, search]);

  const grouped = useMemo(() => {
    const map = new Map<FinanceDocType, FinanceDocument[]>();
    for (const d of filtered) {
      const k = d.doc_type;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(d);
    }
    return TYPE_ORDER.filter((t) => map.has(t)).map((t) => ({ type: t, docs: map.get(t)! }));
  }, [filtered]);

  const totals = useMemo(() => {
    if (!docs) return { total: 0, pendentes: 0, vencidos: 0, valor: 0 };
    let pendentes = 0, vencidos = 0, valor = 0;
    for (const d of docs) {
      if (d.status !== "pago") {
        pendentes++;
        if (d.due_date && isBefore(parseISO(d.due_date), today)) vencidos++;
      }
      valor += Number(d.amount || 0);
    }
    return { total: docs.length, pendentes, vencidos, valor };
  }, [docs, today]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await update.mutateAsync({
          id: editing.id,
          title: form.title,
          doc_type: form.doc_type,
          description: form.description || null,
          due_date: form.due_date || null,
          amount: form.amount ? parseFloat(form.amount) : null,
          linked_bill_id: form.linked_bill_id || null,
          notes: form.notes || null,
        });
        toast.success("Documento atualizado");
      } else {
        if (!form.file) {
          toast.error("Selecione um arquivo PDF");
          return;
        }
        if (form.file.size > 20 * 1024 * 1024) {
          toast.error("Arquivo muito grande (máx 20MB)");
          return;
        }
        await upload.mutateAsync({
          file: form.file,
          title: form.title || form.file.name,
          doc_type: form.doc_type,
          description: form.description,
          due_date: form.due_date || null,
          amount: form.amount ? parseFloat(form.amount) : null,
          linked_bill_id: form.linked_bill_id || null,
          notes: form.notes,
        });
        toast.success("Documento enviado");
      }
      setOpen(false);
      resetForm();
    } catch (e: any) {
      toast.error("Erro: " + (e.message || "ao salvar"));
    }
  };

  const handleView = async (d: FinanceDocument) => {
    try {
      const url = await getFinanceDocumentSignedUrl(d.storage_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast.error("Erro ao abrir documento");
    }
  };

  const handleDownload = async (d: FinanceDocument) => {
    try {
      const url = await getFinanceDocumentSignedUrl(d.storage_path);
      const a = document.createElement("a");
      a.href = url;
      a.download = d.file_name || d.title;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      toast.error("Erro ao baixar");
    }
  };

  const handleDelete = async (d: FinanceDocument) => {
    if (!confirm(`Excluir "${d.title}"? O arquivo será removido permanentemente.`)) return;
    try {
      await remove.mutateAsync(d);
      toast.success("Documento excluído");
    } catch {
      toast.error("Erro ao excluir");
    }
  };

  const toggleStatus = async (d: FinanceDocument) => {
    const next = d.status === "pago" ? "pendente" : "pago";
    try {
      await update.mutateAsync({ id: d.id, status: next as any });
      toast.success(next === "pago" ? "Marcado como pago" : "Marcado como pendente");
    } catch {
      toast.error("Erro");
    }
  };

  const billOptions = (bills || []).filter((b) => b.status === "pending");

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      {/* Header */}
      <div className="flex items-center gap-1.5 mb-2 text-[10px] font-semibold text-foreground uppercase tracking-wide">
        <FileText className="w-3 h-3 text-primary" /> Documentos & Boletos
      </div>

      {/* Resumo compacto */}
      <div className="grid grid-cols-3 gap-1">
        <Card><CardContent className="p-1.5">
          <p className="text-[9px] text-muted-foreground leading-tight">Total</p>
          <p className="text-xs font-bold">{totals.total}</p>
        </CardContent></Card>
        <Card><CardContent className="p-1.5">
          <p className="text-[9px] text-muted-foreground leading-tight">Pendentes</p>
          <p className="text-xs font-bold text-amber-400">{totals.pendentes}</p>
        </CardContent></Card>
        <Card className={totals.vencidos > 0 ? "border-destructive/50" : ""}><CardContent className="p-1.5">
          <p className="text-[9px] text-muted-foreground leading-tight">Vencidos</p>
          <p className={`text-xs font-bold ${totals.vencidos > 0 ? "text-destructive" : ""}`}>{totals.vencidos}</p>
        </CardContent></Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-1.5">
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-7 px-2 text-[11px] w-full">
              <Upload className="w-3.5 h-3.5 mr-1" /> Enviar PDF
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar documento" : "Novo documento"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              {!editing && (
                <div className="space-y-1">
                  <Label className="text-xs">Arquivo PDF *</Label>
                  <Input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                    required
                  />
                  <p className="text-[10px] text-muted-foreground">Aceita PDF ou imagem (até 20MB)</p>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs">Título *</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex: IPVA 2026 — Civic"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Tipo *</Label>
                  <Select
                    value={form.doc_type}
                    onValueChange={(v) => setForm({ ...form, doc_type: v as FinanceDocType })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TYPE_ORDER.map((t) => (
                        <SelectItem key={t} value={t}>{DOC_TYPE_LABEL[t]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Vencimento</Label>
                  <Input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="opcional"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Vincular ao checklist</Label>
                  <Select
                    value={form.linked_bill_id || "__none__"}
                    onValueChange={(v) => setForm({ ...form, linked_bill_id: v === "__none__" ? "" : v })}
                  >
                    <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— Nenhum —</SelectItem>
                      {billOptions.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Descrição</Label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ex: Boleto Detran AM"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Notas internas</Label>
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Observações livres"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setOpen(false); resetForm(); }}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={upload.isPending || update.isPending}>
                  {editing ? "Salvar" : "Enviar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <div className="flex items-center gap-1">
          <div className="relative flex-1">
            <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar..."
              className="h-7 pl-6 text-[11px]"
            />
          </div>
          <Select value={filterType} onValueChange={(v) => setFilterType(v as any)}>
            <SelectTrigger className="h-7 w-[100px] text-[10px]"><Filter className="w-3 h-3" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              {TYPE_ORDER.map((t) => (
                <SelectItem key={t} value={t}>{DOC_TYPE_LABEL[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista agrupada */}
      {isLoading ? (
        <p className="text-center text-[11px] text-muted-foreground py-4">Carregando...</p>
      ) : grouped.length === 0 ? (
        <Card><CardContent className="p-4 text-center">
          <FileText className="w-6 h-6 mx-auto text-muted-foreground mb-1" />
          <p className="text-[11px] text-muted-foreground">
            {docs && docs.length === 0
              ? "Nenhum documento ainda. Comece enviando seu primeiro boleto."
              : "Nenhum documento corresponde ao filtro."}
          </p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {grouped.map(({ type, docs: list }) => {
            const Icon = ICONS[type];
            const colorCls = COLORS[type];
            return (
              <div key={type} className="space-y-1">
                <div className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide ${colorCls.split(" ")[0]}`}>
                  <Icon className="w-3 h-3" /> {DOC_TYPE_LABEL[type]}
                  <Badge variant="outline" className="text-[9px] py-0 ml-auto">{list.length}</Badge>
                </div>
                <div className="space-y-1">
                  {list.map((d) => {
                    const overdue =
                      d.status !== "pago" && d.due_date && isBefore(parseISO(d.due_date), today);
                    return (
                      <div
                        key={d.id}
                        className={`p-1.5 rounded-md border bg-card hover:bg-secondary/30 transition-colors border-l-4 ${
                          overdue ? "border-l-red-500 ring-1 ring-red-500/30 bg-red-500/5"
                          : d.status === "pago" ? "border-l-emerald-500/60 opacity-70"
                          : colorCls.split(" ")[1]
                        }`}
                      >
                        <div className="flex items-start gap-1.5">
                          <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${colorCls.split(" ")[0]}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`text-[11px] font-medium truncate ${overdue ? "text-red-400" : ""}`}>
                                {d.title}
                              </span>
                              {overdue && (
                                <Badge variant="outline" className="text-[8px] py-0 border-red-500/60 bg-red-500/15 text-red-400 gap-0.5">
                                  <AlertTriangle className="w-2 h-2" /> Vencido
                                </Badge>
                              )}
                              {d.status === "pago" && (
                                <Badge variant="outline" className="text-[8px] py-0 border-emerald-500/60 text-emerald-400">Pago</Badge>
                              )}
                              {d.linked_bill_id && (
                                <Badge variant="outline" className="text-[8px] py-0 border-primary/40 text-primary">vinc.</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[9px] text-muted-foreground mt-0.5">
                              {d.due_date && (
                                <span>Venc: {format(parseISO(d.due_date), "dd/MM/yy", { locale: ptBR })}</span>
                              )}
                              {d.amount != null && <span>{fmt(d.amount)}</span>}
                              {d.file_size && (
                                <span>{(d.file_size / 1024).toFixed(0)}KB</span>
                              )}
                            </div>
                            {d.description && (
                              <p className="text-[9px] text-muted-foreground truncate">{d.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 mt-1 justify-end">
                          <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => handleView(d)} title="Visualizar">
                            <Eye className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => handleDownload(d)} title="Baixar">
                            <Download className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => toggleStatus(d)} title="Marcar pago">
                            <FileCheck className={`w-3 h-3 ${d.status === "pago" ? "text-emerald-400" : ""}`} />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => startEdit(d)} title="Editar">
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-5 w-5 p-0 text-destructive" onClick={() => handleDelete(d)} title="Excluir">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
