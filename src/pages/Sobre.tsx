import { ShieldCheck, Lock, HardDriveDownload, WifiOff, Code2 } from "lucide-react";

export default function Sobre() {
  return (
    <div className="space-y-6 max-w-3xl">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Sobre o Ordem no Caos</h1>
        <p className="text-sm text-muted-foreground">
          Aplicativo open source (licença MIT) de organização financeira e pessoal 100% local.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <WifiOff className="h-4 w-4 text-primary" />
            Zero nuvem e zero telemetria
          </div>
          <p className="text-xs text-muted-foreground">
            Todos os dados ficam exclusivamente no IndexedDB do seu aparelho. Nenhuma conta, nenhum servidor e nenhuma permissão de internet no Android.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <HardDriveDownload className="h-4 w-4 text-primary" />
            Backup cifrado .oncbackup
          </div>
          <p className="text-xs text-muted-foreground">
            Exportação e restauração com AES-256-GCM e PBKDF2-SHA256 (210.000 iterações) com verificação SHA-256 antes de alterar qualquer dado.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Lock className="h-4 w-4 text-primary" />
            Trava por PIN e Cofre Seguro
          </div>
          <p className="text-xs text-muted-foreground">
            Proteção opcional por PIN local (PBKDF2 210.000 iterações) e Cofre com criptografia AES-256-GCM.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Code2 className="h-4 w-4 text-primary" />
            Código aberto (MIT)
          </div>
          <p className="text-xs text-muted-foreground">
            Organizado em 5 pilares (Hoje, Dinheiro, Planejar, Organizar e Ajustes) para uso diário em celular, tablet e computador.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-medium text-foreground">Promessa de privacidade</p>
          <p className="text-muted-foreground">
            O Ordem no Caos bloqueia requisições externas por CSP rígida e barreira de rede no aplicativo. A responsabilidade pela guarda do backup cifrado é sempre sua.
          </p>
        </div>
      </div>
    </div>
  );
}
