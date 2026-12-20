import { useState } from "react";
import { Lock, ShieldCheck, Delete } from "lucide-react";
import { verifyPin } from "@/offline/pinLock";
import { Button } from "@/components/ui/button";

interface PinLockScreenProps {
  onUnlock: () => void;
}

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const appendDigit = (digit: string) => {
    if (pin.length >= 8 || checking) return;
    setError(null);
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (checking) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    if (pin.length < 4 || checking) return;
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyPin(pin);
      if (ok) {
        setPin("");
        onUnlock();
      } else {
        setError("PIN incorreto. Tente novamente.");
        setPin("");
      }
    } catch {
      setError("Não foi possível validar o PIN neste momento.");
    } finally {
      setChecking(false);
    }
  };

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-6 shadow-lg space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Ordem no Caos</h1>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Só neste aparelho · Digite seu PIN
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 min-h-[36px]">
          {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full transition-colors ${
                i < pin.length ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {error && (
          <p role="alert" className="text-center text-xs font-medium text-destructive">
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {digits.map((d) => (
            <Button
              key={d}
              type="button"
              variant="outline"
              className="h-12 text-lg font-semibold"
              disabled={checking}
              onClick={() => appendDigit(d)}
            >
              {d}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            className="h-12 text-xs"
            disabled={checking || pin.length === 0}
            onClick={() => setPin("")}
          >
            Limpar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-12 text-lg font-semibold"
            disabled={checking}
            onClick={() => appendDigit("0")}
          >
            0
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-12"
            aria-label="Apagar dígito"
            disabled={checking || pin.length === 0}
            onClick={handleBackspace}
          >
            <Delete className="h-5 w-5" />
          </Button>
        </div>

        <Button
          type="button"
          className="w-full h-11"
          disabled={checking || pin.length < 4}
          onClick={handleSubmit}
        >
          {checking ? "Verificando..." : "Desbloquear"}
        </Button>
      </div>
    </div>
  );
}
