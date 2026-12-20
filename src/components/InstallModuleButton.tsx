/**
 * InstallModuleButton — local install button that lives inside each module page.
 * Generates a module-specific PWA manifest so this single module installs as its own app.
 */
import { Download, Check, Smartphone, Share, PlusSquare } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useModulePWA, type ModulePWAInfo } from "@/hooks/useModulePWA";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";

interface Props {
  module: ModulePWAInfo;
  variant?: "compact" | "full";
}

export default function InstallModuleButton({ module, variant = "compact" }: Props) {
  const { canInstall, isInstalled, isIOS, install } = useModulePWA(module);
  const [showHelp, setShowHelp] = useState(false);

  const handleInstall = async () => {
    if (canInstall) {
      await install(module);
      return;
    }

    setShowHelp(true);
  };

  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">
        <Check className="w-3.5 h-3.5" />
        Módulo instalado
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <>
        <Button
          size="sm"
          className="gap-1.5 text-xs shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/30 animate-pulse-slow px-2 sm:px-3"
          onClick={() => void handleInstall()}
          title={`Instalar ${module.shortName}`}
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Instalar app</span>
          <span className="sm:hidden font-semibold">Instalar</span>
        </Button>
        {showHelp && !canInstall && (
          <Card className="mt-2">
            <CardContent className="p-3 text-xs space-y-2">
              <p className="font-semibold flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" /> Instalar {module.shortName}
              </p>
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                  <li>Toque em <Share className="inline w-3 h-3" /> Compartilhar no Safari</li>
                  <li>Escolha <strong>Adicionar à Tela de Início</strong> <PlusSquare className="inline w-3 h-3" /></li>
                  <li>Confirme em <strong>Adicionar</strong></li>
                </ol>
              ) : (
                <p className="text-muted-foreground">
                  Abra este módulo no Chrome do Android e confirme o prompt nativo de instalação quando ele aparecer.
                </p>
              )}
              <button onClick={() => setShowHelp(false)} className="text-primary text-xs mt-1 underline">Fechar</button>
            </CardContent>
          </Card>
        )}
      </>
    );
  }

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
          <Download className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold">Instalar {module.shortName} no seu celular</p>
          <p className="text-xs text-muted-foreground">Abre direto neste módulo como app próprio.</p>
        </div>
        <Button size="sm" onClick={() => void handleInstall()}>Instalar</Button>
      </CardContent>
      <AnimatePresence>
        {showHelp && !canInstall && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <CardContent className="p-3 pt-0 text-xs text-muted-foreground border-t">
              {isIOS
                ? "No iPhone, a Apple só permite instalar pelo Safari: Compartilhar → Adicionar à Tela de Início."
                : "No Android, abra no Chrome e confirme o prompt de instalação nativo quando ele aparecer."}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
