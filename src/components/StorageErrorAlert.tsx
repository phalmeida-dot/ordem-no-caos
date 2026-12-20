import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { subscribeStorageError } from "@/offline/localDb";
import { Button } from "@/components/ui/button";

export function StorageErrorAlert() {
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    return subscribeStorageError((err) => setError(err));
  }, []);

  if (!error) return null;

  return (
    <div
      role="alert"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-xl border border-destructive/50 bg-card p-6 shadow-xl space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 shrink-0 text-destructive mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">
              Armazenamento local indisponível
            </h2>
            <p className="text-sm text-muted-foreground">
              {error.message}
            </p>
          </div>
        </div>
        <div className="rounded-lg bg-destructive/10 p-3 text-xs text-foreground space-y-1">
          <p className="font-medium">Por segurança, a gravação foi bloqueada.</p>
          <p className="text-muted-foreground">
            O Ordem no Caos não usa memória temporária silenciosa para evitar que você perca seus lançamentos ao fechar o aplicativo.
            Verifique se o navegador não está em modo anônimo restrito ou sem espaço em disco.
          </p>
        </div>
        <Button onClick={() => window.location.reload()} className="w-full gap-2">
          <RefreshCw className="h-4 w-4" />
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
