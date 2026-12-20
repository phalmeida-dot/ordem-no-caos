import { useState } from "react";
import { CreditCard, Plus, Trash2, Check } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import ModulePageLayout from "@/components/ModulePageLayout";
import { useInstallments, useCreateInstallment, useUpdateInstallment, useDeleteInstallment, getInstallmentProgress } from "@/hooks/useInstallments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const METHODS = [
  { value: "credit_card", label: "Cartão de Crédito" },
  { value: "debit_card", label: "Cartão de Débito" },
  { value: "boleto", label: "Boleto" },
  { value: "pix", label: "PIX" },
  { value: "other", label: "Outro" },
];

const OFInstallments = () => {
  const { data: installments } = useInstallments();
  const createInst = useCreateInstallment();
  const updateInst = useUpdateInstallment();
  const deleteInst = useDeleteInstallment();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [form, setForm] = useState({ name: "", description: "", total_amount: "", installment_count: "", start_date: new Date().toISOString().split("T")[0], payment_method: "credit_card" });

  const filtered = installments?.filter((i: any) => filter === "all" || i.status === filter) || [];
  const active = installments?.filter((i: any) => i.status === "active") || [];
  const monthlyCommit = active.reduce((s: number, i: any) => s + Number(i.installment_amount), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(form.total_amount);
    const count = parseInt(form.installment_count);
    try {
      await createInst.mutateAsync({ name: form.name, description: form.description || null, total_amount: total, installment_count: count, installment_amount: total / count, start_date: form.start_date, payment_method: form.payment_method, status: "active" });
      toast.success("Parcelamento criado!");
      setIsOpen(false);
      setForm({ name: "", description: "", total_amount: "", installment_count: "", start_date: new Date().toISOString().split("T")[0], payment_method: "credit_card" });
    } catch { toast.error("Erro"); }
  };

  return (
    <ModulePageLayout title="Parcelamentos" subtitle="Compras parceladas" icon={CreditCard} colorClass="module-finance">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Ativos</p><p className="text-lg font-bold text-foreground">{active.length}</p></CardContent></Card>
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Compromisso/mês</p><p className="text-lg font-bold text-primary">{fmt(monthlyCommit)}</p></CardContent></Card>
        </div>

        <div className="flex gap-2">
          {(["all", "active", "completed"] as const).map(f => (
            <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => setFilter(f)}>
              {f === "all" ? "Todos" : f === "active" ? "Ativos" : "Concluídos"}
            </Button>
          ))}
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild><Button className="w-full gap-1"><Plus className="w-4 h-4" />Novo Parcelamento</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo Parcelamento</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Bem/Produto</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="bg-secondary border-border" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-xs">Valor Total</Label><Input type="number" step="0.01" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: e.target.value })} required className="bg-secondary border-border" /></div>
                <div className="space-y-1"><Label className="text-xs">Nº Parcelas</Label><Input type="number" min="1" value={form.installment_count} onChange={e => setForm({ ...form, installment_count: e.target.value })} required className="bg-secondary border-border" /></div>
              </div>
              {form.total_amount && form.installment_count && <p className="text-xs text-muted-foreground bg-secondary p-2 rounded-lg">Parcela: <span className="font-bold text-foreground">{fmt(parseFloat(form.total_amount) / parseInt(form.installment_count))}</span></p>}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-xs">Início</Label><Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} className="bg-secondary border-border" /></div>
                <div className="space-y-1"><Label className="text-xs">Pagamento</Label>
                  <Select value={form.payment_method} onValueChange={v => setForm({ ...form, payment_method: v })}>
                    <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
                    <SelectContent>{METHODS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={createInst.isPending}>Criar</Button>
            </form>
          </DialogContent>
        </Dialog>

        {filtered.map((inst: any) => {
          const p = getInstallmentProgress(inst);
          return (
            <div key={inst.id} className="p-3 bg-card border border-border rounded-xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-foreground">{inst.name}</p>
                  <p className="text-xs text-muted-foreground">{fmt(Number(inst.installment_amount))}/mês · {p.paidInstallments}/{inst.installment_count}x</p>
                </div>
                <div className="flex gap-1">
                  {inst.status === "active" && p.isCompleted && (
                    <Button variant="ghost" size="icon" onClick={async () => { await updateInst.mutateAsync({ id: inst.id, status: "completed" }); toast.success("Concluído!"); }}><Check className="w-3.5 h-3.5 text-green-500" /></Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={async () => { if (confirm("Excluir?")) { await deleteInst.mutateAsync(inst.id); toast.success("Excluído"); } }}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                </div>
              </div>
              <Progress value={p.progress} className="h-1.5" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Pago: {fmt(p.paidAmount)}</span>
                <Badge variant={inst.status === "completed" || p.isCompleted ? "default" : "outline"} className="text-xs py-0">
                  {inst.status === "completed" || p.isCompleted ? "Concluído" : "Ativo"}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageLayout>
  );
};

export default OFInstallments;
