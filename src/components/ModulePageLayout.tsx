import { createContext, useContext } from "react";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { type LucideIcon } from "lucide-react";
import InstallModuleButton from "@/components/InstallModuleButton";
import { MODULES_CATALOG } from "@/lib/modules-catalog";
import { LanguageSelector, ThemeToggle } from "@/components/LanguageThemeSelector";
import { ModuleSummaryButton } from "@/components/ModuleSummaryButton";

/** When true, ModulePageLayout renders only children (no header/layout shell) */
export const EmbeddedModeContext = createContext(false);

interface ModulePageLayoutProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  colorClass: string;
  children?: React.ReactNode;
  onBack?: () => void;
}

import { HUB_PATH } from "@/lib/app-entry";

const ModulePageLayout = ({ title, subtitle, icon: Icon, colorClass, children, onBack }: ModulePageLayoutProps) => {
  const isEmbedded = useContext(EmbeddedModeContext);
  if (isEmbedded) return <>{children}</>;

  const navigate = useNavigate();
  const location = useLocation();

  // Detect current module from path → enables module-specific PWA install button
  const moduleId = location.pathname.split("/").filter(Boolean)[0];
  const moduleDef = MODULES_CATALOG.find((m) => m.path === `/${moduleId}`);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    const path = location.pathname;
    const parts = path.split("/").filter(Boolean);
    if (parts.length > 1) {
      navigate("/" + parts[0]);
    } else {
      navigate(HUB_PATH);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3 flex items-center gap-2">
          <button
            onClick={handleBack}
            className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground shrink-0"
            title="Voltar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <div className={`w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0`}>
              <Icon className={`w-5 h-5 text-${colorClass}`} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground leading-tight truncate">{title}</h1>
              <p className="text-xs text-muted-foreground truncate hidden sm:block">{subtitle}</p>
            </div>
            <ModuleSummaryButton />
          </div>
          
          <div className="hidden sm:flex items-center gap-1">
            <LanguageSelector />
            <ThemeToggle />
          </div>
          <button
            onClick={() => navigate(HUB_PATH)}
            className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground shrink-0"
            title="Tela inicial"
          >
            <Home className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {children || (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className={`w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4`}>
                <Icon className={`w-8 h-8 text-${colorClass}`} />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">{title}</h2>
              <p className="text-muted-foreground max-w-sm">Module under construction.</p>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default ModulePageLayout;
