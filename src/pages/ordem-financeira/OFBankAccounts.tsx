import { useState } from "react";
import { Plus, Landmark, Trash2, Pencil, Wallet, Copy, Key, ArrowLeftRight } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  useBankAccounts,
  useCreateBankAccount,
  useUpdateBankAccount,
  useDeleteBankAccount,
  type BankAccount,
} from "@/hooks/useBankAccounts";
import TransferDialog from "@/components/transactions/TransferDialog";
import TransferHistory from "@/components/transactions/TransferHistory";

const ACCOUNT_TYPES = [
  { value: "checking", label: "Conta Corrente" },
  { value: "savings", label: "Poupança" },
  { value: "salary", label: "Conta Salário" },
  { value: "investment", label: "Investimento" },
  { value: "digital", label: "Carteira Digital" },
  { value: "cash", label: "Dinheiro em espécie" },
  { value: "other", label: "Outro" },
];

const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#6366f1"];
const fmt = (v: number, c = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: c }).format(v);

const PIX_KEY_TYPES = [
  { value: "none", label: "Sem chave PIX" },
  { value: "cpf", label: "CPF" },
  { value: "cnpj", label: "CNPJ" },
  { value: "phone", label: "Telefone" },
  { value: "email", label: "E-mail" },
  { value: "random", label: "Chave aleatória" },
];

const PIX_LABEL: Record<string, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  phone: "Telefone",
  email: "E-mail",
  random: "Aleatória",
};

const empty = {
  name: "",
  bank_name: "",
  account_type: "checking",
  agency: "",
  account_number: "",
  initial_balance: "0",
  current_balance: "0",
  currency: "BRL",
  active: true,
  color: COLORS[0],
  notes: "",
  pix_key_type: "none",
  pix_key: "",
};

