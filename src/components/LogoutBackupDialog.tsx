import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DatabaseBackup, LogOut, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

/**
 * Pergunta ao usuário se quer gerar backup antes de sair.
 * Política Zero-Retenção (efetiva 01/05/2026): incentivo a manter backup local atualizado.
 */
export default function LogoutBackupDialog({ open, onOpenChange }: Props) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const justSignOut = async () => {
    setBusy(true);
    try { await signOut(); } finally { setBusy(false); onOpenChange(false); }
  };

  const goBackup = () => {
    onOpenChange(false);
    navigate("/configuracoes");
    setTimeout(() => {
      const el = document.getElementById("backup-completo-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-base">
            <DatabaseBackup className="w-4 h-4 text-primary" />
            Salvar seu backup antes de sair?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            A partir de <strong>01/05/2026</strong> o Life OS adota a política de
            <strong> zero retenção</strong>: nenhum dado pessoal será mantido nos servidores.
            Mantenha sempre um <strong>backup físico (JSON ou ZIP)</strong> atualizado para
            continuar usando o sistema sem perder informações.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel className="text-xs">
            <X className="w-3 h-3 mr-1" /> Cancelar
          </AlertDialogCancel>
          <Button variant="outline" size="sm" onClick={justSignOut} disabled={busy} className="gap-1.5 text-xs">
            <LogOut className="w-3.5 h-3.5" /> Sair sem backup
          </Button>
          <AlertDialogAction onClick={goBackup} className="gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90">
            <DatabaseBackup className="w-3.5 h-3.5" /> Gerar backup agora
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
