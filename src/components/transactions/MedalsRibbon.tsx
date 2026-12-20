import { useMemo, useState } from "react";
import { Award, Trophy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { computeMonthMedals, RARITY_STYLES, type Medal } from "@/lib/spending-medals";

interface Props {
  /** Todas as transações do usuário (a função filtra por mês alvo). */
  transactions: any[];
  /** Ano alvo */
  year: number;
  /** Mês alvo (1-12) */
  month: number;
  /** Rótulo opcional do mês para o título do diálogo */
  monthLabel?: string;
}

/**
 * Faixa de medalhas exibida ao lado do header do mês.
 * Mostra até 4 medalhas de maior raridade inline + chip "ver todas".
 */
export default function MedalsRibbon({ transactions, year, month, monthLabel }: Props) {
  const [open, setOpen] = useState(false);

  const medals = useMemo(
    () => computeMonthMedals(transactions, year, month),
    [transactions, year, month],
  );

  if (medals.length === 0) return null;

  const rarityRank: Record<string, number> = { legendary: 4, epic: 3, rare: 2, common: 1 };
  const sorted = [...medals].sort((a, b) => rarityRank[b.rarity] - rarityRank[a.rarity]);
  const inline = sorted.slice(0, 4);

  const MedalChip = ({ m, big = false }: { m: Medal; big?: boolean }) => {
    const s = RARITY_STYLES[m.rarity];
    return (
      <div className={`inline-flex items-center gap-1 rounded-full ring-1 ${s.ring} ${s.bg} ${big ? "px-2 py-0.5" : "px-1.5 py-0"}`}>
        <span className={big ? "text-sm" : "text-xs"}>{m.emoji}</span>
        <span className={`${big ? "text-[10px]" : "text-[9px]"} font-semibold ${s.text}`}>{m.name}</span>
      </div>
    );
  };

  return (
    <TooltipProvider>
      <div className="inline-flex items-center gap-1 flex-wrap">
        {inline.map((m) => (
          <Tooltip key={m.id}>
            <TooltipTrigger asChild>
              <button onClick={() => setOpen(true)} className="cursor-pointer">
                <MedalChip m={m} />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-[240px]">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-xs">
                  <span>{m.emoji}</span>{m.name}
                  <Badge variant="outline" className="text-[8px] py-0">{RARITY_STYLES[m.rarity].label}</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">{m.description}</p>
                <p className="text-[10px] font-medium">{m.detail}</p>
              </div>
            </TooltipContent>
          </Tooltip>
        ))}
        {medals.length > inline.length && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="text-[9px] font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 ml-0.5">
                +{medals.length - inline.length}
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Medalhas {monthLabel ? `— ${monthLabel}` : `— ${month}/${year}`}
                </DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
                {sorted.map((m) => {
                  const s = RARITY_STYLES[m.rarity];
                  return (
                    <div key={m.id} className={`p-2 rounded-md border ring-1 ${s.ring} ${s.bg}`}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-lg">{m.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold ${s.text}`}>{m.name}</p>
                          <p className="text-[9px] text-muted-foreground">{s.label}</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">{m.description}</p>
                      <p className="text-[10px] font-medium mt-0.5">{m.detail}</p>
                    </div>
                  );
                })}
              </div>
            </DialogContent>
          </Dialog>
        )}
        {/* Sempre permitir clicar no Award para abrir o painel completo */}
        {medals.length > 0 && medals.length === inline.length && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="ml-0.5">
                <Award className="w-3 h-3 text-amber-500" />
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Medalhas {monthLabel ? `— ${monthLabel}` : `— ${month}/${year}`}
                </DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
                {sorted.map((m) => {
                  const s = RARITY_STYLES[m.rarity];
                  return (
                    <div key={m.id} className={`p-2 rounded-md border ring-1 ${s.ring} ${s.bg}`}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-lg">{m.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold ${s.text}`}>{m.name}</p>
                          <p className="text-[9px] text-muted-foreground">{s.label}</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">{m.description}</p>
                      <p className="text-[10px] font-medium mt-0.5">{m.detail}</p>
                    </div>
                  );
                })}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </TooltipProvider>
  );
}
