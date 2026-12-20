import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Plus,
  Upload,
  CheckSquare,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  CalendarClock,
  HardDriveDownload,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getMeta, getRowsByTable } from "@/offline/localDb";
import { Button } from "@/components/ui/button";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

interface TxSummary {
  income: number;
  expense: number;
  balance: number;
  count: number;
}

interface UpcomingItem {
  id: string;
  title: string;
  dueDate: string;
  amount?: number;
}

export default function Hoje() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<TxSummary>({ income: 0, expense: 0, balance: 0, count: 0 });
  const [upcomingBills, setUpcomingBills] = useState<UpcomingItem[]>([]);
  const [todayTasks, setTodayTasks] = useState<UpcomingItem[]>([]);
  const [needsBackup, setNeedsBackup] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const now = new Date();
        const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const todayStr = now.toISOString().slice(0, 10);
        const next7 = new Date(now.getTime() + 7 * 86400_000).toISOString().slice(0, 10);

        const [txRows, billRows, taskRows, lastBk] = await Promise.all([
          getRowsByTable("transactions"),
          getRowsByTable("bills_checklist"),
          getRowsByTable("tasks"),
          getMeta<string>("last_backup_at"),
        ]);

        if (!active) return;

        let income = 0;
        let expense = 0;
        let count = 0;
        for (const r of txRows) {
          const d = r.data;
          const dt = String(d.date || d.transaction_date || "").slice(0, 7);
          if (dt !== ym) continue;
          const val = Number(d.amount || 0);
          if (d.type === "income" || val > 0 && d.type !== "expense") {
            income += Math.abs(val);
          } else {
            expense += Math.abs(val);
          }
          count++;
        }
        setSummary({ income, expense, balance: income - expense, count });

        const bills: UpcomingItem[] = billRows
          .map((r) => r.data)
          .filter((b) => !b.is_paid && b.due_date && String(b.due_date) <= next7)
          .slice(0, 5)
          .map((b) => ({
            id: String(b.id),
            title: String(b.name || b.description || "Conta a pagar"),
            dueDate: String(b.due_date).slice(0, 10),
            amount: typeof b.amount === "number" ? b.amount : undefined,
          }));
        setUpcomingBills(bills);

        const tasks: UpcomingItem[] = taskRows
          .map((r) => r.data)
          .filter((t) => t.status !== "done" && t.status !== "completed" && (!t.due_date || String(t.due_date).slice(0, 10) <= todayStr))
          .slice(0, 5)
          .map((t) => ({
            id: String(t.id),
            title: String(t.title || t.name || "Tarefa"),
            dueDate: t.due_date ? String(t.due_date).slice(0, 10) : "Hoje",
          }));
        setTodayTasks(tasks);

        setLastBackupAt(lastBk);
        if (!lastBk) {
          setNeedsBackup(true);
        } else {
          const ageDays = (Date.now() - new Date(lastBk).getTime()) / 86400_000;
          setNeedsBackup(ageDays > 7);
        }
      } catch {
        /* StorageErrorAlert handles storage errors globally */
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const displayName = user?.user_metadata?.display_name || "Olá";
  const todayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Só neste aparelho · 100% offline
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground truncate">
            {displayName === "Meu Aparelho" ? "Hoje" : `Olá, ${displayName}`}
          </h1>
          <p className="text-sm text-muted-foreground capitalize">{todayLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" className="gap-1.5 min-h-[40px]">
            <Link to="/ordem-financeira">
              <Plus className="h-4 w-4" />
              Lançamento
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5 min-h-[40px]">
            <Link to="/dinheiro#importar">
              <Upload className="h-4 w-4" />
              Importar extrato
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5 min-h-[40px]">
            <Link to="/tarefas">
              <CheckSquare className="h-4 w-4" />
              Tarefa
            </Link>
          </Button>
        </div>
      </header>

      {/* Backup reminder */}
      {needsBackup && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <HardDriveDownload className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">
                {lastBackupAt
                  ? "Faz mais de 7 dias desde o último backup cifrado."
                  : "Seus dados ficam só neste aparelho. Faça seu primeiro backup cifrado."}
              </p>
              <p className="text-xs text-muted-foreground">
                Gere um arquivo .oncbackup protegido por senha e guarde onde preferir.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="secondary" className="shrink-0">
            <Link to="/ajustes#backup">Fazer backup</Link>
          </Button>
        </div>
      )}

      {/* Month Summary */}
      <section aria-label="Resumo do mês" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Entrou este mês</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-foreground">{brl.format(summary.income)}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Saiu este mês</span>
            <ArrowDownRight className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold text-foreground">{brl.format(summary.expense)}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Saldo do mês</span>
            <Wallet className="h-4 w-4 text-primary" />
          </div>
          <p
            className={`text-2xl font-bold ${
              summary.balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground"
            }`}
          >
            {brl.format(summary.balance)}
          </p>
        </div>
      </section>

      {/* Main Grid: Upcoming 7 days & Today's Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              Próximos 7 dias
            </h2>
            <Link
              to="/ordem-financeira"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5"
            >
              Ver tudo <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {upcomingBills.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Nenhuma conta pendente nos próximos 7 dias.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to="/ordem-financeira">Cadastrar conta ou lançamento</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {upcomingBills.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground">Vence em {item.dueDate}</p>
                  </div>
                  {item.amount !== undefined && (
                    <span className="font-medium shrink-0 text-foreground">
                      {brl.format(item.amount)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-primary" />
              Tarefas e prazos de hoje
            </h2>
            <Link
              to="/tarefas"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5"
            >
              Abrir tarefas <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {todayTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Nenhuma tarefa pendente para hoje.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to="/tarefas">Criar primeira tarefa</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {todayTasks.map((task) => (
                <li key={task.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-foreground truncate">{task.title}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{task.dueDate}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
