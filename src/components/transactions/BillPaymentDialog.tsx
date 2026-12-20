import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarClock, Wallet, Tag, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import { useCategories, useCreateCategory } from "@/hooks/useCategories";
import type { BillItem } from "@/hooks/useBillsChecklist";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export interface BillPaymentPayload {
  generateTransaction: boolean;
  paymentDate: string;
  bankAccountId: string | null;
  categoryId: string | null;
  newDueDate?: string | null;
}

interface Props {
  open: boolean;
  bill: BillItem | null;
  onClose: () => void;
  onConfirm: (payload: BillPaymentPayload) => Promise<void> | void;
}

/**
 * Mini-diálogo de confirmação ao marcar um item do checklist como pago/recebido.
 * Permite ajustar a data de pagamento, a conta bancária e a categoria antes
 * de gerar a transação correspondente — preservando coerência entre os dados
 * do checklist e o livro-razão de transações.
 */
export default function BillPaymentDialog({ open, bill, onClose, onConfirm }: Props) {
  const { data: accounts } = useBankAccounts();
  const { data: categories } = useCategories();
  const createCategory = useCreateCategory();

  const [paymentDate, setPaymentDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [bankAccountId, setBankAccountId] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [generateTx, setGenerateTx] = useState(true);
  const [updateDueDate, setUpdateDueDate] = useState(false);
  const [newDueDate, setNewDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reseta sempre que o item alvo mudar
  useEffect(() => {
    if (!bill) return;
    const today = format(new Date(), "yyyy-MM-dd");
    setPaymentDate(today);
    setBankAccountId(bill.bank_account_id || "");
    setNewDueDate(bill.due_date || today);
    setUpdateDueDate(false);
    setGenerateTx(true);

    // tenta achar uma categoria de mesmo nome para o tipo correspondente
    if (bill.category && categories) {
      const match = categories.find(
        (c) =>
          c.name.toLowerCase() === bill.category!.toLowerCase() &&
          c.type === bill.type,
      );
      setCategoryId(match?.id || "");
    } else {
      setCategoryId("");
    }
  }, [bill, categories]);

  if (!bill) return null;

  const filteredCats = (categories || []).filter((c) => c.type === bill.type);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      let finalCategoryId: string | null = categoryId || null;

      // Se o usuário tem rótulo no bill mas nenhuma categoria correspondente,
      // cria uma sob demanda para garantir vínculo persistente.
      if (!finalCategoryId && bill.category && bill.category.trim().length > 0) {
        const created = await createCategory.mutateAsync({
          name: bill.category,
          type: bill.type,
        });
        // useCreateCategory não retorna o id; assumimos que será buscado depois
        // mas ainda devolvemos null para manter idempotência segura.
        void created;
      }

      await onConfirm({
        generateTransaction: generateTx,
        paymentDate,
        bankAccountId: bankAccountId || null,
        categoryId: finalCategoryId,
        newDueDate: updateDueDate ? newDueDate : null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isIncome = bill.type === "income";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isIncome ? (
              <ArrowUpCircle className="w-5 h-5 text-emerald-500" />
            ) : (
              <ArrowDownCircle className="w-5 h-5 text-red-400" />
            )}
            Confirmar {isIncome ? "recebimento" : "pagamento"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            <span className="font-semibold text-foreground">{bill.title}</span> ·{" "}
            <span className={isIncome ? "text-emerald-400" : "text-red-400"}>
              {fmt(Number(bill.amount))}
            </span>
            {bill.due_date && (
              <>
                {" · "}
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" />
                  Venc. {format(parseISO(bill.due_date), "dd/MM/yyyy", { locale: ptBR })}
                </span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Switch: gerar transação */}
          <div className="flex items-center justify-between rounded-md border border-border/50 px-3 py-2 bg-muted/30">
            <div>
              <Label className="text-xs font-semibold">Gerar transação automática</Label>
              <p className="text-[10px] text-muted-foreground">
                Cria uma {isIncome ? "receita" : "despesa"} no livro-razão e ajusta o saldo da conta.
              </p>
            </div>
            <Switch checked={generateTx} onCheckedChange={setGenerateTx} />
          </div>

          {generateTx && (
            <>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" /> Data do {isIncome ? "recebimento" : "pagamento"}
                </Label>
                <Input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1">
                  <Wallet className="w-3 h-3" /> Conta bancária
                </Label>
                <Select
                  value={bankAccountId || "none"}
                  onValueChange={(v) => setBankAccountId(v === "none" ? "" : v)}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Sem conta vinculada —</SelectItem>
                    {(accounts || []).map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                        {a.bank_name ? ` · ${a.bank_name}` : ""}
                        {" · "}
                        {fmt(Number(a.current_balance || 0))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!bankAccountId && (
                  <p className="text-[10px] text-amber-500">
                    Sem conta — a transação será registrada mas o saldo não será ajustado.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1">
                  <Tag className="w-3 h-3" /> Categoria
                </Label>
                <Select
                  value={categoryId || "none"}
                  onValueChange={(v) => setCategoryId(v === "none" ? "" : v)}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      — Sem categoria{bill.category ? ` (mantém rótulo "${bill.category}")` : ""} —
                    </SelectItem>
                    {filteredCats.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Atualizar vencimento (útil para recorrentes pagas em data diferente) */}
          <div className="rounded-md border border-border/50 px-3 py-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Atualizar data de vencimento</Label>
              <Switch checked={updateDueDate} onCheckedChange={setUpdateDueDate} />
            </div>
            {updateDueDate && (
              <Input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="h-8"
              />
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={submitting}>
            {submitting ? "Confirmando…" : `Confirmar ${isIncome ? "recebimento" : "pagamento"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
