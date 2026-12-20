import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeftRight, ArrowRight, ChevronDown, ChevronRight, History, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTransactions, useDeleteTransaction } from "@/hooks/useTransactions";
import { useBankAccounts } from "@/hooks/useBankAccounts";
import { toast } from "sonner";

const fmt = (v: number, c = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: c }).format(v);

const TAG_RE = /\[TRF:([a-f0-9]{4,})\]/i;

interface TransferGroup {
  tag: string;
  date: string;
  amount: number;
  currency: string;
  fromAccountId: string | null;
  toAccountId: string | null;
  fromName: string;
  toName: string;
  notes: string | null;
  outId: string | null;
  inId: string | null;
}

export default function TransferHistory() {
  const { data: transactions, isLoading } = useTransactions();
  const { data: accounts } = useBankAccounts();
  const deleteTx = useDeleteTransaction();
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState("");

  const groups = useMemo<TransferGroup[]>(() => {
    if (!transactions) return [];
    const byTag = new Map<string, any[]>();
    for (const t of transactions) {
      // tag pode estar em description (legado) ou notes (atual)
      const m =
        (t.description || "").match(TAG_RE) || (t.notes || "").match(TAG_RE);
      if (!m) continue;
      const tag = m[1];
      const arr = byTag.get(tag) ?? [];
      arr.push(t);
      byTag.set(tag, arr);
    }
    const acctName = (id: string | null) =>
      (id && accounts?.find((a) => a.id === id)?.name) || "—";

    const result: TransferGroup[] = [];
    byTag.forEach((items, tag) => {
      const out = items.find((x) => x.type === "expense");
      const inc = items.find((x) => x.type === "income");
      if (!out && !inc) return;
      const ref = inc || out;
      const cleanNotes = (s: string | null) =>
        (s || "")
          .replace(TAG_RE, "")
          .replace(/^Transferência (para|de) [^·]+·?\s*/i, "")
          .trim() || null;
      result.push({
        tag,
        date: ref.date,
        amount: Number(ref.amount || 0),
        currency:
          accounts?.find((a) => a.id === (out?.bank_account_id || inc?.bank_account_id))?.currency ||
          "BRL",
        fromAccountId: out?.bank_account_id ?? null,
        toAccountId: inc?.bank_account_id ?? null,
        fromName: acctName(out?.bank_account_id ?? null),
        toName: acctName(inc?.bank_account_id ?? null),
        notes: cleanNotes(inc?.notes || out?.notes || null),
        outId: out?.id ?? null,
        inId: inc?.id ?? null,
      });
    });
    return result.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, accounts]);

  const filtered = useMemo(() => {
    if (!search.trim()) return groups;
    const s = search.toLowerCase();
    return groups.filter(
      (g) =>
        g.fromName.toLowerCase().includes(s) ||
        g.toName.toLowerCase().includes(s) ||
        (g.notes || "").toLowerCase().includes(s),
    );
  }, [groups, search]);

  const total = groups.reduce((s, g) => s + g.amount, 0);

  const removeTransfer = async (g: TransferGroup) => {
    if (!confirm(`Excluir transferência de ${fmt(g.amount, g.currency)} de ${g.fromName} → ${g.toName}? Os saldos serão revertidos.`)) return;
    try {
      if (g.outId) await deleteTx.mutateAsync(g.outId);
      if (g.inId) await deleteTx.mutateAsync(g.inId);
      toast.success("Transferência excluída e saldos revertidos");
    } catch (e: any) {
      toast.error("Erro ao excluir: " + e.message);
    }
  };

  return (
    <Card>
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary/30 transition-colors"
      >
        {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <History className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Histórico de transferências</p>
          <p className="text-[11px] text-muted-foreground">
            {groups.length} transferência{groups.length === 1 ? "" : "s"} registrada{groups.length === 1 ? "" : "s"}
            {total > 0 && ` · total movimentado ${fmt(total)}`}
          </p>
        </div>
        <Badge variant="outline" className="text-[10px]">
          <ArrowLeftRight className="w-3 h-3 mr-1" /> {groups.length}
        </Badge>
      </button>

      {expanded && (
        <CardContent className="pt-0 space-y-3">
          {isLoading && <p className="text-xs text-muted-foreground">Carregando...</p>}

          {!isLoading && groups.length === 0 && (
            <div className="rounded-md border border-dashed p-6 text-center space-y-1">
              <ArrowLeftRight className="w-8 h-8 mx-auto text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                Nenhuma transferência registrada ainda. Use o botão "Nova transferência" acima.
              </p>
            </div>
          )}

          {groups.length > 0 && (
            <Input
              placeholder="Buscar por conta ou observação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 text-xs"
            />
          )}

          <div className="space-y-1.5">
            {filtered.map((g) => (
              <div
                key={g.tag}
                className="rounded-md border bg-card hover:bg-secondary/20 transition-colors p-2.5"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-muted-foreground shrink-0">
                    {format(new Date(g.date), "dd/MM/yy", { locale: ptBR })}
                  </span>
                  <div className="flex items-center gap-1.5 flex-1 min-w-0 text-xs">
                    <span className="font-medium text-foreground truncate">{g.fromName}</span>
                    <ArrowRight className="w-3 h-3 text-primary shrink-0" />
                    <span className="font-medium text-foreground truncate">{g.toName}</span>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-primary shrink-0">
                    {fmt(g.amount, g.currency)}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 text-destructive shrink-0"
                    onClick={() => removeTransfer(g)}
                    title="Excluir transferência"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
                <div className="flex items-center gap-2 flex-wrap mt-1 text-[10px] text-muted-foreground">
                  {!g.outId && (
                    <Badge variant="outline" className="text-[9px] py-0 border-amber-500/40 text-amber-500">
                      Saída ausente
                    </Badge>
                  )}
                  {!g.inId && (
                    <Badge variant="outline" className="text-[9px] py-0 border-amber-500/40 text-amber-500">
                      Entrada ausente
                    </Badge>
                  )}
                  {g.notes && <span className="truncate">{g.notes}</span>}
                </div>
              </div>
            ))}
            {groups.length > 0 && filtered.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">
                Nenhum resultado para "{search}"
              </p>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
