import { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface InfoTooltipProps {
  /** Short text shown on hover (?) */
  tooltip: string;
  /** Optional longer "Diga mais" content with calculation details */
  details?: string;
  /** Size variant */
  size?: "sm" | "md";
}

export function InfoTooltip({ tooltip, details, size = "sm" }: InfoTooltipProps) {
  const [expanded, setExpanded] = useState(false);
  const iconSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  if (!details) {
    return (
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors ml-1">
              <HelpCircle className={iconSize} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <span className="inline-flex items-center">
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors ml-1"
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
            >
              <HelpCircle className={iconSize} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
            <p>{tooltip}</p>
            <p className="text-primary mt-1 font-medium">Clique para saber mais →</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setExpanded(false)}>
          <div className="bg-card border border-border rounded-xl p-5 max-w-md mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" />
                Diga mais
              </h4>
              <button onClick={() => setExpanded(false)} className="text-muted-foreground hover:text-foreground">
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs text-foreground/80 leading-relaxed whitespace-pre-line space-y-2">
              {details.split("\n").map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </span>
  );
}

/** Inline expandable "Diga mais" section */
interface DigaMaisProps {
  title?: string;
  children: React.ReactNode;
}

export function DigaMais({ title = "Como calculamos?", children }: DigaMaisProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors font-medium"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        {title}
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>
      {open && (
        <div className="mt-2 rounded-lg bg-secondary/30 border border-border p-3 text-xs text-foreground/80 leading-relaxed space-y-1.5 animate-in slide-in-from-top-2 duration-200">
          {children}
        </div>
      )}
    </div>
  );
}
