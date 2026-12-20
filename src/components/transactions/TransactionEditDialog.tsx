import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ArrowDownCircle, ArrowUpCircle, Sparkles, CalendarClock, EyeOff, Link2 } from "lucide-react";
import { useUpdateTransaction, useCreateTransaction } from "@/hooks/useTransactions";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import { useCategories } from "@/hooks/useCategories";
import { useFamilyMembers } from "@/hooks/useFamilyMembers";
import { useBillsChecklist } from "@/hooks/useBillsChecklist";
import { format } from "date-fns";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  transaction: any | null;
}

/**
 * Diálogo de edição de transações.
 * - Permite editar TODOS os campos (descrição, valor, tipo, data, conta,
 *   categoria, membro da família, notas).
 * - Se a transação for "projetada" (instância virtual de uma recorrência),
 *   ela é MATERIALIZADA: cria uma nova transação no mês daquela projeção
 *   sem alterar a recorrência base. As próximas projeções continuam normais.
 */
export default function TransactionEditDialog({ open, onOpenChange, transaction }: Props) {
  const update = useUpdateTransaction();
  const create = useCreateTransaction();
  const { data: accounts } = useBankAccounts();
  const { data: categories } = useCategories();
  const { data: members } = useFamilyMembers();
  const { data: bills } = useBillsChecklist();

  const isProjected = !!transaction?._projected;

  const [form, setForm] = useState({
    description: "",
    amount: "",
    type: "expense" as "income" | "expense",
    date: format(new Date(), "yyyy-MM-dd"),
    due_date: "",
    bank_account_id: "",
    category_id: "",
    member_id: "",
    notes: "",
    linked_bill_id: "",
    is_virtual: false,
  });

  useEffect(() => {
    if (transaction && open) {
      setForm({
        description: transaction.description || "",
        amount: String(transaction.amount ?? ""),
        type: transaction.type || "expense",
        date: transaction.date || format(new Date(), "yyyy-MM-dd"),
        due_date: transaction.due_date || "",
        bank_account_id: transaction.bank_account_id || "",
        category_id: transaction.category_id || "",
        member_id: transaction.member_id || "",
        notes: transaction.notes || "",
        linked_bill_id: transaction.linked_bill_id || "",
        is_virtual: !!transaction.is_virtual,
      });
    }
  }, [transaction, open]);

  const filteredCategories = (categories ?? []).filter(
    (c: any) => !c.type || c.type === "both" || c.type === form.type,
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transaction) return;
    try {
      const payload = {
        description: form.description,
        amount: parseFloat(form.amount || "0"),
        type: form.type,
        date: form.date,
        due_date: form.type === "expense" && form.due_date ? form.due_date : null,
        bank_account_id: form.bank_account_id || null,
        category_id: form.category_id || null,
        member_id: form.member_id || null,
        notes: form.notes || null,
        linked_bill_id: form.linked_bill_id || null,
        is_virtual: form.is_virtual,
      };

      if (isProjected) {
        // Materializa: cria uma transação NÃO recorrente no mês alvo.
        await create.mutateAsync({ ...payload, is_recurring: false, recurring_type: null });
        toast.success("Projeção materializada com sucesso");
      } else {
        await update.mutateAsync({ id: transaction.id, ...payload } as any);
        toast.success("Transação atualizada");
      }
      onOpenChange(false);
    } catch (err: any) {
      toast.error("Erro: " + (err?.message ?? "ao salvar"));
    }
  };

  const isPending = update.isPending || create.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isProjected && <Sparkles className="w-4 h-4 text-violet-400" />}
            {isProjected ? "Materializar projeção" : "Editar transação"}
          </DialogTitle>
        </DialogHeader>

        {isProjected && (
          <p className="text-xs text-muted-foreground bg-violet-500/10 border border-violet-500/30 rounded-md p-2">
            Você está editando uma <strong>projeção</strong> de recorrente. Ao salvar, será criada
            uma transação real neste mês. A recorrência base e os meses futuros continuam intactos.
          </p>
        )}

        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant={form.type === "income" ? "default" : "outline"}
              onClick={() => setForm({ ...form, type: "income" })} className="gap-1">
              <ArrowUpCircle className="w-4 h-4" /> Receita
            </Button>
            <Button type="button" variant={form.type === "expense" ? "default" : "outline"}
              onClick={() => setForm({ ...form, type: "expense" })} className="gap-1">
              <ArrowDownCircle className="w-4 h-4" /> Despesa
            </Button>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Descrição</Label>
            <Input required value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Valor</Label>
              <Input type="number" step="0.01" required value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{form.type === "expense" ? "Data de pagamento" : "Data"}</Label>
              <Input type="date" required value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
          </div>

          {form.type === "expense" && (
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1.5">
                <CalendarClock className="w-3 h-3 text-amber-500" />
                Data de vencimento <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input type="date" value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              <p className="text-[10px] text-muted-foreground">Se paga após o vencimento, fica marcada como vencida em vermelho.</p>
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-xs">Conta bancária</Label>
            <Select value={form.bank_account_id || "none"}
              onValueChange={(v) => setForm({ ...form, bank_account_id: v === "none" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— Nenhuma —</SelectItem>
                {(accounts ?? []).map((a: any) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}{a.bank_name ? ` · ${a.bank_name}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!isProjected && (
              <p className="text-[10px] text-muted-foreground">
                Trocar a conta ajusta automaticamente o saldo de ambas (origem reverte, destino aplica).
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Categoria</Label>
              <Select value={form.category_id || "none"}
                onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Nenhuma —</SelectItem>
                  {filteredCategories.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Membro da família</Label>
              <Select value={form.member_id || "none"}
                onValueChange={(v) => setForm({ ...form, member_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Nenhum —</SelectItem>
                  {(members ?? []).map((m: any) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Notas</Label>
            <Textarea value={form.notes} rows={2}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Observações opcionais" />
          </div>

          {form.type === "expense" && (
            <div className="rounded-lg border border-border p-3 space-y-3 bg-secondary/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <Label className="text-xs font-medium block">Despesa virtual (cartão)</Label>
                    <p className="text-[10px] text-muted-foreground">
                      Aparece no extrato mas <strong>não impacta o saldo</strong>. Use para despesas previstas no cartão.
                    </p>
                  </div>
                </div>
                <Switch checked={form.is_virtual} onCheckedChange={(v) => setForm({ ...form, is_virtual: v })} />
              </div>

              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1.5">
                  <Link2 className="w-3 h-3 text-cyan-400" /> Vincular ao Checklist (fatura)
                </Label>
                <Select
                  value={form.linked_bill_id || "none"}
                  onValueChange={(v) => setForm({ ...form, linked_bill_id: v === "none" ? "" : v })}
                >
                  <SelectTrigger><SelectValue placeholder="— Nenhum —" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Nenhum —</SelectItem>
                    {(bills ?? [])
                      .filter((b: any) => b.type === "expense" && (b.status === "pending" || b.status === "overdue"))
                      .map((b: any) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}{b.amount ? ` · ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(b.amount))}` : ""}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground">
                  Marque o item da fatura ao qual esta despesa pertence — evita contar duas vezes quando você quitar a fatura.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : (isProjected ? "Materializar" : "Salvar")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
