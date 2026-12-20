import { Link } from "react-router-dom";
import { CheckSquare, Scale, Lock, ChevronRight } from "lucide-react";

const items = [
  {
    title: "Tarefas",
    desc: "Listas, prioridades, prazos e checklists salvos diretamente no IndexedDB.",
    to: "/tarefas",
    icon: CheckSquare,
  },
  {
    title: "Processos e Prazos",
    desc: "Caderno pessoal de processos com cálculo de prazos e feriados no aparelho.",
    to: "/lides-processos",
    icon: Scale,
  },
  {
    title: "Cofre Seguro",
    desc: "Notas e segredos protegidos por criptografia AES-256-GCM com PBKDF2 de 600 mil iterações.",
    to: "/vault",
    icon: Lock,
  },
];

export default function Organizar() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Organizar</h1>
        <p className="text-sm text-muted-foreground">
          Tarefas do dia a dia, caderno pessoal de processos e cofre cifrado.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-xl border border-border bg-card p-5 hover:border-primary/50 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-foreground">{item.title}</h2>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
              <span className="text-xs font-medium text-primary inline-flex items-center gap-1">
                Abrir <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
