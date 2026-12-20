import { Link } from "react-router-dom";
import {
  Scale,
  ShoppingBag,
  Car,
  Bike,
  PiggyBank,
  Receipt,
  Laptop,
  ShieldAlert,
  ChevronRight,
} from "lucide-react";

const items = [
  {
    title: "Central de Decisões",
    desc: "Compare opções com pesos, critérios e prós e contras salvos localmente.",
    to: "/decisoes",
    icon: Scale,
  },
  {
    title: "Compras e Aquisições",
    desc: "Lista racional de desejos e análise de custo total de posse.",
    to: "/aquisicoes",
    icon: ShoppingBag,
  },
  {
    title: "Consumidor Consciente",
    desc: "Compare garantias, prazos e valor real antes de comprar.",
    to: "/consumidor-consciente",
    icon: ShieldAlert,
  },
  {
    title: "Eletrônicos e Informática",
    desc: "Planejamento de upgrades e custo-benefício com preços digitados.",
    to: "/eletronicos",
    icon: Laptop,
  },
  {
    title: "Veículos — Automotivo",
    desc: "Custo total de carro, combustível, seguro e manutenção no aparelho.",
    to: "/raio-x-auto",
    icon: Car,
  },
  {
    title: "Veículos — Motociclismo",
    desc: "Custos de moto, consumo e comparador de manutenção.",
    to: "/raio-x-moto",
    icon: Bike,
  },
  {
    title: "Previdências",
    desc: "Projeção de aposentadoria, aportes mensais e simulações offline.",
    to: "/previdencias",
    icon: PiggyBank,
  },
  {
    title: "Imposto de Renda",
    desc: "Calculadoras e checklist com tabelas anuais embutidas no app.",
    to: "/imposto-renda",
    icon: Receipt,
  },
];

export default function Planejar() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Planejar</h1>
        <p className="text-sm text-muted-foreground">
          Decisões, compras, veículos, previdência e imposto de renda — tudo calculado no aparelho.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
