import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  SunMedium,
  Wallet,
  Compass,
  FolderKanban,
  SlidersHorizontal,
  ShieldCheck,
  Lock,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";

export interface PillarItem {
  id: string;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes: string[];
}

export const PILLARS: PillarItem[] = [
  {
    id: "hoje",
    label: "Hoje",
    to: "/hoje",
    icon: SunMedium,
    matchPrefixes: ["/hoje", "/hub"],
  },
  {
    id: "dinheiro",
    label: "Dinheiro",
    to: "/dinheiro",
    icon: Wallet,
    matchPrefixes: ["/dinheiro", "/ordem-financeira", "/tributos-juros", "/relatorios"],
  },
  {
    id: "planejar",
    label: "Planejar",
    to: "/planejar",
    icon: Compass,
    matchPrefixes: [
      "/planejar",
      "/decisoes",
      "/aquisicoes",
      "/consumidor-consciente",
      "/eletronicos",
      "/raio-x-auto",
      "/raio-x-moto",
      "/previdencias",
      "/imposto-renda",
    ],
  },
  {
    id: "organizar",
    label: "Organizar",
    to: "/organizar",
    icon: FolderKanban,
    matchPrefixes: ["/organizar", "/tarefas", "/lides-processos", "/vault"],
  },
  {
    id: "ajustes",
    label: "Ajustes",
    to: "/ajustes",
    icon: SlidersHorizontal,
    matchPrefixes: ["/ajustes", "/configuracoes", "/manual", "/sobre"],
  },
];

interface AppShellProps {
  children: React.ReactNode;
  pinEnabled?: boolean;
  onLockNow?: () => void;
}

export function AppShell({ children, pinEnabled, onLockNow }: AppShellProps) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  const isPillarActive = (pillar: PillarItem) => {
    const p = location.pathname;
    return pillar.matchPrefixes.some((prefix) => p === prefix || p.startsWith(prefix + "/"));
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col md:flex-row overflow-x-hidden">
      {/* Tablet (icon rail) & Desktop (full sidebar) */}
      <aside
        aria-label="Navegação principal"
        className="hidden md:flex md:flex-col md:w-20 lg:w-60 shrink-0 border-r border-border bg-card/60 sticky top-0 h-screen justify-between py-5 px-2 lg:px-4"
      >
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-sm">
              ONC
            </div>
            <div className="hidden lg:block min-w-0">
              <div className="text-sm font-semibold truncate">Ordem no Caos</div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span className="truncate">Só neste aparelho</span>
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const active = isPillarActive(pillar);
              return (
                <NavLink
                  key={pillar.id}
                  to={pillar.to}
                  title={pillar.label}
                  className={`flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
                    active
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="hidden lg:inline truncate">{pillar.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 px-1">
          {pinEnabled && onLockNow && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLockNow}
              title="Bloquear com PIN"
              className="w-full justify-center lg:justify-start gap-2 min-h-[40px]"
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">Bloquear</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            title="Alternar tema"
            className="w-full justify-center lg:justify-start gap-2 min-h-[40px]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            <span className="hidden lg:inline">
              {theme === "dark" ? "Tema claro" : "Tema escuro"}
            </span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 md:pb-8">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (5 pilares, 48px touch targets) */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            const active = isPillarActive(pillar);
            return (
              <NavLink
                key={pillar.id}
                to={pillar.to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-h-[48px] ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">{pillar.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
