/**
 * GroupedTabs — Agrupa abas em "Essencial" e "Mais" para módulos complexos
 * Mostra as abas essenciais diretamente e as avançadas num dropdown
 */
import { useState } from "react";
import { ChevronDown, MoreHorizontal } from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface TabDef {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  essential?: boolean;
}

interface GroupedTabsProps {
  tabs: TabDef[];
  activeTab: string;
  /** Max essential tabs before grouping. Default: 4 */
  maxEssential?: number;
}

export default function GroupedTabs({ tabs, activeTab, maxEssential = 4 }: GroupedTabsProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  
  const essential = tabs.filter(t => t.essential !== false).slice(0, maxEssential);
  const advanced = tabs.filter(t => !essential.find(e => e.value === t.value));
  const isAdvancedActive = advanced.some(t => t.value === activeTab);

  if (advanced.length === 0) {
    return (
      <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-secondary/50 p-1.5 rounded-xl">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs">
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
    );
  }

  return (
    <div className="space-y-1">
      <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-secondary/50 p-1.5 rounded-xl">
        {essential.map(tab => {
          const Icon = tab.icon;
          return (
            <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs">
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </TabsTrigger>
          );
        })}
        <Collapsible open={moreOpen || isAdvancedActive} onOpenChange={setMoreOpen}>
          <CollapsibleTrigger asChild>
            <button
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isAdvancedActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
              Mais
              <ChevronDown className={`w-3 h-3 transition-transform ${moreOpen || isAdvancedActive ? "rotate-180" : ""}`} />
            </button>
          </CollapsibleTrigger>
        </Collapsible>
      </TabsList>

      <Collapsible open={moreOpen || isAdvancedActive} onOpenChange={setMoreOpen}>
        <CollapsibleContent>
          <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-secondary/30 p-1.5 rounded-lg border border-border/30">
            {advanced.map(tab => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs">
                  <Icon className="w-3.5 h-3.5" /> {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
