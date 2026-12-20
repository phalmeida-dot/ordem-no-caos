import { useMemo, useState } from "react";
import { PiggyBank, TrendingUp, Wallet, Building, Plus, Trash2, Home } from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from "recharts";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useInvestments } from "@/hooks/useInvestments";
import { useDividends } from "@/hooks/useDividends";
import { useTransactions } from "@/hooks/useTransactions";
import { useAssets, useCreateAsset, useDeleteAsset, ASSET_TYPES } from "@/hooks/useAssets";
import { toast } from "sonner";

const COLORS = ["hsl(var(--module-finance))", "hsl(var(--module-tax))", "hsl(var(--module-liquidity))", "hsl(var(--module-pension))", "hsl(var(--module-acquisition))", "hsl(var(--module-reports))"];
const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

const OFPatrimony = () => {
  const { data: investments } = useInvestments();
  const { data: dividends } = useDividends();
  const { data: transactions } = useTransactions();
  const { data: assets } = useAssets();
  const createAsset = useCreateAsset();
  const deleteAsset = useDeleteAsset();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "", estimated_value_brl: "", purchase_value_brl: "", purchase_date: "", notes: "" });

  const invStats = useMemo(() => {
    if (!investments) return { invested: 0, current: 0, profit: 0 };
    const invested = investments.reduce((s: number, i: any) => s + Number(i.quantity) * Number(i.average_price), 0);
    const current = investments.reduce((s: number, i: any) => s + Number(i.quantity) * Number(i.current_price), 0);
    return { invested, current, profit: current - invested };
  }, [investments]);

  const totalDiv = useMemo(() => dividends?.reduce((s: number, d: any) => s + Number(d.amount), 0) || 0, [dividends]);

  const totalAssets = useMemo(() => assets?.reduce((s: number, a: any) => s + Number(a.estimated_value_brl), 0) || 0, [assets]);

  const totalPatrimony = invStats.current + totalAssets;

  const allocByType = useMemo(() => {
    const g: Record<string, number> = {};
    investments?.forEach((i: any) => { g[`Inv: ${i.type}`] = (g[`Inv: ${i.type}`] || 0) + Number(i.quantity) * Number(i.current_price); });
    assets?.forEach((a: any) => { g[a.type] = (g[a.type] || 0) + Number(a.estimated_value_brl); });
    return Object.entries(g).map(([name, value]) => ({ name, value })).filter(x => x.value > 0);
  }, [investments, assets]);

  const monthlyBalance = useMemo(() => {
    if (!transactions) return [];
    const now = new Date();
    const result = [];
    let running = 0;
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mt = transactions.filter((t: any) => { const td = new Date(t.date); return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear(); });
      const inc = mt.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0);
      const exp = mt.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0);
      running += inc - exp;
      result.push({ month: d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }), saldo: running });
    }
    return result;
  }, [transactions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAsset.mutateAsync({
        name: form.name, type: form.type,
        estimated_value_brl: parseFloat(form.estimated_value_brl),
        purchase_value_brl: form.purchase_value_brl ? parseFloat(form.purchase_value_brl) : 0,
        purchase_date: form.purchase_date || null,
        notes: form.notes || null,
      });
      toast.success("Bem cadastrado!");
      setIsOpen(false);
      setForm({ name: "", type: "", estimated_value_brl: "", purchase_value_brl: "", purchase_date: "", notes: "" });
    } catch { toast.error("Erro"); }
  };

  return (
    <ModulePageLayout title="6. Patrimônio" subtitle="Visão consolidada" icon={PiggyBank} colorClass="module-finance">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: PiggyBank, label: "Investimentos", val: fmt(invStats.current), color: "text-primary" },
            { icon: Home, label: "Bens", val: fmt(totalAssets), color: "text-primary" },
            { icon: TrendingUp, label: "Lucro Inv.", val: `${invStats.profit >= 0 ? "+" : ""}${fmt(invStats.profit)}`, color: invStats.profit >= 0 ? "text-green-500" : "text-red-500" },
            { icon: Building, label: "Patrimônio Total", val: fmt(totalPatrimony), color: "text-primary" },
          ].map(s => (
            <Card key={s.label} className="bg-card border-border">
              <CardContent className="p-3">
                <div className="flex items-center gap-1.5 mb-1"><s.icon className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-xs text-muted-foreground">{s.label}</span></div>
                <p className={`text-lg font-bold ${s.color}`}>{s.val}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Assets section */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-sm">Bens Patrimoniais</CardTitle>
              <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogTrigger asChild><Button size="sm" variant="outline"><Plus className="w-3.5 h-3.5 mr-1" />Novo Bem</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Cadastrar Bem</DialogTitle></DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="space-y-1"><Label className="text-xs">Nome</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Ex: Apartamento Centro" className="bg-secondary border-border" /></div>
                    <div className="space-y-1"><Label className="text-xs">Tipo</Label>
                      <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                        <SelectTrigger className="bg-secondary border-border"><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>{ASSET_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1"><Label className="text-xs">Valor estimado atual</Label><Input type="number" step="0.01" value={form.estimated_value_brl} onChange={e => setForm({ ...form, estimated_value_brl: e.target.value })} required className="bg-secondary border-border" /></div>
                      <div className="space-y-1"><Label className="text-xs">Valor de compra</Label><Input type="number" step="0.01" value={form.purchase_value_brl} onChange={e => setForm({ ...form, purchase_value_brl: e.target.value })} className="bg-secondary border-border" /></div>
                    </div>
                    <div className="space-y-1"><Label className="text-xs">Data de aquisição</Label><Input type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} className="bg-secondary border-border" /></div>
                    <div className="space-y-1"><Label className="text-xs">Observações</Label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="bg-secondary border-border" /></div>
                    <Button type="submit" className="w-full" disabled={createAsset.isPending}>Salvar</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {(!assets || assets.length === 0) ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum bem cadastrado. Adicione carros, casas, terrenos etc.</p>
            ) : assets.map((a: any) => {
              const valorizacao = a.purchase_value_brl > 0 ? Number(a.estimated_value_brl) - Number(a.purchase_value_brl) : 0;
              return (
                <div key={a.id} className="flex items-center gap-3 p-3 bg-secondary/30 border border-border rounded-xl">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{a.type}{a.purchase_date ? ` · ${new Date(a.purchase_date).toLocaleDateString("pt-BR")}` : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{fmt(Number(a.estimated_value_brl))}</p>
                    {valorizacao !== 0 && <p className={`text-xs ${valorizacao >= 0 ? "text-green-500" : "text-red-500"}`}>{valorizacao >= 0 ? "+" : ""}{fmt(valorizacao)}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={async () => { if (confirm("Excluir?")) { await deleteAsset.mutateAsync(a.id); toast.success("Excluído"); } }}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {allocByType.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Alocação por Tipo</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={allocByType} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {allocByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {monthlyBalance.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Evolução do Saldo (12 meses)</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyBalance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                    <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Area type="monotone" dataKey="saldo" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} name="Saldo" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ModulePageLayout>
  );
};

export default OFPatrimony;
