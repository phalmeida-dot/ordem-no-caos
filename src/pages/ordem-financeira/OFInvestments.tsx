import { useState } from "react";
import { TrendingUp, Plus, Trash2, Pencil } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { useInvestments, useCreateInvestment, useUpdateInvestment, useDeleteInvestment } from "@/hooks/useInvestments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { InfoTooltip } from "@/components/InfoTooltip";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const TYPES = ["Ação", "FII", "Renda Fixa", "CDB", "LCI", "LCA", "Tesouro Direto", "Fundo de Investimento", "Criptomoeda", "Outro"];

const OFInvestments = () => {
  const { data: investments, isLoading } = useInvestments();
  const createInv = useCreateInvestment();
  const updateInv = useUpdateInvestment();
  const deleteInv = useDeleteInvestment();
  const [isOpen, setIsOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", ticker: "", type: "", quantity: "", average_price: "", current_price: "", broker: "" });

  const resetForm = () => { setForm({ name: "", ticker: "", type: "", quantity: "", average_price: "", current_price: "", broker: "" }); setEditId(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { name: form.name, ticker: form.ticker || null, type: form.type, quantity: parseFloat(form.quantity), average_price: parseFloat(form.average_price), current_price: parseFloat(form.current_price), broker: form.broker || null, notes: null };
      if (editId) { await updateInv.mutateAsync({ id: editId, ...data }); toast.success("Atualizado!"); }
      else { await createInv.mutateAsync(data); toast.success("Adicionado!"); }
      setIsOpen(false); resetForm();
    } catch { toast.error("Erro"); }
  };

  const handleEdit = (inv: any) => {
    setForm({ name: inv.name, ticker: inv.ticker || "", type: inv.type, quantity: String(inv.quantity), average_price: String(inv.average_price), current_price: String(inv.current_price), broker: inv.broker || "" });
    setEditId(inv.id); setIsOpen(true);
  };

  const totals = investments?.reduce((a: any, i: any) => {
    const inv = Number(i.quantity) * Number(i.average_price);
    const cur = Number(i.quantity) * Number(i.current_price);
    return { invested: a.invested + inv, current: a.current + cur };
  }, { invested: 0, current: 0 }) || { invested: 0, current: 0 };
  const profit = totals.current - totals.invested;

  return (
    <ModulePageLayout title="4. Investimentos" subtitle="Carteira completa" icon={TrendingUp} colorClass="module-finance">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Investido</p><p className="text-sm font-bold text-foreground">{fmt(totals.invested)}</p></CardContent></Card>
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Atual</p><p className="text-sm font-bold text-foreground">{fmt(totals.current)}</p></CardContent></Card>
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Lucro</p><p className={`text-sm font-bold ${profit >= 0 ? "text-green-500" : "text-red-500"}`}>{fmt(profit)}</p></CardContent></Card>
        </div>

        <Dialog open={isOpen} onOpenChange={(o) => { setIsOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild><Button className="w-full gap-1"><Plus className="w-4 h-4" />{editId ? "Editar" : "Novo"} Investimento</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editId ? "Editar" : "Novo"} Investimento</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">Nome</Label>
                    <InfoTooltip tooltip="Nome do ativo, ex: Petrobras, Tesouro IPCA+ 2035" />
                  </div>
                  <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="bg-secondary border-border" placeholder="Ex: Petrobras" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">Ticker</Label>
                    <InfoTooltip tooltip="Código de negociação na bolsa. Ex: PETR4, VALE3, BTCUSD" />
                  </div>
                  <Input value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value.toUpperCase() })} placeholder="PETR4" className="bg-secondary border-border" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Label className="text-xs">Tipo</Label>
                  <InfoTooltip tooltip="Categoria do investimento: ação, FII, renda fixa, cripto etc" />
                </div>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}><SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">Qtd</Label>
                    <InfoTooltip tooltip="Quantidade de cotas/ações que você possui deste ativo" />
                  </div>
                  <Input type="number" step="0.000001" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} required className="bg-secondary border-border" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">PM (R$)</Label>
                    <InfoTooltip tooltip="Preço Médio de compra. É o valor médio que você pagou por cada cota/ação, considerando todas as suas compras." details="O Preço Médio (PM) é calculado dividindo o total investido pela quantidade de cotas.\n\nExemplo: se comprou 100 ações a R$20 e depois 100 a R$30, seu PM é R$25.\n\nDica: consulte seu extrato na corretora para obter o PM atualizado." />
                  </div>
                  <Input type="number" step="0.01" value={form.average_price} onChange={e => setForm({ ...form, average_price: e.target.value })} required className="bg-secondary border-border" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <Label className="text-xs">Atual (R$)</Label>
                    <InfoTooltip tooltip="Preço atual de mercado da cota/ação. Consulte sua corretora ou sites como Google Finance, StatusInvest." details="O preço atual é a cotação mais recente do ativo no mercado.\n\nPara ações: consulte B3, StatusInvest ou sua corretora.\nPara renda fixa: use o valor atualizado do título.\nPara cripto: consulte CoinGecko ou sua exchange.\n\nA diferença entre Atual e PM mostra seu lucro/prejuízo." />
                  </div>
                  <Input type="number" step="0.01" value={form.current_price} onChange={e => setForm({ ...form, current_price: e.target.value })} required className="bg-secondary border-border" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Label className="text-xs">Corretora</Label>
                  <InfoTooltip tooltip="Corretora onde o investimento está custodiado (opcional)" />
                </div>
                <Input value={form.broker} onChange={e => setForm({ ...form, broker: e.target.value })} placeholder="Ex: XP, Rico, Nubank" className="bg-secondary border-border" />
              </div>
              <Button type="submit" className="w-full">{editId ? "Atualizar" : "Salvar"}</Button>
            </form>
          </DialogContent>
        </Dialog>

        {investments?.map((inv: any) => {
          const invested = Number(inv.quantity) * Number(inv.average_price);
          const current = Number(inv.quantity) * Number(inv.current_price);
          const p = current - invested;
          return (
            <div key={inv.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><span className="text-sm font-medium text-foreground">{inv.name}</span>{inv.ticker && <Badge variant="outline" className="text-xs py-0">{inv.ticker}</Badge>}</div>
                <p className="text-xs text-muted-foreground">{inv.type} · {Number(inv.quantity).toLocaleString("pt-BR")} un · PM {fmt(Number(inv.average_price))}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-foreground">{fmt(current)}</p>
                <p className={`text-xs ${p >= 0 ? "text-green-500" : "text-red-500"}`}>{p >= 0 ? "+" : ""}{fmt(p)}</p>
              </div>
              <div className="flex gap-0.5">
                <Button variant="ghost" size="icon" onClick={() => handleEdit(inv)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="icon" onClick={async () => { if (confirm("Excluir?")) { await deleteInv.mutateAsync(inv.id); toast.success("Excluído"); } }}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageLayout>
  );
};

export default OFInvestments;
