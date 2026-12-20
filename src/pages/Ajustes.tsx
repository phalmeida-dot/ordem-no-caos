import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HardDriveDownload,
  Lock,
  ShieldAlert,
  TrendingUp,
  Database,
  Sun,
  Moon,
  BookOpen,
  Info,
  CheckCircle2,
  Upload,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  exportEncryptedBackup,
  restoreEncryptedBackup,
  suggestBackupPassphrase,
  validateEncryptedBackup,
  type BackupManifest,
} from "@/offline/encryptedBackup";
import { disablePin, getPinConfig, setPin, type PinLockConfig } from "@/offline/pinLock";
import {
  getEconomicIndices,
  saveEconomicIndices,
  validateIndicesJson,
  type EconomicIndicesData,
} from "@/offline/economicIndices";
import {
  CURRENT_SCHEMA_VERSION,
  getSchemaVersion,
  getStorageEstimate,
  requestPersistentStorage,
} from "@/offline/localDb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AjustesProps {
  onPinConfigChange?: (enabled: boolean) => void;
  onLockNow?: () => void;
}

export default function Ajustes({ onPinConfigChange, onLockNow }: AjustesProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, updateDisplayName } = useAuth();

  // Perfil local
  const [nameInput, setNameInput] = useState(user?.user_metadata?.display_name || "");

  // Backup cifrado
  const [exportPass, setExportPass] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restorePass, setRestorePass] = useState("");
  const [restoreMode, setRestoreMode] = useState<"replace" | "merge">("replace");
  const [validatedManifest, setValidatedManifest] = useState<BackupManifest | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);

  // PIN local
  const [pinConfig, setPinConfig] = useState<PinLockConfig | null>(null);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [currentPinToDisable, setCurrentPinToDisable] = useState("");
  const [pinAck, setPinAck] = useState(false);
  const [pinBusy, setPinBusy] = useState(false);

  // Índices econômicos
  const [indices, setIndices] = useState<EconomicIndicesData | null>(null);

  // Armazenamento
  const [storageInfo, setStorageInfo] = useState({ usage: 0, quota: 0, persisted: false, schema: CURRENT_SCHEMA_VERSION });

  useEffect(() => {
    void (async () => {
      try {
        const [pc, idx, est, sv] = await Promise.all([
          getPinConfig(),
          getEconomicIndices(),
          getStorageEstimate(),
          getSchemaVersion(),
        ]);
        setPinConfig(pc);
        setIndices(idx);
        setStorageInfo({ ...est, schema: sv });
      } catch {
        /* StorageErrorAlert handles globally */
      }
    })();
  }, []);

  const handleExportBackup = async () => {
    if (exportPass.length < 6) {
      toast.error("Use uma senha de pelo menos 6 caracteres para cifrar o backup.");
      return;
    }
    setExportBusy(true);
    try {
      const { blob, filename, manifest } = await exportEncryptedBackup(exportPass);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Backup cifrado gerado: ${filename} (${manifest.totalRows} registros).`);
    } catch (err: any) {
      toast.error(err?.message || "Erro ao gerar backup cifrado.");
    } finally {
      setExportBusy(false);
    }
  };

  const handleTestBackup = async () => {
    if (!restoreFile) {
      toast.error("Selecione um arquivo .oncbackup primeiro.");
      return;
    }
    setRestoreBusy(true);
    try {
      const res = await validateEncryptedBackup(restoreFile, restorePass);
      setValidatedManifest(res.manifest);
      toast.success(
        `Backup válido! ${res.manifest.totalRows} registros, ${res.manifest.totalFiles} anexos.`,
      );
    } catch (err: any) {
      setValidatedManifest(null);
      toast.error(err?.message || "Falha na validação do backup.");
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!restoreFile) {
      toast.error("Selecione um arquivo .oncbackup primeiro.");
      return;
    }
    setRestoreBusy(true);
    try {
      const report = await restoreEncryptedBackup(restoreFile, restorePass, restoreMode);
      toast.success(
        `Restauração concluída (${report.mode === "replace" ? "substituído" : "mesclado"}): ${report.rowsRestored} registros.`,
      );
      setValidatedManifest(null);
      setRestorePass("");
      setRestoreFile(null);
    } catch (err: any) {
      toast.error(err?.message || "Falha ao restaurar backup. Nenhum dado existente foi apagado.");
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleActivatePin = async () => {
    if (!pinAck) {
      toast.error("Confirme que entendeu que não há recuperação de PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("Os dois campos de PIN não conferem.");
      return;
    }
    setPinBusy(true);
    try {
      const cfg = await setPin(newPin);
      setPinConfig(cfg);
      setNewPin("");
      setConfirmPin("");
      setPinAck(false);
      onPinConfigChange?.(true);
      toast.success("Trava por PIN ativada (PBKDF2 210.000 iterações).");
    } catch (err: any) {
      toast.error(err?.message || "Erro ao ativar PIN.");
    } finally {
      setPinBusy(false);
    }
  };

  const handleDisablePin = async () => {
    setPinBusy(true);
    try {
      await disablePin(currentPinToDisable);
      setPinConfig(null);
      setCurrentPinToDisable("");
      onPinConfigChange?.(false);
      toast.success("Trava por PIN desativada.");
    } catch (err: any) {
      toast.error(err?.message || "Erro ao desativar PIN.");
    } finally {
      setPinBusy(false);
    }
  };

  const handleSaveIndices = async () => {
    if (!indices) return;
    await saveEconomicIndices(indices);
    toast.success("Índices econômicos salvos no aparelho.");
  };

  const handleImportIndicesJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = validateIndicesJson(await file.text());
      await saveEconomicIndices(next);
      setIndices(next);
      toast.success(`Índices importados (referência ${next.referenceMonth}).`);
    } catch (err: any) {
      toast.error(err?.message || "JSON de índices inválido.");
    }
  };

  const handleRequestPersist = async () => {
    const ok = await requestPersistentStorage();
    const est = await getStorageEstimate();
    setStorageInfo((prev) => ({ ...prev, ...est, persisted: ok || est.persisted }));
    toast.info(ok ? "Armazenamento persistente concedido pelo navegador." : "O navegador gerencia a persistência automaticamente.");
  };

  const fmtMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Ajustes</h1>
        <p className="text-sm text-muted-foreground">
          Backup cifrado, trava por PIN, índices offline e armazenamento local.
        </p>
      </header>

      {/* 1. Backup Cifrado (.oncbackup) */}
      <section id="backup" className="rounded-xl border border-border bg-card p-5 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <HardDriveDownload className="h-4 w-4 text-primary" />
            Backup cifrado (.oncbackup)
          </h2>
          <p className="text-xs text-muted-foreground">
            Criptografia AES-256-GCM com PBKDF2-SHA256 (210.000 iterações). O arquivo sai protegido e pode ser guardado em cartão SD, pendrive ou na sua nuvem pessoal.
          </p>
        </div>

        {/* Exportar */}
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium text-foreground">Exportar backup cifrado</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="password"
              value={exportPass}
              onChange={(e) => setExportPass(e.target.value)}
              placeholder="Senha do backup (mín. 6 caracteres)"
              aria-label="Senha para exportar backup"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setExportPass(suggestBackupPassphrase())}
              className="shrink-0"
            >
              Sugerir frase
            </Button>
            <Button
              type="button"
              onClick={handleExportBackup}
              disabled={exportBusy}
              className="shrink-0"
            >
              {exportBusy ? "Cifrando..." : "Exportar .oncbackup"}
            </Button>
          </div>
          {exportPass && exportPass.includes("-") && (
            <p className="text-xs text-muted-foreground">
              Frase sugerida: <code className="font-mono text-foreground">{exportPass}</code> — anote fora do aparelho.
            </p>
          )}
        </div>

        {/* Testar e Restaurar */}
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium text-foreground">Testar ou restaurar backup</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-muted min-h-[40px] shrink-0">
              <Upload className="h-4 w-4" />
              <span>{restoreFile ? restoreFile.name : "Escolher .oncbackup"}</span>
              <input
                type="file"
                accept=".oncbackup,application/octet-stream,application/json"
                onChange={(e) => {
                  setRestoreFile(e.target.files?.[0] || null);
                  setValidatedManifest(null);
                }}
                className="hidden"
              />
            </label>
            <Input
              type="password"
              value={restorePass}
              onChange={(e) => setRestorePass(e.target.value)}
              placeholder="Senha do backup"
              aria-label="Senha para restaurar backup"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleTestBackup} disabled={restoreBusy}>
              Testar backup (sem importar)
            </Button>
            <select
              aria-label="Modo de restauração"
              value={restoreMode}
              onChange={(e) => setRestoreMode(e.target.value as "replace" | "merge")}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
            >
              <option value="replace">Substituir dados atuais</option>
              <option value="merge">Mesclar por mais recente</option>
            </select>
            <Button type="button" size="sm" onClick={handleRestoreBackup} disabled={restoreBusy}>
              {restoreBusy ? "Validando..." : "Restaurar agora"}
            </Button>
          </div>

          {validatedManifest && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs space-y-1">
              <p className="font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Backup verificado com integridade SHA-256
              </p>
              <p className="text-muted-foreground">
                Criado em {new Date(validatedManifest.createdAt).toLocaleString("pt-BR")} · {validatedManifest.totalRows} registros · {validatedManifest.totalFiles} anexos · esquema v{validatedManifest.schemaVersion}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Trava por PIN */}
      <section id="pin" className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              Trava por PIN local
            </h2>
            <p className="text-xs text-muted-foreground">
              Derivação PBKDF2-SHA256 com 210.000 iterações. Protege o acesso quando o aparelho é compartilhado.
            </p>
          </div>
          {pinConfig && onLockNow && (
            <Button type="button" variant="outline" size="sm" onClick={onLockNow} className="gap-1.5">
              <KeyRound className="h-4 w-4" />
              Bloquear agora
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1">
          <p className="font-medium text-foreground flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            Não há recuperação de PIN
          </p>
          <p className="text-muted-foreground">
            Como o Ordem no Caos não usa servidor nem e-mail, se você esquecer o PIN só um backup .oncbackup consegue recuperar seus dados. Recomendamos exportar um backup cifrado antes de ativar.
          </p>
        </div>

        {!pinConfig ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="Novo PIN (4 a 8 dígitos)"
              />
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                placeholder="Confirmar PIN"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={pinAck}
                onChange={(e) => setPinAck(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Entendi que não existe recuperação de PIN e que devo manter um backup .oncbackup atualizado.
              </span>
            </label>
            <Button type="button" size="sm" onClick={handleActivatePin} disabled={pinBusy}>
              {pinBusy ? "Ativando..." : "Ativar trava por PIN"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              PIN ativo (PBKDF2 {pinConfig.iterations.toLocaleString("pt-BR")} iterações).
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={currentPinToDisable}
                onChange={(e) => setCurrentPinToDisable(e.target.value.replace(/\D/g, ""))}
                placeholder="Digite o PIN atual para desativar"
              />
              <Button type="button" variant="destructive" size="sm" onClick={handleDisablePin} disabled={pinBusy}>
                Desativar PIN
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* 3. Índices econômicos offline */}
      {indices && (
        <section id="indices" className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Índices econômicos (offline)
              </h2>
              <p className="text-xs text-muted-foreground">
                Referência: {indices.referenceMonth} · {indices.sourceNote}
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
              <Upload className="h-3.5 w-3.5" />
              Importar JSON
              <input type="file" accept=".json,application/json" onChange={handleImportIndicesJson} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { key: "ipca12m" as const, label: "IPCA 12m (%)" },
              { key: "selicAnual" as const, label: "Selic (% a.a.)" },
              { key: "cdiAnual" as const, label: "CDI (% a.a.)" },
              { key: "salarioMinimo" as const, label: "Salário Mín. (R$)" },
              { key: "usdBrl" as const, label: "Dólar (R$)" },
            ].map((field) => (
              <div key={field.key} className="space-y-1">
                <label className="text-xs text-muted-foreground">{field.label}</label>
                <Input
                  type="number"
                  step="0.01"
                  value={indices[field.key]}
                  onChange={(e) =>
                    setIndices({
                      ...indices,
                      [field.key]: Number(e.target.value),
                      manualOverrides: { ...(indices.manualOverrides || {}), [field.key]: true },
                    })
                  }
                />
              </div>
            ))}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleSaveIndices}>
            Salvar índices editados
          </Button>
        </section>
      )}

      {/* 4. Armazenamento, Perfil, Aparência e Ajuda */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Armazenamento local (IndexedDB)
          </h2>
          <p className="text-xs text-muted-foreground">
            Esquema v{storageInfo.schema} · Uso estimado: {fmtMb(storageInfo.usage)}
            {storageInfo.quota > 0 ? ` de ${fmtMb(storageInfo.quota)}` : ""} · Persistente:{" "}
            {storageInfo.persisted ? "Sim" : "Gerenciado pelo navegador"}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={handleRequestPersist}>
            Solicitar armazenamento persistente
          </Button>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold text-foreground">Perfil, aparência e ajuda</h2>
          <div className="flex gap-2">
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Como quer ser chamado (opcional)"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                await updateDisplayName(nameInput);
                toast.success("Nome atualizado neste aparelho.");
              }}
            >
              Salvar
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" size="sm" variant="outline" onClick={toggleTheme} className="gap-1.5">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {theme === "dark" ? "Tema claro" : "Tema escuro"}
            </Button>
            <Button asChild size="sm" variant="ghost" className="gap-1.5">
              <Link to="/manual">
                <BookOpen className="h-4 w-4" />
                Manual
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="gap-1.5">
              <Link to="/sobre">
                <Info className="h-4 w-4" />
                Sobre
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
