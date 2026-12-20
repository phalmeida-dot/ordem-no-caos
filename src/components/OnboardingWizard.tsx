/**
 * OnboardingWizard — Assistente de primeiro acesso
 * Permite ao usuário escolher quais módulos quer ver no Hub
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Check, ArrowRight, Wallet, ClipboardList, Plane, Receipt, BarChart3, Shield, ShoppingCart, Lock, MessageCircle, Newspaper, Rss, Scale, Heart, Monitor, Car, Bike, Crown, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const ALL_MODULES = [
  { id: "ordem-financeira", title: "Ordem Financeira", subtitle: "Patrimônio & Família", icon: Wallet, group: 0 },
  { id: "tributos-juros", title: "Tributos & Juros", subtitle: "BR + EUA", icon: Receipt, group: 0 },
  { id: "sinais-liquidez", title: "Sinais de Liquidez", subtitle: "BTC / Macro", icon: BarChart3, group: 0 },
  { id: "previdencias", title: "Previdências", subtitle: "INSS · RPPS · RPC", icon: Shield, group: 0 },
  { id: "vault", title: "Vault Seguro", subtitle: "Senhas & Cartões", icon: Lock, group: 0 },
  { id: "aquisicoes", title: "Aquisições", subtitle: "Compras racionais", icon: ShoppingCart, group: 0 },
  { id: "tarefas", title: "Organizador de Tarefas", subtitle: "Casa & Trabalho", icon: ClipboardList, group: 1 },
  { id: "lides-processos", title: "Lides & Processos", subtitle: "Documentos", icon: Scale, group: 1 },
  { id: "forum", title: "Fórum", subtitle: "Comunidade", icon: MessageCircle, group: 1 },
  { id: "materias", title: "Matérias sob Demanda", subtitle: "IA + YouTube", icon: Newspaper, group: 1 },
  { id: "news-flood", title: "News Flood", subtitle: "Agregador RSS", icon: Rss, group: 1 },
  { id: "conselho-mestres", title: "Conselho de Mestres", subtitle: "Simpósio Filosófico · IA", icon: Crown, group: 1 },
  { id: "viagens", title: "Viagens Inteligentes", subtitle: "Busca Global", icon: Plane, group: 2 },
  { id: "raio-x-auto", title: "Raio-X Automotivo", subtitle: "FIPE · IA", icon: Car, group: 2 },
  { id: "raio-x-moto", title: "Raio-X Motociclismo", subtitle: "FIPE Motos", icon: Bike, group: 2 },
  { id: "saude", title: "Saúde & Qualidade de Vida", subtitle: "Perfil Integral", icon: Heart, group: 2 },
  { id: "eletronicos", title: "Eletrônicos & Informática", subtitle: "Hub IA", icon: Monitor, group: 2 },
  { id: "consumidor-consciente", title: "Consumidor Consciente", subtitle: "OCR · Comparação · IA", icon: ShoppingCart, group: 2 },
  { id: "wonc", title: "WONC", subtitle: "Sistema Administrativo · PRO", icon: Building2, group: 3 },
];

const STORAGE_KEY = "onc-onboarding-done";
const MODULES_KEY = "onc-favorite-modules";
const NEW_DEFAULT_MODULE_IDS = ["consumidor-consciente", "conselho-mestres", "wonc"];

export function getOnboardingDone(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "true";
}

export function getFavoriteModules(): string[] | null {
  const raw = localStorage.getItem(MODULES_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;

    const merged = Array.from(new Set([...parsed, ...NEW_DEFAULT_MODULE_IDS]));
    if (merged.length !== parsed.length) {
      localStorage.setItem(MODULES_KEY, JSON.stringify(merged));
    }

    return merged;
  } catch {
    return null;
  }
}

interface Props {
  onComplete: (selectedModules: string[]) => void;
}

export default function OnboardingWizard({ onComplete }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(ALL_MODULES.map(m => m.id)));

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(ALL_MODULES.map(m => m.id)));
  
  const finish = () => {
    const arr = Array.from(selected);
    localStorage.setItem(STORAGE_KEY, "true");
    localStorage.setItem(MODULES_KEY, JSON.stringify(arr));
    onComplete(arr);
  };

  const groupLabels = ["💰 Finanças", "📋 Produtividade", "🚀 Mobilidade & Tech", "🏛️ Ordem Social"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-md p-4"
    >
      <Card className="max-w-lg w-full border-primary/20 shadow-2xl">
        <CardContent className="p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Bem-vindo ao Ordem no Caos!</h2>
            <p className="text-sm text-muted-foreground">
              Selecione os módulos que deseja usar. Você pode alterar isso depois em Configurações.
            </p>
          </div>

          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {groupLabels.map((label, gIdx) => (
              <div key={gIdx} className="space-y-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_MODULES.filter(m => m.group === gIdx).map(mod => {
                    const Icon = mod.icon;
                    const isSelected = selected.has(mod.id);
                    return (
                      <button
                        key={mod.id}
                        onClick={() => toggle(mod.id)}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all text-xs ${
                          isSelected
                            ? "border-primary/50 bg-primary/5"
                            : "border-border/40 bg-card opacity-50"
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${isSelected ? "bg-primary/10" : "bg-secondary"}`}>
                          <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground truncate">{mod.title}</p>
                          <p className="text-[10px] text-muted-foreground">{mod.subtitle}</p>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/30">
            <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs">
              Selecionar todos
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{selected.size} de {ALL_MODULES.length}</span>
              <Button onClick={finish} className="gap-1.5" disabled={selected.size === 0}>
                Começar <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
