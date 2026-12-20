import { useState, useMemo } from "react";
import { Wallet, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import ModulePageLayout from "@/components/ModulePageLayout";
import { useDividends, useCreateDividend, useDeleteDividend } from "@/hooks/useDividends";
import { useInvestments } from "@/hooks/useInvestments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const OFDividends = () => {
  const { data: dividends } = useDividends();
  const { data: investments, isLoading: invLoading } = useInvestments();
  const createDiv = useCreateDividend();
  const deleteDiv = useDeleteDividend();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ investment_id: "", amount: "", date: format(new Date(), "yyyy-MM-dd"), type: "dividend" });

  const stats = useMemo(() => {
    if (!dividends) return { monthly: 0, yearly: 0, total: 0 };
    const now = new Date();
    const total = dividends.reduce((s: number, d: any) => s + Number(d.amount), 0);
    const yearly = dividends.filter((d: any) => new Date(d.date).getFullYear() === now.getFullYear()).reduce((s: number, d: any) => s + Number(d.amount), 0);
    const monthly = dividends.filter((d: any) => { const dt = new Date(d.date); return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear(); }).reduce((s: number, d: any) => s + Number(d.amount), 0);
    return { monthly, yearly, total };
  }, [dividends]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.investment_id) { toast.error("Selecione um investimento"); return; }
    try {
      await createDiv.mutateAsync({ investment_id: form.investment_id, amount: parseFloat(form.amount), date: form.date, type: form.type });
      toast.success("Dividendo adicionado!");
      setIsOpen(false);
      setForm({ investment_id: "", amount: "", date: format(new Date(), "yyyy-MM-dd"), type: "dividend" });
    } catch { toast.error("Erro"); }
  };

  const hasInvestments = investments && investments.length > 0;

  return (
    <ModulePageLayout title="5. Dividendos" subtitle="Proventos recebidos" icon={Wallet} colorClass="module-finance">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {[{ l: "Mês", v: stats.monthly }, { l: "Ano", v: stats.yearly }, { l: "Total", v: stats.total }].map(s => (
            <Card key={s.l} className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">{s.l}</p><p className="text-sm font-bold text-primary">{fmt(s.v)}</p></CardContent></Card>
          ))}
        </div>

        {!hasInvestments && (
          <p className="text-sm text-muted-foreground text-center py-4 bg-secondary/50 rounded-lg">
            Cadastre investimentos primeiro para poder registrar dividendos.
          </p>
        )}

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild><Button className="w-full gap-1" disabled={!hasInvestments}><Plus className="w-4 h-4" />Novo Dividendo</Button></DialogTrigger>
          <DialogContent className="overflow-visible">
            <DialogHeader><DialogTitle>Novo Dividendo</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Investimento</Label>
                <Select value={form.investment_id} onValueChange={v => setForm({ ...form, investment_id: v })}>
                  <SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Selecione o investimento" /></SelectTrigger>
                  <SelectContent position="popper" className="z-[200] max-h-[300px]">
                    {invLoading ? (
                      <SelectItem value="_loading" disabled>Carregando...</SelectItem>
                    ) : investments && investments.length > 0 ? (
                      investments.map((i: any) => (
                        <SelectItem key={i.id} value={i.id}>{i.name} {i.ticker && `(${i.ticker})`}</SelectItem>
                      ))
                    ) : (
                      <SelectItem value="_empty" disabled>Nenhum investimento cadastrado</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-xs">Valor</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required className="bg-secondary border-border" /></div>
                <div className="space-y-1"><Label className="text-xs">Tipo</Label>
                  <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                    <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
                    <SelectContent position="popper" className="z-[200]"><SelectItem value="dividend">Dividendo</SelectItem><SelectItem value="JCP">JCP</SelectItem><SelectItem value="rendimento">Rendimento</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1"><Label className="text-xs">Data</Label><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="bg-secondary border-border" /></div>
              <Button type="submit" className="w-full" disabled={createDiv.isPending}>Salvar</Button>
            </form>
          </DialogContent>
        </Dialog>

        {dividends?.map((d: any) => (
          <div key={d.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{d.investments?.name || "—"} {d.investments?.ticker && <span className="text-muted-foreground">({d.investments.ticker})</span>}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{format(new Date(d.date), "dd/MM/yy", { locale: ptBR })}</span>
                <Badge variant="outline" className="text-xs py-0">{d.type}</Badge>
              </div>
            </div>
            <p className="text-sm font-bold text-green-500">+{fmt(Number(d.amount))}</p>
            <Button variant="ghost" size="icon" onClick={async () => { if (confirm("Excluir?")) { await deleteDiv.mutateAsync(d.id); toast.success("Excluído"); } }}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
          </div>
        ))}
      </div>
    </ModulePageLayout>
  );
};

export default OFDividends;
