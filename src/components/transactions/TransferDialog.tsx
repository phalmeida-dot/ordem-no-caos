import { useState } from "react";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { useBankAccounts } from "@/hooks/useBankAccounts";

const fmt = (v: number, c = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: c }).format(v);

interface Props {
  trigger?: React.ReactNode;
  defaultFromId?: string | null;
}

export default function TransferDialog({ trigger, defaultFromId = null }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: accounts } = useBankAccounts();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fromId, setFromId] = useState<string>(defaultFromId || "");
  const [toId, setToId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState<string>("");

  const reset = () => {
    setFromId(defaultFromId || "");
    setToId("");
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setNotes("");
  };

  const fromAccount = accounts?.find((a) => a.id === fromId);
  const toAccount = accounts?.find((a) => a.id === toId);
  const value = parseFloat(amount || "0");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!fromId || !toId) {
      toast.error("Selecione conta de origem e destino");
      return;
    }
    if (fromId === toId) {
      toast.error("Conta de origem e destino devem ser diferentes");
      return;
    }
    if (!value || value <= 0) {
      toast.error("Informe um valor válido");
      return;
    }

    setLoading(true);
    try {
      const transferTag = `[TRF:${crypto.randomUUID().slice(0, 8)}]`;
      const baseDesc = notes?.trim() ? notes.trim() : "Transferência entre contas";
      const fromName = fromAccount?.name || "origem";
      const toName = toAccount?.name || "destino";

      // Saída (despesa) na conta de origem
      const { error: e1 } = await supabase.from("transactions").insert({
        user_id: user.id,
        bank_account_id: fromId,
        type: "expense",
        amount: value,
        date,
        description: `${baseDesc} → ${toName}`,
        notes: `${transferTag} Transferência para ${toName}${notes ? ` · ${notes}` : ""}`,
      });
      if (e1) throw e1;

      // Entrada (receita) na conta de destino
      const { error: e2 } = await supabase.from("transactions").insert({
        user_id: user.id,
        bank_account_id: toId,
        type: "income",
        amount: value,
        date,
        description: `${baseDesc} ← ${fromName}`,
        notes: `${transferTag} Transferência de ${fromName}${notes ? ` · ${notes}` : ""}`,
      });
      if (e2) throw e2;

      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["bank_accounts"] });
      toast.success(`Transferência de ${fmt(value)} registrada`);
      reset();
      setOpen(false);
    } catch (err: any) {
      toast.error("Erro ao transferir: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-1">
            <ArrowLeftRight className="w-4 h-4" /> Nova transferência
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-primary" /> Nova transferência
          </DialogTitle>
          <DialogDescription className="text-xs">
            Move valores entre suas contas. Gera automaticamente uma saída na origem e uma entrada no destino.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Conta de origem *</Label>
              <Select value={fromId} onValueChange={setFromId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {accounts?.filter((a) => a.active).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} · {fmt(Number(a.current_balance || 0), a.currency)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-center">
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Conta de destino *</Label>
              <Select value={toId} onValueChange={setToId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {accounts?.filter((a) => a.active && a.id !== fromId).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} · {fmt(Number(a.current_balance || 0), a.currency)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Valor *</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Data *</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Observação</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Reposição de saldo, pagamento PIX..."
              rows={2}
            />
          </div>

          {fromAccount && toAccount && value > 0 && (
            <div className="rounded-md border border-primary/30 bg-primary/5 p-2 text-xs space-y-1">
              <p className="text-foreground">
                <span className="text-destructive font-semibold">− {fmt(value, fromAccount.currency)}</span> de <strong>{fromAccount.name}</strong>
              </p>
              <p className="text-foreground">
                <span className="font-semibold" style={{ color: "hsl(var(--primary))" }}>+ {fmt(value, toAccount.currency)}</span> em <strong>{toAccount.name}</strong>
              </p>
              {fromAccount.currency !== toAccount.currency && (
                <p className="text-[11px] text-muted-foreground">
                  ⚠ Moedas diferentes ({fromAccount.currency} → {toAccount.currency}). O valor será replicado sem conversão cambial automática.
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Transferindo..." : "Confirmar transferência"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
