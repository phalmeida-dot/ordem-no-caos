import { useState, useCallback, useEffect, useRef } from "react";
import { Shield, Plus, Trash2, Eye, EyeOff, Lock, CreditCard, Globe, KeyRound, AlertTriangle, ShieldCheck, Copy, Check, Pencil, History, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { encrypt, decrypt } from "@/lib/vault-crypto";
import {
  useVaultEntries, useAddVaultEntry, useUpdateVaultEntry, useDeleteVaultEntry,
  useVaultHistory, useAddVaultHistory, useDeleteVaultHistory,
  type VaultEntry, type VaultHistoryEntry,
} from "@/hooks/useVault";

const VAULT_ACCESS_DURATION_MS = 15 * 60 * 1000;

type VaultType = "password" | "card" | "bank" | "note";

const TYPE_ICONS: Record<VaultType, typeof KeyRound> = {
  password: KeyRound, card: CreditCard, bank: Globe, note: Lock,
};
const TYPE_LABELS: Record<VaultType, string> = {
  password: "Senha / Login", card: "Cartão", bank: "Banco", note: "Nota Segura",
};
const FIELD_MAP: Record<VaultType, string[]> = {
  password: ["site", "login", "senha"],
  card: ["banco", "numero", "validade", "cvv", "titular"],
  bank: ["banco", "agencia", "conta", "tipo", "pix"],
  note: ["conteudo"],
};

// ─── 2FA Gate ──────────────────────────────────────────────
function TwoFAGate({ onSuccess }: { onSuccess: () => void }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const handleVerify = async () => {
    setLoading(true);
    setError("");
    try {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totp = factors?.totp?.find((f) => f.status === "verified");
      if (!totp) { setError("2FA (TOTP) não está configurado. Ative em Configurações."); setLoading(false); return; }
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
      if (chErr) throw chErr;
      const { error: vErr } = await supabase.auth.mfa.verify({ factorId: totp.id, challengeId: challenge.id, code });
      if (vErr) { setError("Código inválido. Tente novamente."); setLoading(false); return; }
      const { data: session } = await supabase.auth.getSession();
      const resp = await supabase.functions.invoke("verify-2fa-challenge", {
        headers: { Authorization: `Bearer ${session.session?.access_token}` },
      });
      if (resp.error || !resp.data?.vault_access) { setError("Falha na verificação do servidor."); setLoading(false); return; }
      toast({ title: "🔓 Vault desbloqueado", description: "Acesso por 15 minutos." });
      onSuccess();
    } catch (e: any) { setError(e.message || "Erro na verificação."); }
    finally { setLoading(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto mt-8">
      <Card className="border-2 border-primary/30">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-xl">Verificação 2FA Necessária</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">Insira o código do seu aplicativo autenticador para acessar o Vault Seguro.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Código TOTP (6 dígitos)</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" maxLength={6} className="text-center text-2xl tracking-[0.5em] font-mono" onKeyDown={(e) => e.key === "Enter" && code.length === 6 && handleVerify()} />
          </div>
          {error && (<div className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4" />{error}</div>)}
          <Button onClick={handleVerify} disabled={code.length !== 6 || loading} className="w-full">{loading ? "Verificando..." : "Desbloquear Vault"}</Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Master Password Gate ──────────────────────────────────
function MasterPasswordGate({ onUnlock }: { onUnlock: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto mt-4">
      <Card className="border border-primary/20">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mb-2"><Lock className="w-6 h-6 text-accent" /></div>
          <CardTitle className="text-lg">Master Password</CardTitle>
          <p className="text-xs text-muted-foreground">Sua senha mestra nunca sai do navegador. Ela é usada para criptografar/descriptografar seus dados localmente.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Sua senha mestra" onKeyDown={(e) => e.key === "Enter" && pw.length >= 6 && onUnlock(pw)} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground">⚠️ Se esquecer a senha mestra, os dados não poderão ser recuperados.</p>
          <Button onClick={() => onUnlock(pw)} disabled={pw.length < 6} className="w-full">Entrar no Vault</Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Add / Edit Entry Dialog ───────────────────────────────
function EntryDialog({
  open, onClose, masterPassword, editEntry,
}: {
  open: boolean; onClose: () => void; masterPassword: string;
  editEntry?: VaultEntry | null;
}) {
  const [label, setLabel] = useState("");
  const [vaultType, setVaultType] = useState<VaultType>("password");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const addMutation = useAddVaultEntry();
  const updateMutation = useUpdateVaultEntry();
  const addHistory = useAddVaultHistory();
  const { toast } = useToast();
  const isEdit = !!editEntry;

  // Populate fields when editing
  useEffect(() => {
    if (editEntry && open) {
      setLabel(editEntry.label);
      setVaultType(editEntry.vault_type as VaultType);
      // Decrypt existing data to populate fields
      (async () => {
        try {
          const plain = await decrypt(editEntry.encrypted_blob, editEntry.iv, editEntry.salt, masterPassword);
          setFields(JSON.parse(plain));
        } catch {
          toast({ title: "Erro", description: "Não foi possível descriptografar para edição.", variant: "destructive" });
          onClose();
        }
      })();
    } else if (!editEntry && open) {
      setLabel(""); setVaultType("password"); setFields({});
    }
  }, [editEntry, open]);

  const doSave = async () => {
    try {
      const plaintext = JSON.stringify(fields);
      const { encrypted, iv, salt } = await encrypt(plaintext, masterPassword);

      if (isEdit && editEntry) {
        // Save current version to history before updating
        await addHistory.mutateAsync({
          vault_entry_id: editEntry.id,
          label: editEntry.label,
          vault_type: editEntry.vault_type,
          encrypted_blob: editEntry.encrypted_blob,
          iv: editEntry.iv,
          salt: editEntry.salt,
        });
        await updateMutation.mutateAsync({
          id: editEntry.id, label, vault_type: vaultType,
          encrypted_blob: encrypted, iv, salt,
        });
        toast({ title: "✅ Item atualizado" });
      } else {
        await addMutation.mutateAsync({ label, vault_type: vaultType, encrypted_blob: encrypted, iv, salt });
        toast({ title: "✅ Salvo no Vault" });
      }
      setLabel(""); setFields({});
      onClose();
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    }
  };

  const handleSave = () => {
    if (isEdit) {
      setConfirmOpen(true);
    } else {
      doSave();
    }
  };

  const saving = addMutation.isPending || updateMutation.isPending || addHistory.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Editar Item" : "Novo Item do Vault"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "A versão anterior será salva no histórico automaticamente."
                : "Os dados serão criptografados com sua senha mestra antes de salvar."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nome / Rótulo</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex: Banco X" />
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={vaultType} onValueChange={(v) => { setVaultType(v as VaultType); if (!isEdit) setFields({}); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {FIELD_MAP[vaultType].map((field) => (
              <div key={field}>
                <Label className="capitalize">{field}</Label>
                <Input
                  type={["senha", "cvv", "pix"].includes(field) ? "password" : "text"}
                  value={fields[field] || ""}
                  onChange={(e) => setFields((p) => ({ ...p, [field]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!label || saving}>
              {saving ? "Salvando..." : isEdit ? "Atualizar" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar alteração</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja alterar "{label}"? A versão anterior será salva no histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmOpen(false); doSave(); }}>
              Sim, atualizar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ─── History Panel ─────────────────────────────────────────
function HistoryPanel({ entryId, masterPassword }: { entryId: string; masterPassword: string }) {
  const { data: history, isLoading } = useVaultHistory(entryId);
  const deleteMutation = useDeleteVaultHistory();
  const { toast } = useToast();
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [revealedData, setRevealedData] = useState<Record<string, string> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleReveal = async (h: VaultHistoryEntry) => {
    if (revealedId === h.id) { setRevealedId(null); setRevealedData(null); return; }
    try {
      const plain = await decrypt(h.encrypted_blob, h.iv, h.salt, masterPassword);
      setRevealedData(JSON.parse(plain));
      setRevealedId(h.id);
    } catch {
      toast({ title: "Erro", description: "Não foi possível descriptografar.", variant: "destructive" });
    }
  };

  if (isLoading) return <p className="text-xs text-muted-foreground py-2">Carregando histórico...</p>;
  if (!history?.length) return <p className="text-xs text-muted-foreground py-2">Sem versões anteriores.</p>;

  return (
    <>
      <div className="space-y-2 pt-2">
        {history.map((h) => (
          <div key={h.id} className="rounded-md border border-border/40 bg-secondary/30 p-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">
                {new Date(h.changed_at).toLocaleString("pt-BR")}
              </span>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReveal(h)}>
                  {revealedId === h.id ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setConfirmDeleteId(h.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
            <AnimatePresence>
              {revealedId === h.id && revealedData && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="space-y-1 pt-1">
                    {Object.entries(revealedData).map(([key, value]) => (
                      <div key={key} className="flex items-center text-xs gap-2">
                        <span className="capitalize text-muted-foreground w-16">{key}:</span>
                        <code className="font-mono text-[10px] bg-secondary px-1.5 py-0.5 rounded truncate">{value}</code>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <AlertDialog open={!!confirmDeleteId} onOpenChange={(o) => !o && setConfirmDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir versão do histórico</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza? Essa versão será removida permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (confirmDeleteId) deleteMutation.mutate(confirmDeleteId); setConfirmDeleteId(null); }}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ─── Entry Card ────────────────────────────────────────────
function VaultEntryCard({
  entry, masterPassword, onEdit,
}: {
  entry: VaultEntry; masterPassword: string; onEdit: (e: VaultEntry) => void;
}) {
  const [revealed, setRevealed] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteMutation = useDeleteVaultEntry();
  const { toast } = useToast();
  const Icon = TYPE_ICONS[(entry.vault_type as VaultType) || "note"] || Lock;

  const handleReveal = async () => {
    if (revealed) { setRevealed(null); return; }
    setLoading(true);
    try {
      const plain = await decrypt(entry.encrypted_blob, entry.iv, entry.salt, masterPassword);
      setRevealed(JSON.parse(plain));
    } catch {
      toast({ title: "Erro", description: "Senha mestra incorreta ou dados corrompidos.", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border border-border/60">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Icon className="w-5 h-5 text-primary" />
              <span className="font-semibold text-sm">{entry.label}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                {TYPE_LABELS[(entry.vault_type as VaultType)] || entry.vault_type}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleReveal} disabled={loading}>
                {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(entry)} title="Editar">
                <Pencil className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowHistory(!showHistory)} title="Histórico">
                <History className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <AnimatePresence>
            {revealed && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="space-y-1 pt-2 border-t border-border/40">
                  {Object.entries(revealed).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between text-sm">
                      <span className="capitalize text-muted-foreground w-20">{key}:</span>
                      <code className="flex-1 font-mono text-xs bg-secondary/50 px-2 py-1 rounded truncate">{value}</code>
                      <button onClick={() => handleCopy(key, value)} className="ml-2 text-muted-foreground hover:text-foreground">
                        {copied === key ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* History */}
          <AnimatePresence>
            {showHistory && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="border-t border-border/40 mt-2 pt-2">
                  <p className="text-xs font-medium text-muted-foreground flex items-center gap-1 mb-1">
                    <History className="w-3 h-3" /> Versões anteriores
                  </p>
                  <HistoryPanel entryId={entry.id} masterPassword={masterPassword} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir item</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir "{entry.label}" permanentemente? O histórico também será perdido.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMutation.mutate(entry.id)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

// ─── Main Page ─────────────────────────────────────────────
const VAULT_UNLOCK_KEY = "vault_2fa_unlock_ts";

export default function VaultSeguro() {
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [twoFAVerified, setTwoFAVerified] = useState(() => {
    try {
      const ts = parseInt(sessionStorage.getItem(VAULT_UNLOCK_KEY) || "0", 10);
      return ts > 0 && Date.now() - ts < VAULT_ACCESS_DURATION_MS;
    } catch { return false; }
  });
  const [masterPassword, setMasterPassword] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<VaultEntry | null>(null);
  const unlockTimeRef = useRef<number>(0);
  const { data: entries, isLoading } = useVaultEntries();

  const lockVault = () => {
    try { sessionStorage.removeItem(VAULT_UNLOCK_KEY); } catch {}
    setTwoFAVerified(false);
    setVaultUnlocked(false);
    setMasterPassword("");
  };

  const handle2FASuccess = () => {
    try { sessionStorage.setItem(VAULT_UNLOCK_KEY, String(Date.now())); } catch {}
    setTwoFAVerified(true);
  };

  useEffect(() => {
    if (!twoFAVerified) return;
    const stored = parseInt(sessionStorage.getItem(VAULT_UNLOCK_KEY) || "0", 10);
    unlockTimeRef.current = stored || Date.now();
    if (!stored) {
      try { sessionStorage.setItem(VAULT_UNLOCK_KEY, String(unlockTimeRef.current)); } catch {}
    }
    const interval = setInterval(() => {
      if (Date.now() - unlockTimeRef.current > VAULT_ACCESS_DURATION_MS) {
        lockVault();
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, [twoFAVerified]);

  const handleEdit = (entry: VaultEntry) => {
    setEditEntry(entry);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditEntry(null);
  };

  return (
    <ModulePageLayout title="Vault Seguro" subtitle="Senhas, cartões e dados criptografados" icon={Shield} colorClass="module-vault">
      {!twoFAVerified ? (
        <TwoFAGate onSuccess={handle2FASuccess} />
      ) : !vaultUnlocked ? (
        <MasterPasswordGate onUnlock={(pw) => { setMasterPassword(pw); setVaultUnlocked(true); }} />
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-muted-foreground">Vault ativo · {entries?.length || 0} itens</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { setEditEntry(null); setDialogOpen(true); }}>
                <Plus className="w-4 h-4 mr-1" /> Novo
              </Button>
              <Button size="sm" variant="outline" onClick={lockVault}>
                <Lock className="w-4 h-4 mr-1" /> Trancar
              </Button>
            </div>
          </div>

          <div className="rounded-lg bg-accent/10 border border-accent/20 p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              Dados criptografados localmente com AES-256-GCM. Nenhum servidor pode ler seus dados.
              Se perder a senha mestra, <strong>não há recuperação</strong>.
            </p>
          </div>

          {isLoading ? (
            <p className="text-center text-sm text-muted-foreground py-8">Carregando...</p>
          ) : !entries?.length ? (
            <div className="text-center py-12 space-y-2">
              <Lock className="w-10 h-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm text-muted-foreground">Vault vazio. Adicione seu primeiro item.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <VaultEntryCard key={entry.id} entry={entry} masterPassword={masterPassword} onEdit={handleEdit} />
              ))}
            </div>
          )}

          <EntryDialog open={dialogOpen} onClose={handleCloseDialog} masterPassword={masterPassword} editEntry={editEntry} />
        </motion.div>
      )}
    </ModulePageLayout>
  );
}