export default function OFBankAccounts() {
  const { data: accounts, isLoading } = useBankAccounts();
  const createA = useCreateBankAccount();
  const updateA = useUpdateBankAccount();
  const deleteA = useDeleteBankAccount();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [form, setForm] = useState(empty);

  const total = (accounts || [])
    .filter((a) => a.active && a.currency === "BRL")
    .reduce((s, a) => s + Number(a.current_balance || 0), 0);

  const startNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const startEdit = (a: BankAccount) => {
    setEditing(a);
    setForm({
      name: a.name,
      bank_name: a.bank_name || "",
      account_type: a.account_type,
      agency: a.agency || "",
      account_number: a.account_number || "",
      initial_balance: String(a.initial_balance ?? 0),
      current_balance: String(a.current_balance ?? 0),
      currency: a.currency || "BRL",
      active: a.active,
      color: a.color || COLORS[0],
      notes: a.notes || "",
      pix_key_type: a.pix_key_type || "none",
      pix_key: a.pix_key || "",
    });
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        name: form.name,
        bank_name: form.bank_name || null,
        account_type: form.account_type,
        agency: form.agency || null,
        account_number: form.account_number || null,
        initial_balance: parseFloat(form.initial_balance || "0"),
        current_balance: parseFloat(form.current_balance || form.initial_balance || "0"),
        currency: form.currency,
        active: form.active,
        color: form.color,
        notes: form.notes || null,
        pix_key_type: form.pix_key_type === "none" ? null : form.pix_key_type,
        pix_key: form.pix_key_type === "none" ? null : (form.pix_key || null),
      };
      if (editing) {
        await updateA.mutateAsync({ id: editing.id, ...payload });
        toast.success("Conta atualizada");
      } else {
        await createA.mutateAsync(payload);
        toast.success("Conta cadastrada");
      }
      setOpen(false);
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir esta conta? As transações vinculadas não serão apagadas.")) return;
    try {
      await deleteA.mutateAsync(id);
      toast.success("Conta excluída");
    } catch {
      toast.error("Erro ao excluir");
    }
  };

  return (
    <ModulePageLayout
      title="Contas Bancárias"
      subtitle="Centralize seus saldos e movimentações"
      icon={Landmark}
      colorClass="module-finance"
    >
      <div className="space-y-4">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/30">
          <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Saldo total (BRL)</p>
                <p className="text-2xl font-extrabold text-foreground">{fmt(total)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <TransferDialog
                trigger={
                  <Button variant="outline" className="gap-1">
                    <ArrowLeftRight className="w-4 h-4" /> Nova transferência
                  </Button>
                }
              />
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={startNew} className="gap-1">
                    <Plus className="w-4 h-4" /> Nova conta
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{editing ? "Editar conta" : "Nova conta bancária"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1 col-span-2">
                      <Label className="text-xs">Apelido *</Label>
                      <Input
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Ex: Nubank Principal"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Banco</Label>
                      <Input
                        value={form.bank_name}
                        onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                        placeholder="Ex: Nubank, Itaú"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tipo</Label>
                      <Select
                        value={form.account_type}
                        onValueChange={(v) => setForm({ ...form, account_type: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACCOUNT_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Agência</Label>
                      <Input
                        value={form.agency}
                        onChange={(e) => setForm({ ...form, agency: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Conta</Label>
                      <Input
                        value={form.account_number}
                        onChange={(e) => setForm({ ...form, account_number: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Saldo inicial</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={form.initial_balance}
                        onChange={(e) => setForm({ ...form, initial_balance: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Saldo atual</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={form.current_balance}
                        onChange={(e) => setForm({ ...form, current_balance: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Moeda</Label>
                      <Select
                        value={form.currency}
                        onValueChange={(v) => setForm({ ...form, currency: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BRL">Real (BRL)</SelectItem>
                          <SelectItem value="USD">Dólar (USD)</SelectItem>
                          <SelectItem value="EUR">Euro (EUR)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1 flex items-end">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={form.active}
                          onCheckedChange={(v) => setForm({ ...form, active: v })}
                        />
                        <Label className="text-xs">Conta ativa</Label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Cor</Label>
                    <div className="flex gap-1.5 flex-wrap">
                      {COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm({ ...form, color: c })}
                          className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                    <div className="space-y-1">
                      <Label className="text-xs flex items-center gap-1"><Key className="w-3 h-3" /> Tipo de chave PIX</Label>
                      <Select
                        value={form.pix_key_type}
                        onValueChange={(v) => setForm({ ...form, pix_key_type: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PIX_KEY_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Chave PIX</Label>
                      <Input
                        value={form.pix_key}
                        onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
                        disabled={form.pix_key_type === "none"}
                        placeholder={
                          form.pix_key_type === "cpf" ? "000.000.000-00" :
                          form.pix_key_type === "phone" ? "+55 11 90000-0000" :
                          form.pix_key_type === "email" ? "voce@exemplo.com" :
                          form.pix_key_type === "random" ? "uuid..." : "—"
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Anotações</Label>
                    <Textarea
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      rows={2}
                    />
                  </div>

                  <DialogFooter>
                    <Button type="submit" className="w-full">
                      {editing ? "Salvar alterações" : "Cadastrar conta"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>

        {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}

        {!isLoading && (!accounts || accounts.length === 0) && (
          <Card>
            <CardContent className="p-8 text-center space-y-2">
              <Landmark className="w-10 h-10 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Nenhuma conta cadastrada. Comece adicionando sua conta principal.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {accounts?.map((a) => {
            const tipo = ACCOUNT_TYPES.find((t) => t.value === a.account_type)?.label || a.account_type;
            return (
              <Card key={a.id} className="overflow-hidden">
                <div className="h-1.5" style={{ backgroundColor: a.color || COLORS[0] }} />
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground truncate">{a.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {a.bank_name ? `${a.bank_name} · ` : ""}
                        {tipo}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => startEdit(a)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => remove(a.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Saldo atual</p>
                    <p className="text-xl font-bold text-foreground">
                      {fmt(Number(a.current_balance || 0), a.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {!a.active && (
                      <Badge variant="secondary" className="text-[10px]">
                        Inativa
                      </Badge>
                    )}
                    {a.agency && a.account_number && (
                      <span className="text-[11px] text-muted-foreground">
                        Ag {a.agency} · CC {a.account_number}
                      </span>
                    )}
                  </div>

                  {a.pix_key && a.pix_key_type && (
                    <div className="rounded-md border border-dashed border-primary/40 bg-primary/5 p-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Key className="w-3 h-3 text-primary shrink-0" />
                          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            PIX · {PIX_LABEL[a.pix_key_type] || a.pix_key_type}
                          </span>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => {
                            navigator.clipboard.writeText(a.pix_key!);
                            toast.success("Chave PIX copiada");
                          }}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                      <p className="text-xs font-mono text-foreground truncate">{a.pix_key}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <TransferHistory />
      </div>
    </ModulePageLayout>
  );
}
