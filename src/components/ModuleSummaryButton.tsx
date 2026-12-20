import { FileDown } from "lucide-react";
import { useLocation } from "react-router-dom";
import { MODULES_CATALOG } from "@/lib/modules-catalog";
import { getModuleSummary } from "@/lib/module-summaries";
import { downloadModuleSummaryPDF } from "@/lib/module-summary-pdf";
import { toast } from "sonner";

/**
 * Botão que baixa um PDF de resumo do módulo atual (detectado pela rota).
 * Renderizado ao lado do título no header de cada módulo.
 */
export function ModuleSummaryButton() {
  const location = useLocation();
  const moduleId = location.pathname.split("/").filter(Boolean)[0];
  const moduleDef = MODULES_CATALOG.find((m) => m.path === `/${moduleId}`);
  const summary = moduleDef ? getModuleSummary(moduleDef.id) : null;

  if (!summary) return null;

  const handleClick = () => {
    try {
      downloadModuleSummaryPDF(summary);
      toast.success("Resumo do módulo baixado");
    } catch (e) {
      console.error(e);
      toast.error("Falha ao gerar PDF");
    }
  };

  return (
    <button
      onClick={handleClick}
      className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground shrink-0"
      title={`Baixar resumo de ${summary.title} em PDF`}
      aria-label="Baixar resumo do módulo em PDF"
    >
      <FileDown className="w-4 h-4" />
    </button>
  );
}
