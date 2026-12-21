import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Upload,
  FileText,
  Calculator,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Target,
  Scale,
  Car,
} from "lucide-react";
import { toast } from "sonner";
import {
  decodeStatementBytes,
  markDuplicates,
  parseStatement,
  type ImportedTransaction,
} from "@/offline/statementImporter";
import { getRowsByTable, runBatchWrite } from "@/offline/localDb";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function Dinheiro() {
  const { user } = useAuth();
  const [preview, setPreview] = useState<ImportedTransaction[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [importing, setImporting] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const text = decodeStatementBytes(bytes);
      const parsed = parseStatement(text, file.name);
      const existing = await getRowsByTable("transactions");
      const existingFitIds = new Set(
        existing.map((r) => String(r.data.fit_id || "")).filter(Boolean),
      );
      const checked = markDuplicates(parsed.transactions, existingFitIds);
      setFileName(file.name);
      setPreview(checked);
      if (checked.length === 0) {
        toast.error("Nenhum lançamento reconhecido neste arquivo.");
      } else {
        toast.success(`${checked.length} lançamento(s) lidos localmente.`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro ao ler o arquivo.");
    }
  };

  const handleConfirmImport = async () => {
    const toImport = preview.filter((tx) => !tx.isDuplicate);
    if (toImport.length === 0) {
      toast.info("Todos os lançamentos da prévia já existem no banco.");
      return;
    }
    setImporting(true);
    try {
      const now = new Date().toISOString();
      await runBatchWrite(
        toImport.map((tx) => ({
          type: "put" as const,
          table: "transactions",
          data: {
            id: crypto.randomUUID(),
            user_id: user?.id || "local-owner",
            description: tx.description,
            amount: Math.abs(tx.amount),
            type: tx.type,
            date: tx.date,
            fit_id: tx.fitId,
            category: "Importado",
            created_at: now,
            updated_at: now,
          },
        })),
      );
      toast.success(`${toImport.length} lançamento(s) importados para o banco local!`);
      setPreview([]);
      setFileName("");
    } catch (err: any) {
      toast.error(err?.message || "Erro ao gravar lançamentos.");
    } finally {
      setImporting(false);
    }
  };

  const cards = [
    {
      title: "Meta US$ 2.000/mês (Dividendos)",
      desc: "Carteira real (STRD, STRC, JEPI, JEPQ, O), retenção 30% EUA e simulador DRIP exclusivo em JEPI/JEPQ.",
      to: "/ordem-financeira?tab=meta-dividendos",
      icon: Target,
    },
    {
      title: "Reserva BRL × USD (MP vs. Wise)",
      desc: "Simulador R$ 100 mil+ (R$ 10 mil/mês): Caixinha Mercado Pago (IR regressivo) vs. Wise Rende+ com ponto de virada do dólar.",
      to: "/ordem-financeira?tab=reserva-usd",
      icon: Scale,
    },
    {
      title: "Folga Pós-Quitação HR-V",
      desc: "R$ 3.455,18/mês liberados em 20/12/2026 — simule a aceleração na Reserva e nos aportes em dólar.",
      to: "/ordem-financeira?tab=folga-hrv",
      icon: Car,
    },
    {
      title: "Ordem Financeira",
      desc: "Contas bancárias, cartões, lançamentos, orçamento, patrimônio e inflação sentida.",
      to: "/ordem-financeira",
      icon: Wallet,
    },
    {
      title: "Tributos e Juros",
      desc: "Simuladores de juros compostos, financiamentos e comparador de taxas offline.",
      to: "/tributos-juros",
      icon: Calculator,
    },
    {
      title: "Relatórios em PDF",
      desc: "Gere relatórios financeiros no próprio aparelho sem enviar dados para servidores.",
      to: "/relatorios",
      icon: FileText,
    },
  ];

  const newCount = preview.filter((t) => !t.isDuplicate).length;
  const dupCount = preview.length - newCount;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dinheiro</h1>
        <p className="text-sm text-muted-foreground">
          Contas, lançamentos, orçamento, importação de extratos e relatórios 100% locais.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.to}
              to={c.to}
              className="group rounded-xl border border-border bg-card p-5 hover:border-primary/50 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-foreground">{c.title}</h2>
                <p className="text-sm text-muted-foreground">{c.desc}</p>
              </div>
              <span className="text-xs font-medium text-primary inline-flex items-center gap-1">
                Abrir <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </section>

      {/* Deterministic CSV / OFX Importer */}
      <section id="importar" className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Upload className="h-4 w-4 text-primary" />
            Importar extrato CSV ou OFX (offline)
          </h2>
          <p className="text-xs text-muted-foreground">
            Leitura determinística no próprio aparelho, com detecção automática de duplicados. O arquivo nunca sai do seu dispositivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted transition-colors min-h-[44px]">
            <Upload className="h-4 w-4" />
            <span>Escolher arquivo .ofx ou .csv</span>
            <input
              type="file"
              accept=".ofx,.csv,text/csv,application/x-ofx"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
          {fileName && <span className="text-xs text-muted-foreground truncate">{fileName}</span>}
        </div>

        {preview.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {newCount} novos
                </span>
                {dupCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <AlertCircle className="h-3.5 w-3.5" /> {dupCount} duplicados ignorados
                  </span>
                )}
              </div>
              <Button size="sm" onClick={handleConfirmImport} disabled={importing || newCount === 0}>
                {importing ? "Importando..." : `Importar ${newCount} lançamento(s)`}
              </Button>
            </div>

            <div className="max-h-60 overflow-y-auto rounded-lg border border-border divide-y divide-border text-xs">
              {preview.slice(0, 20).map((tx, idx) => (
                <div
                  key={`${tx.fitId}-${idx}`}
                  className={`px-3 py-2 flex items-center justify-between gap-2 ${
                    tx.isDuplicate ? "opacity-50" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{tx.description}</p>
                    <p className="text-muted-foreground">
                      {tx.date} {tx.isDuplicate ? "· duplicado" : ""}
                    </p>
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      tx.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {brl.format(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
