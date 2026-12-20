import { useState } from "react";
import { Target, Plus, Trash2 } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal } from "@/hooks/useGoals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

const OFGoals = () => {
  const { data: goals } = useGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ name: "", target_amount: "", current_amount: "0", deadline: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createGoal.mutateAsync({ name: form.name, target_amount: parseFloat(form.target_amount), current_amount: parseFloat(form.current_amount || "0"), deadline: form.deadline || null, status: "active" });
      toast.success("Meta criada!");
      setIsOpen(false);
      setForm({ name: "", target_amount: "", current_amount: "0", deadline: "" });
    } catch { toast.error("Erro"); }
  };

  const active = goals?.filter((g: any) => g.status === "active") || [];
  const completed = goals?.filter((g: any) => g.status === "completed") || [];

  return (
    <ModulePageLayout title="Metas" subtitle="Objetivos financeiros" icon={Target} colorClass="module-finance">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Ativas</p><p className="text-lg font-bold text-primary">{active.length}</p></CardContent></Card>
          <Card className="bg-card border-border"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Concluídas</p><p className="text-lg font-bold text-green-500">{completed.length}</p></CardContent></Card>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild><Button className="w-full gap-1"><Plus className="w-4 h-4" />Nova Meta</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova Meta</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Nome</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="bg-secondary border-border" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-xs">Objetivo (R$)</Label><Input type="number" step="0.01" value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} required className="bg-secondary border-border" /></div>
                <div className="space-y-1"><Label className="text-xs">Atual (R$)</Label><Input type="number" step="0.01" value={form.current_amount} onChange={e => setForm({ ...form, current_amount: e.target.value })} className="bg-secondary border-border" /></div>
              </div>
              <div className="space-y-1"><Label className="text-xs">Prazo</Label><Input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} className="bg-secondary border-border" /></div>
              <Button type="submit" className="w-full" disabled={createGoal.isPending}>Criar</Button>
            </form>
          </DialogContent>
        </Dialog>

        {goals?.map((g: any) => {
          const pct = Number(g.target_amount) > 0 ? (Number(g.current_amount) / Number(g.target_amount)) * 100 : 0;
          return (
            <div key={g.id} className="p-3 bg-card border border-border rounded-xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-foreground">{g.name}</p>
                  <p className="text-xs text-muted-foreground">{fmt(Number(g.current_amount))} / {fmt(Number(g.target_amount))}</p>
                </div>
                <div className="flex gap-1">
                  {g.status === "active" && (
                    <Button variant="ghost" size="sm" onClick={async () => {
                      const val = prompt("Novo valor atual (R$):", String(g.current_amount));
                      if (val) { await updateGoal.mutateAsync({ id: g.id, current_amount: parseFloat(val) }); toast.success("Atualizado!"); }
                    }} className="text-xs">Atualizar</Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={async () => { if (confirm("Excluir?")) { await deleteGoal.mutateAsync(g.id); toast.success("Excluída"); } }}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                </div>
              </div>
              <Progress value={Math.min(pct, 100)} className="h-1.5" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{pct.toFixed(0)}%</span>
                <Badge variant={g.status === "completed" ? "default" : "outline"} className="text-xs py-0">{g.status === "completed" ? "Concluída" : "Ativa"}</Badge>
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageLayout>
  );
};

export default OFGoals;
