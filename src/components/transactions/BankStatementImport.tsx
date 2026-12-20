import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, FileText, Loader2, Check, X, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useCreateTransaction } from "@/hooks/useTransactions";
import { toast } from "sonner";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const ACCEPTED_FORMATS = ".ofx,.ofc,.pdf,.txt,.csv,.xlsx,.xls";
const FORMAT_LABELS: Record<string, string> = {
  ofx: "OFX",
  ofc: "OFC",
  pdf: "PDF",
  txt: "TXT",
  csv: "CSV",
  xlsx: "Excel",
  xls: "Excel",
};

interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  selected: boolean;
}

export default function BankStatementImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsed, setParsed] = useState<ParsedTransaction[]>([]);
  const [fileName, setFileName] = useState("");
  const createTx = useCreateTransaction();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!Object.keys(FORMAT_LABELS).includes(ext)) {
      toast.error("Formato não suportado");
      return;
    }

    setFileName(file.name);
    setIsOpen(true);
    setParsing(true);
    setParsed([]);

    try {
      // Read file as base64
      const buffer = await file.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );

      const { data, error } = await supabase.functions.invoke("parse-bank-statement", {
        body: { file_base64: base64, file_name: file.name, format: ext },
      });

      if (error) throw error;

      const transactions: ParsedTransaction[] = (data.transactions || []).map((t: any) => ({
        date: t.date || new Date().toISOString().slice(0, 10),
        description: t.description || "Sem descrição",
        amount: Math.abs(Number(t.amount) || 0),
        type: Number(t.amount) >= 0 ? "income" as const : "expense" as const,
        selected: true,
      }));

      setParsed(transactions);
      if (transactions.length === 0) {
        toast.info("Nenhuma transação encontrada no arquivo");
      }
    } catch (err: any) {
      toast.error("Erro ao processar: " + (err.message || "Tente novamente"));
      setIsOpen(false);
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toggleTransaction = (idx: number) => {
    setParsed(prev => prev.map((t, i) => i === idx ? { ...t, selected: !t.selected } : t));
  };

  const toggleType = (idx: number) => {
    setParsed(prev => prev.map((t, i) => i === idx ? { ...t, type: t.type === "income" ? "expense" : "income" } : t));
  };

  const toggleAll = (selected: boolean) => {
    setParsed(prev => prev.map(t => ({ ...t, selected })));
  };

  const handleImport = async () => {
    const selected = parsed.filter(t => t.selected);
    if (selected.length === 0) {
      toast.error("Selecione ao menos uma transação");
      return;
    }

    setSaving(true);
    try {
      let success = 0;
      for (const t of selected) {
        await createTx.mutateAsync({
          description: t.description,
          amount: t.amount,
          type: t.type,
          date: t.date,
          notes: `[Importado: ${fileName}]`,
        });
        success++;
      }
      toast.success(`${success} transações importadas!`);
      setIsOpen(false);
      setParsed([]);
    } catch (err: any) {
      toast.error("Erro ao salvar: " + (err.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const selectedCount = parsed.filter(t => t.selected).length;
  const selectedIncome = parsed.filter(t => t.selected && t.type === "income").reduce((s, t) => s + t.amount, 0);
  const selectedExpense = parsed.filter(t => t.selected && t.type === "expense").reduce((s, t) => s + t.amount, 0);

  return (
    <>
      <input ref={fileRef} type="file" accept={ACCEPTED_FORMATS} className="hidden" onChange={handleFileSelect} />
      <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} className="gap-1.5">
        <Upload className="w-3.5 h-3.5" />
        Importar Extrato
      </Button>

      <Dialog open={isOpen} onOpenChange={v => { if (!saving) setIsOpen(v); }}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-primary" />
              Importar Extrato Bancário
            </DialogTitle>
            {fileName && <p className="text-xs text-muted-foreground mt-1">{fileName}</p>}
          </DialogHeader>

          {parsing ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Processando arquivo...</p>
            </div>
          ) : parsed.length > 0 ? (
            <div className="flex-1 overflow-hidden flex flex-col gap-3">
              {/* Summary */}
              <div className="flex items-center gap-3 text-xs">
                <Badge variant="outline">{selectedCount}/{parsed.length} selecionadas</Badge>
                <span className="text-green-500 font-medium">+{fmt(selectedIncome)}</span>
                <span className="text-red-500 font-medium">-{fmt(selectedExpense)}</span>
                <div className="ml-auto flex gap-1">
                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => toggleAll(true)}>Todas</Button>
                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => toggleAll(false)}>Nenhuma</Button>
                </div>
              </div>

              {/* Transaction list */}
              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[50vh] pr-1">
                {parsed.map((t, idx) => (
                  <Card key={idx} className={`transition-all ${t.selected ? "bg-card border-border" : "bg-secondary/30 border-transparent opacity-60"}`}>
                    <CardContent className="p-2.5 flex items-center gap-2">
                      <Switch checked={t.selected} onCheckedChange={() => toggleTransaction(idx)} className="shrink-0 scale-75" />
                      <button
                        onClick={() => toggleType(idx)}
                        className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                          t.type === "income" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                        }`}
                        title="Clique para alternar receita/despesa"
                      >
                        {t.type === "income" ? <ArrowUpCircle className="w-3.5 h-3.5" /> : <ArrowDownCircle className="w-3.5 h-3.5" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{t.description}</p>
                        <p className="text-[10px] text-muted-foreground">{t.date}</p>
                      </div>
                      <p className={`text-xs font-bold shrink-0 ${t.type === "income" ? "text-green-500" : "text-red-500"}`}>
                        {t.type === "income" ? "+" : "-"}{fmt(t.amount)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhuma transação encontrada</p>
          )}

          {parsed.length > 0 && (
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setIsOpen(false)} disabled={saving}>Cancelar</Button>
              <Button onClick={handleImport} disabled={saving || selectedCount === 0} className="gap-1.5">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? "Importando..." : `Importar ${selectedCount}`}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
