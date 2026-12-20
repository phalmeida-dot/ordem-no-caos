import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { DatabaseBackup, Download, ShieldCheck, Calendar, AlertCircle, CheckCircle2, RefreshCw, FileJson, FileArchive, BellRing, Upload, RotateCcw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import JSZip from "jszip";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const BACKUP_VERSION = "2.0.0";

/**
 * Lista TOTAL de tabelas que pertencem ao usuário e devem entrar no backup.
 * Inclui dados de todos os módulos: financeiro, saúde, IR, viagens, eletrônicos,
 * automotivo, motociclismo, conselho, consumidor, lides, news flood, vault,
 * tarefas, scratch, WONC, previdência, sinais de liquidez, e configurações pessoais.
 */
const USER_TABLES = [
  // Financeiro
  "transactions", "bank_accounts", "categories", "bills_checklist", "card_invoices",
  "investments", "dividends", "goals", "installments", "assets", "finance_documents",
  "family_members", "household_profiles", "ipca_mensal", "inflacao_pessoal",
  "usuario_perfil_inflacao",
  // Vault
  "secure_vault", "vault_history",
  // Tarefas / scratch / demandas
  "scratch_notes", "scratch_attachments", "demands", "demand_attachments",
  // Saúde
  "health_profiles", "health_medications", "health_medication_logs",
  "health_exercises_daily", "health_nutrition_daily", "health_treatments",
  "health_life_goals", "health_affective_goals", "health_family_contacts",
  "health_family_interactions", "health_spirituality_events", "health_chat_messages",
  // IR
  "ir_simulations", "ir_dependents", "ir_documents",
  // Eletrônicos
  "electronics_profiles", "electronics_recommendations", "electronics_chat_messages",
  // Viagens
  "travel_preferences", "travel_search_history", "travel_packages",
  "travel_agent_analyses", "travel_profile_presets",
  // Automotivo / Moto
  "auto_profiles", "auto_favorites", "auto_comparisons",
  "moto_profiles", "moto_favorites", "moto_comparisons",
  // Conselho dos mestres
  "conselho_conversations",
  // Consumidor consciente
  "user_saved_products", "purchase_decisions", "analysis_runs", "analysis_images",
  "comparison_snapshots",
  // Lides & processos
  "onc_processos_salvos", "onc_processos_favoritos", "onc_ia_chat_historico",
  "onc_movimentacoes", "onc_prazos_processuais",
  // News flood
  "user_disabled_sources", "user_rss_sources", "saved_social_posts",
  // Sinais de liquidez
  "liquidity_allocator_history",
  // Previdências
  "pension_profiles",
  // Relatórios
  "report_history",
  // WONC (apenas tabelas com dados pessoais do usuário)
  "wonc_processes", "wonc_documents", "wonc_document_versions",
  "wonc_document_comments", "wonc_tasks", "wonc_task_comments",
  "wonc_messages", "wonc_notifications", "wonc_meetings",
  "wonc_meeting_participants", "wonc_signature_requests",
  "wonc_signature_participants", "wonc_signature_folders",
  "wonc_signature_folder_items", "wonc_signature_folder_signers",
  "wonc_tramitations", "wonc_archival_metadata",
  // Identidade / preferências
  "profiles", "subscriptions",
] as const;

/**
 * Buckets de storage com anexos do usuário. Cada um vira uma pasta no ZIP.
 * - finance-documents: PDFs/comprovantes financeiros (linkados a finance_documents)
 * - ir-documents: documentos do Imposto de Renda (linkados a ir_documents)
 * - attachments: anexos de tarefas/scratch/demandas
 * - wonc-documents: documentos WONC (linkados a wonc_documents/wonc_document_versions)
 * - wonc-signatures: evidências de assinatura WONC
 * - product-images: fotos de produtos do Consumidor Consciente
 */
const STORAGE_BUCKETS = [
  { id: "finance-documents", folder: "pdfs", linkedTable: "finance_documents" },
  { id: "ir-documents", folder: "ir-documents", linkedTable: "ir_documents" },
  { id: "attachments", folder: "attachments", linkedTable: null },
  { id: "wonc-documents", folder: "wonc-documents", linkedTable: "wonc_documents" },
  { id: "wonc-signatures", folder: "wonc-signatures", linkedTable: null },
  { id: "product-images", folder: "product-images", linkedTable: "analysis_images" },
] as const;

const RESTORE_PRIORITY = [
  "profiles",
  "subscriptions",
  "categories",
  "bank_accounts",
  "bills_checklist",
  "card_invoices",
  "goals",
  "investments",
  "dividends",
  "installments",
  "assets",
  "family_members",
  "household_profiles",
  "transactions",
  "finance_documents",
  "wonc_processes",
  "wonc_documents",
] as const;

const LOCAL_PREFERENCE_KEYS = [
  "onc-language",
  "onc-theme",
  "onc-onboarding-done",
  "onc-favorite-modules",
  "onc:data_migration_notice_dismissed_at",
  "onc:backup_weekly_reminder",
  "onc-timezone",
  "onc-entry-path",
] as const;

const CONFLICT_KEYS: Record<string, string> = {
  profiles: "user_id",
  subscriptions: "user_id",
  household_profiles: "user_id",
  health_profiles: "user_id",
  travel_preferences: "user_id",
  auto_profiles: "user_id",
  moto_profiles: "user_id",
  electronics_profiles: "user_id",
  pension_profiles: "user_id",
  user_disabled_sources: "user_id,source_id",
  usuario_perfil_inflacao: "user_id",
};

const SKIP_RESTORE_TABLES = new Set(["module_access", "feature_access"]);

const LAST_BACKUP_KEY = "onc:last_backup_at";
const LAST_BACKUP_ZIP_KEY = "onc:last_backup_zip_at";
const LAST_RESTORE_KEY = "onc:last_restore_at";
const WEEKLY_REMINDER_KEY = "onc:backup_weekly_reminder";

interface BackupBundle {
  meta: {
    version: string;
    generated_at: string;
    user_id: string;
    user_email?: string | null;
    timezone: string;
    tables_included: string[];
    table_counts: Record<string, number>;
    local_preferences_keys?: string[];
  };
  data: Record<string, any[]>;
  local_preferences?: Record<string, string>;
}

interface ParsedBackupFile {
  bundle: BackupBundle;
  fileName: string;
  mode: "json" | "zip";
  pdfsByDocumentId: Map<string, { blob: Blob; name: string }>;
}

const fmtSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const sanitizeFilename = (value: string) =>
  value.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_+/g, "_").slice(0, 80);

const chunkArray = <T,>(items: T[], size: number) => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

const getIncludedTables = (bundle: BackupBundle) =>
  bundle.meta?.tables_included?.length ? bundle.meta.tables_included : Object.keys(bundle.data || {});

const getTotalRecords = (bundle: BackupBundle | null) => {
  if (!bundle) return 0;
  return Object.values(bundle.meta.table_counts || {}).reduce((sum, count) => sum + Number(count || 0), 0);
};

const buildRestoreOrder = (tables: string[]) => {
  const priority = new Map<string, number>(RESTORE_PRIORITY.map((table, index) => [table, index]));
  return [...tables].sort((a, b) => {
    const aRank = priority.get(a) ?? 999;
    const bRank = priority.get(b) ?? 999;
    if (aRank !== bRank) return aRank - bRank;
    return a.localeCompare(b);
  });
};

const getLocalPreferencesSnapshot = () => {
  const entries = LOCAL_PREFERENCE_KEYS.flatMap((key) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? [] : [[key, value] as const];
    } catch {
      return [];
    }
  });
  return Object.fromEntries(entries);
};

const applyLocalPreferences = (preferences?: Record<string, string>) => {
  if (!preferences) return;
  Object.entries(preferences).forEach(([key, value]) => {
    if (typeof value === "string") {
      localStorage.setItem(key, value);
    }
  });
};

const normalizeBundle = (raw: any): BackupBundle => {
  if (!raw || typeof raw !== "object" || !raw.data || typeof raw.data !== "object") {
    throw new Error("Arquivo de backup inválido.");
  }

  const dataEntries = Object.entries(raw.data).filter(([, value]) => Array.isArray(value));
  const tables = dataEntries.map(([table]) => table);
  const tableCounts = raw.meta?.table_counts && typeof raw.meta.table_counts === "object"
    ? raw.meta.table_counts
    : Object.fromEntries(dataEntries.map(([table, rows]) => [table, (rows as any[]).length]));

  const normalizedData = dataEntries.reduce<Record<string, any[]>>((acc, [table, rows]) => {
    acc[table] = rows as any[];
    return acc;
  }, {});

  return {
    meta: {
      version: raw.meta?.version || "legacy",
      generated_at: raw.meta?.generated_at || new Date().toISOString(),
      user_id: raw.meta?.user_id || "",
      user_email: raw.meta?.user_email || null,
      timezone: raw.meta?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      tables_included: raw.meta?.tables_included || tables,
      table_counts: tableCounts,
      local_preferences_keys: raw.meta?.local_preferences_keys || [],
    },
    data: normalizedData,
    local_preferences: raw.local_preferences && typeof raw.local_preferences === "object"
      ? raw.local_preferences
      : undefined,
  };
};

const getConflictKey = (table: string, sample?: Record<string, any>) => {
  if (!sample) return undefined;
  if (sample.id !== undefined && sample.id !== null) return "id";
  return CONFLICT_KEYS[table];
};

const normalizeRowForUser = (row: Record<string, any>, userId: string) => {
  const normalized = JSON.parse(JSON.stringify(row));
  if (normalized && typeof normalized === "object" && "user_id" in normalized) {
    normalized.user_id = userId;
  }
  return normalized;
};

async function uploadRows(table: string, rows: Record<string, any>[]) {
  if (!rows.length) return;
  const conflictKey = getConflictKey(table, rows[0]);

  for (const chunk of chunkArray(rows, 100)) {
    const query = (supabase as any).from(table);
    const { error } = conflictKey
      ? await query.upsert(chunk, { onConflict: conflictKey })
      : await query.insert(chunk);
    if (error) throw error;
  }
}

async function parseBackupFile(file: File): Promise<ParsedBackupFile> {
  if (file.name.toLowerCase().endsWith(".json")) {
    const text = await file.text();
    return {
      bundle: normalizeBundle(JSON.parse(text)),
      fileName: file.name,
      mode: "json",
      pdfsByDocumentId: new Map(),
    };
  }

  if (file.name.toLowerCase().endsWith(".zip")) {
    const zip = await JSZip.loadAsync(file);
    const jsonEntries = zip
      .file(/\.json$/i)
      .filter((entry) => !entry.dir && !entry.name.startsWith("pdfs/") && !entry.name.endsWith("manifest.json"));

    if (!jsonEntries.length) {
      throw new Error("O ZIP não contém o arquivo principal de backup.");
    }

    const backupEntry = jsonEntries.sort((a, b) => a.name.localeCompare(b.name))[0];
    const bundle = normalizeBundle(JSON.parse(await backupEntry.async("text")));
    const pdfsByDocumentId = new Map<string, { blob: Blob; name: string }>();
    const manifestEntry = zip.file("pdfs/manifest.json");
    const pdfEntries = zip
      .file(/^pdfs\/.+/i)
      .filter((entry) => !entry.dir && !entry.name.endsWith("manifest.json"));

    if (manifestEntry) {
      try {
        const manifest = JSON.parse(await manifestEntry.async("text"));
        const files = Array.isArray(manifest?.files) ? manifest.files : [];
        for (const item of files) {
          const archiveName = item?.archive_name;
          const docId = item?.document_id;
          if (!archiveName || !docId) continue;
          const match = pdfEntries.find((entry) => entry.name === `pdfs/${archiveName}` || entry.name === archiveName);
          if (!match) continue;
          pdfsByDocumentId.set(docId, {
            blob: await match.async("blob"),
            name: archiveName,
          });
        }
      } catch {
      }
    }

    if (!pdfsByDocumentId.size) {
      const docs = Array.isArray(bundle.data.finance_documents) ? bundle.data.finance_documents : [];
      const orderedEntries = [...pdfEntries].sort((a, b) => a.name.localeCompare(b.name));
      for (let index = 0; index < Math.min(docs.length, orderedEntries.length); index++) {
        const documentId = docs[index]?.id;
        if (!documentId) continue;
        pdfsByDocumentId.set(documentId, {
          blob: await orderedEntries[index].async("blob"),
          name: orderedEntries[index].name.split("/").pop() || orderedEntries[index].name,
        });
      }
    }

    return {
      bundle,
      fileName: file.name,
      mode: "zip",
      pdfsByDocumentId,
    };
  }

  throw new Error("Formato inválido. Use um arquivo .json ou .zip.");
}

export default function OFBackup({ embedded = false }: { embedded?: boolean } = {}) {
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [parsingRestore, setParsingRestore] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [bundle, setBundle] = useState<BackupBundle | null>(null);
  const [restoreFile, setRestoreFile] = useState<ParsedBackupFile | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number; table: string } | null>(null);
  const [lastLocal, setLastLocal] = useState<string | null>(null);
  const [lastZip, setLastZip] = useState<string | null>(null);
  const [lastRestore, setLastRestore] = useState<string | null>(null);
  const [weeklyReminder, setWeeklyReminder] = useState<boolean>(false);

  useEffect(() => {
    setLastLocal(localStorage.getItem(LAST_BACKUP_KEY));
    setLastZip(localStorage.getItem(LAST_BACKUP_ZIP_KEY));
    setLastRestore(localStorage.getItem(LAST_RESTORE_KEY));
    setWeeklyReminder(localStorage.getItem(WEEKLY_REMINDER_KEY) === "1");
  }, []);

  useEffect(() => {
    if (!weeklyReminder) return;
    const last = [lastLocal, lastZip].filter(Boolean).map((value) => new Date(value as string).getTime());
    const newest = last.length ? Math.max(...last) : 0;
    const days = newest ? differenceInDays(new Date(), new Date(newest)) : 999;
    if (days >= 7) {
      const key = "onc:backup_reminder_shown_" + format(new Date(), "yyyy-MM-dd");
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        toast.warning("Faz mais de 7 dias desde seu último backup físico. Gere um novo JSON ou ZIP.", { duration: 8000 });
      }
    }
  }, [weeklyReminder, lastLocal, lastZip]);

  const generateBundle = async (): Promise<BackupBundle | null> => {
    const { data: userRes, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userRes.user) {
      toast.error("Você precisa estar autenticado");
      return null;
    }

    const user = userRes.user;
    const data: Record<string, any[]> = {};
    const counts: Record<string, number> = {};
    const includedTables: string[] = [];

    setProgress({ current: 0, total: USER_TABLES.length, table: "" });

    for (let index = 0; index < USER_TABLES.length; index++) {
      const table = USER_TABLES[index];
      setProgress({ current: index + 1, total: USER_TABLES.length, table });

      try {
        const { data: rows, error } = await (supabase as any)
          .from(table)
          .select("*")
          .limit(5000);

        if (error) continue;
        if (Array.isArray(rows)) {
          data[table] = rows;
          counts[table] = rows.length;
          includedTables.push(table);
        }
      } catch {
      }
    }

    setProgress(null);

    return {
      meta: {
        version: BACKUP_VERSION,
        generated_at: new Date().toISOString(),
        user_id: user.id,
        user_email: user.email,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        tables_included: includedTables,
        table_counts: counts,
        local_preferences_keys: [...LOCAL_PREFERENCE_KEYS],
      },
      data,
      local_preferences: getLocalPreferencesSnapshot(),
    };
  };

  const buildFilename = (currentBundle: BackupBundle, ext = "json") => {
    const timestamp = format(new Date(currentBundle.meta.generated_at), "yyyyMMdd_HHmm");
    return `lifeos_backup_${timestamp}.${ext}`;
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const currentBundle = await generateBundle();
      if (currentBundle) {
        setBundle(currentBundle);
        setRestoreFile(null);
        toast.success(`Backup pronto: ${getTotalRecords(currentBundle)} registros em ${getIncludedTables(currentBundle).length} tabelas`);
      }
    } catch (error: any) {
      toast.error("Falha ao gerar backup: " + (error?.message ?? "erro desconhecido"));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadLocal = () => {
    if (!bundle) return;
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = buildFilename(bundle);
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    const timestamp = new Date().toISOString();
    localStorage.setItem(LAST_BACKUP_KEY, timestamp);
    setLastLocal(timestamp);
    toast.success("Download do JSON iniciado");
  };

  const handleDownloadZip = async () => {
    if (!bundle) {
      toast.error("Gere o backup primeiro");
      return;
    }

    setZipping(true);
    try {
      const zip = new JSZip();
      const jsonFilename = buildFilename(bundle, "json");
      zip.file(jsonFilename, JSON.stringify(bundle, null, 2));

      // Resumo agregado
      const bucketReport: Record<string, { downloaded: number; failed: number }> = {};
      let totalDownloaded = 0;
      let totalFailed = 0;

      // Listar e baixar de TODOS os buckets
      for (const bucket of STORAGE_BUCKETS) {
        const folder = zip.folder(bucket.folder);
        if (!folder) continue;
        const manifest = {
          version: 1,
          bucket: bucket.id,
          generated_at: bundle.meta.generated_at,
          files: [] as Array<{ archive_name: string; original_storage_path: string; linked_id?: string | null; title?: string | null }>,
        };
        let downloaded = 0;
        let failed = 0;

        // Estratégia 1 — quando temos a tabela linkada com `storage_path`/`file_path`,
        // baixamos apenas o que está referenciado (mais confiável).
        const linkedRows: any[] = bucket.linkedTable && Array.isArray((bundle.data as any)[bucket.linkedTable])
          ? (bundle.data as any)[bucket.linkedTable]
          : [];

        const explicitPaths = linkedRows
          .map((row, idx) => ({
            row,
            idx,
            path: row?.storage_path || row?.file_path || row?.image_path || row?.url_path || null,
          }))
          .filter((entry) => !!entry.path);

        if (explicitPaths.length > 0) {
          for (const entry of explicitPaths) {
            try {
              const { data, error } = await supabase.storage.from(bucket.id).download(entry.path as string);
              if (error || !data) { failed++; continue; }
              const ext = (entry.row.file_name?.split(".").pop()
                || (entry.path as string).split(".").pop()
                || "bin").toLowerCase();
              const safeName = sanitizeFilename(
                entry.row.title || entry.row.file_name || entry.row.name || `arquivo_${entry.idx + 1}`
              );
              const archiveName = `${String(entry.idx + 1).padStart(3, "0")}_${safeName}.${ext}`;
              folder.file(archiveName, data);
              manifest.files.push({
                archive_name: archiveName,
                original_storage_path: entry.path as string,
                linked_id: entry.row.id || null,
                title: entry.row.title || entry.row.file_name || null,
              });
              downloaded++;
            } catch { failed++; }
          }
        } else {
          // Estratégia 2 — fallback: listar pasta `${userId}/` recursivamente
          try {
            const userPrefix = bundle.meta.user_id;
            const listOne = async (prefix: string): Promise<string[]> => {
              const out: string[] = [];
              const { data: items } = await supabase.storage.from(bucket.id).list(prefix, { limit: 1000 });
              if (!items) return out;
              for (const item of items) {
                const full = prefix ? `${prefix}/${item.name}` : item.name;
                // se for diretório (id null), recursa
                if (!item.id && !item.metadata) {
                  const sub = await listOne(full);
                  out.push(...sub);
                } else {
                  out.push(full);
                }
              }
              return out;
            };
            const allPaths = await listOne(userPrefix);
            for (let idx = 0; idx < allPaths.length; idx++) {
              const path = allPaths[idx];
              try {
                const { data, error } = await supabase.storage.from(bucket.id).download(path);
                if (error || !data) { failed++; continue; }
                const safeName = sanitizeFilename(path.split("/").pop() || `arquivo_${idx + 1}`);
                const archiveName = `${String(idx + 1).padStart(3, "0")}_${safeName}`;
                folder.file(archiveName, data);
                manifest.files.push({
                  archive_name: archiveName,
                  original_storage_path: path,
                });
                downloaded++;
              } catch { failed++; }
            }
          } catch {
            // bucket sem permissão de listagem ou vazio
          }
        }

        if (manifest.files.length) {
          folder.file("manifest.json", JSON.stringify(manifest, null, 2));
        }
        bucketReport[bucket.id] = { downloaded, failed };
        totalDownloaded += downloaded;
        totalFailed += failed;
      }

      const readme = [
        "Life OS — Backup Físico Completo (v" + BACKUP_VERSION + ")",
        "================================================",
        `Gerado em: ${format(new Date(bundle.meta.generated_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}`,
        `Usuário: ${bundle.meta.user_email ?? bundle.meta.user_id}`,
        "",
        `Tabelas incluídas: ${getIncludedTables(bundle).length}`,
        `Total de registros: ${getTotalRecords(bundle)}`,
        `Total de anexos baixados: ${totalDownloaded}${totalFailed ? ` (falharam: ${totalFailed})` : ""}`,
        "",
        "Anexos por bucket:",
        ...STORAGE_BUCKETS.map((b) => {
          const r = bucketReport[b.id] || { downloaded: 0, failed: 0 };
          return `  - /${b.folder}/  (bucket=${b.id}): ${r.downloaded} arquivo(s)${r.failed ? ` · ${r.failed} falharam` : ""}`;
        }),
        "",
        "Conteúdo:",
        `- ${jsonFilename}: bundle completo com dados de TODOS os módulos e preferências locais`,
        "- /<bucket>/manifest.json: mapeamento de cada arquivo restaurado para seu registro original",
        "",
        "POLÍTICA ZERO-RETENÇÃO (efetiva 01/05/2026):",
        "Após essa data, o servidor não armazena mais dados pessoais.",
        "Mantenha sempre uma cópia ATUALIZADA deste backup. Sem ele, não há como restaurar.",
        "",
        "ATENÇÃO: este arquivo contém dados sensíveis. Guarde em local seguro (criptografado de preferência).",
      ].join("\n");
      zip.file("README.txt", readme);

      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = buildFilename(bundle, "zip");
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      const timestamp = new Date().toISOString();
      localStorage.setItem(LAST_BACKUP_ZIP_KEY, timestamp);
      localStorage.setItem(LAST_BACKUP_KEY, timestamp);
      setLastZip(timestamp);
      setLastLocal(timestamp);
      toast.success(`ZIP completo gerado: ${totalDownloaded} anexo(s) de ${STORAGE_BUCKETS.length} buckets`);
    } catch (error: any) {
      toast.error("Falha ao gerar ZIP: " + (error?.message ?? "erro"));
    } finally {
      setZipping(false);
    }
  };

  const handleRestoreFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setParsingRestore(true);
    try {
      const parsed = await parseBackupFile(file);
      setRestoreFile(parsed);
      setBundle(parsed.bundle);
      toast.success(`Arquivo carregado: ${parsed.fileName}`);
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível ler o arquivo de backup.");
      setRestoreFile(null);
    } finally {
      setParsingRestore(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreFile) return;

    setRestoring(true);
    try {
      const { data: userRes, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userRes.user) throw new Error("Você precisa estar autenticado.");
      const userId = userRes.user.id;
      const tables = buildRestoreOrder(
        getIncludedTables(restoreFile.bundle).filter((table) => Array.isArray(restoreFile.bundle.data[table]) && !SKIP_RESTORE_TABLES.has(table))
      );

      let restoredRows = 0;
      let restoredTables = 0;
      const failedTables: string[] = [];

      for (let index = 0; index < tables.length; index++) {
        const table = tables[index];
        const sourceRows = restoreFile.bundle.data[table];
        if (!Array.isArray(sourceRows) || sourceRows.length === 0) continue;

        setProgress({ current: index + 1, total: tables.length, table: `restaurando ${table}` });

        try {
          let rows = sourceRows.map((row) => normalizeRowForUser(row, userId));

          if (table === "finance_documents" && restoreFile.pdfsByDocumentId.size) {
            const uploadedDocs: Record<string, any>[] = [];
            for (let docIndex = 0; docIndex < rows.length; docIndex++) {
              const row = rows[docIndex];
              const fileEntry = row.id ? restoreFile.pdfsByDocumentId.get(row.id) : undefined;
              if (fileEntry) {
                const ext = fileEntry.name.split(".").pop()?.toLowerCase() || row.file_name?.split(".").pop()?.toLowerCase() || "pdf";
                const targetPath = `${userId}/restored_${Date.now()}_${row.id || docIndex}.${ext}`;
                const { error } = await supabase.storage
                  .from("finance-documents")
                  .upload(targetPath, fileEntry.blob, {
                    upsert: true,
                    contentType: fileEntry.blob.type || row.mime_type || "application/pdf",
                  });
                if (error) throw error;
                row.storage_path = targetPath;
              }
              uploadedDocs.push(row);
            }
            rows = uploadedDocs;
          }

          await uploadRows(table, rows);
          restoredRows += rows.length;
          restoredTables++;
        } catch (error: any) {
          console.error(`Falha ao restaurar ${table}:`, error);
          failedTables.push(table);
        }
      }

      applyLocalPreferences(restoreFile.bundle.local_preferences);
      await queryClient.invalidateQueries();
      setProgress(null);

      const timestamp = new Date().toISOString();
      localStorage.setItem(LAST_RESTORE_KEY, timestamp);
      setLastRestore(timestamp);

      if (!restoredTables) {
        throw new Error("Nenhuma tabela pôde ser restaurada com esse arquivo.");
      }

      if (failedTables.length) {
        toast.warning(`Restauração parcial: ${restoredTables} tabela(s) concluídas. Falhas em: ${failedTables.join(", ")}`);
      } else {
        toast.success(`Restauração concluída: ${restoredRows} registro(s) persistidos.`);
      }

      window.setTimeout(() => window.location.reload(), 1400);
    } catch (error: any) {
      setProgress(null);
      toast.error("Falha ao restaurar backup: " + (error?.message ?? "erro desconhecido"));
    } finally {
      setRestoring(false);
    }
  };

  const toggleWeeklyReminder = (value: boolean) => {
    setWeeklyReminder(value);
    localStorage.setItem(WEEKLY_REMINDER_KEY, value ? "1" : "0");
    toast.success(value ? "Lembrete semanal ativado" : "Lembrete semanal desativado");
  };

  const totalRecords = useMemo(() => getTotalRecords(bundle), [bundle]);
  const approxSize = useMemo(() => (bundle ? new Blob([JSON.stringify(bundle)]).size : 0), [bundle]);
  const restoreSummary = useMemo(() => {
    if (!restoreFile) return null;
    return {
      tables: getIncludedTables(restoreFile.bundle).length,
      records: getTotalRecords(restoreFile.bundle),
      pdfs: restoreFile.pdfsByDocumentId.size,
    };
  }, [restoreFile]);

  const content = (
    <div id="backup-completo-section" className="space-y-4 scroll-mt-20">
      <Alert className="border-destructive/40 bg-destructive/5">
        <AlertCircle className="w-4 h-4 text-destructive" />
        <AlertTitle className="text-sm">Prazo final: 01/05/2026</AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Até <strong>01 de maio de 2026</strong>, cada usuário deve manter seu <strong>backup físico</strong> atualizado.
          Depois desse prazo, o servidor não armazena mais nenhum dado pessoal: ao entrar, o usuário levanta seu backup;
          ao sair, o sistema oferece atualizá-lo. Política de <strong>zero retenção no servidor</strong>.
        </AlertDescription>
      </Alert>

      <Alert className="border-primary/30 bg-primary/5">
        <ShieldCheck className="w-4 h-4 text-primary" />
        <AlertTitle className="text-sm">Backup e restauração 100% locais</AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          O backup é gerado e restaurado no seu navegador em <strong>JSON</strong> ou <strong>ZIP</strong>.
          Ao restaurar, os dados e configurações voltam a ser gravados normalmente e permanecem salvos para uso contínuo.
          Para restaurar anexos financeiros, prefira o <strong>ZIP</strong>.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" /> Último JSON local
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastLocal ? (
              <p className="text-xs text-foreground">{format(new Date(lastLocal), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Nenhum backup local registrado.</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileArchive className="w-4 h-4 text-primary" /> Último ZIP (com anexos)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastZip ? (
              <p className="text-xs text-foreground">{format(new Date(lastZip), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Nenhum ZIP gerado ainda.</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-primary" /> Última restauração
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastRestore ? (
              <p className="text-xs text-foreground">{format(new Date(lastRestore), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Nenhuma restauração registrada.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BellRing className="w-4 h-4 text-primary" /> Lembrete semanal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <Label htmlFor="weekly-reminder" className="text-xs">
                Avisar quando passar 7 dias sem backup físico
              </Label>
              <p className="text-[10px] text-muted-foreground">
                Mostra um alerta quando seu último JSON ou ZIP estiver desatualizado.
              </p>
            </div>
            <Switch id="weekly-reminder" checked={weeklyReminder} onCheckedChange={toggleWeeklyReminder} />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileJson className="w-4 h-4 text-primary" /> Gerar backup físico
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Inclui seus dados do sistema, preferências locais importantes e, no ZIP, também os documentos financeiros anexados.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleGenerate} disabled={generating} size="sm" className="gap-1.5">
              {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <DatabaseBackup className="w-3.5 h-3.5" />}
              {generating ? "Gerando..." : "Gerar backup agora"}
            </Button>

            {bundle && (
              <>
                <Badge variant="outline" className="text-[10px] gap-1 border-primary/40 text-primary">
                  <CheckCircle2 className="w-3 h-3" /> Pronto
                </Badge>
                <span className="text-[10px] text-muted-foreground">
                  {totalRecords} registros · {getIncludedTables(bundle).length} tabelas · {fmtSize(approxSize)}
                </span>
              </>
            )}
          </div>

          {progress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>
                  Processando: <code className="text-foreground">{progress.table}</code>
                </span>
                <span>{progress.current}/{progress.total}</span>
              </div>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
              </div>
            </div>
          )}

          {bundle && (
            <>
              <Separator />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button onClick={handleDownloadLocal} variant="outline" size="sm" className="gap-1.5 justify-start">
                  <Download className="w-3.5 h-3.5" /> Baixar JSON local
                </Button>
                <Button onClick={handleDownloadZip} disabled={zipping} variant="outline" size="sm" className="gap-1.5 justify-start">
                  {zipping ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileArchive className="w-3.5 h-3.5" />}
                  {zipping ? "Empacotando..." : "Baixar ZIP (JSON + anexos)"}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Nome sugerido: <code className="text-foreground">{buildFilename(bundle)}</code> · para restaurar anexos financeiros, use o ZIP.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Upload className="w-4 h-4 text-primary" /> Levantar backup salvo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Selecione um <strong>JSON</strong> ou <strong>ZIP</strong> já exportado para reaproveitar os dados e continuar usando o sistema normalmente.
          </p>

          <Input type="file" accept=".json,.zip,application/json,application/zip" onChange={handleRestoreFileChange} disabled={parsingRestore || restoring} className="bg-secondary border-border" />

          {restoreFile && restoreSummary && (
            <div className="rounded-md border border-border bg-secondary/30 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-[10px] uppercase">{restoreFile.mode}</Badge>
                <span className="text-xs text-foreground font-medium break-all">{restoreFile.fileName}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                <p>Versão: <span className="text-foreground">{restoreFile.bundle.meta.version}</span></p>
                <p>Gerado em: <span className="text-foreground">{format(new Date(restoreFile.bundle.meta.generated_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span></p>
                <p>Tabelas: <span className="text-foreground">{restoreSummary.tables}</span></p>
                <p>Registros: <span className="text-foreground">{restoreSummary.records}</span></p>
                <p>Anexos no arquivo: <span className="text-foreground">{restoreSummary.pdfs}</span></p>
                <p>Preferências locais: <span className="text-foreground">{Object.keys(restoreFile.bundle.local_preferences || {}).length}</span></p>
              </div>
              {restoreFile.mode === "json" && ((restoreFile.bundle.data.finance_documents as any[]) || []).length > 0 && (
                <p className="text-[10px] text-muted-foreground">
                  Este JSON restaura os dados estruturados. Para reconstituir os anexos financeiros também, use o ZIP correspondente.
                </p>
              )}
            </div>
          )}

          <Button onClick={handleRestore} disabled={!restoreFile || parsingRestore || restoring} size="sm" className="gap-1.5">
            {parsingRestore || restoring ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            {parsingRestore ? "Lendo arquivo..." : restoring ? "Restaurando..." : "Restaurar dados e configurações"}
          </Button>

          <p className="text-[10px] text-muted-foreground">
            A restauração persiste os dados novamente no sistema e reaplica preferências locais do usuário. Ao concluir, a tela recarrega para refletir tudo corretamente.
          </p>
        </CardContent>
      </Card>

      {bundle && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Conteúdo do bundle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 text-[10px]">
              {Object.entries(bundle.meta.table_counts)
                .sort(([, a], [, b]) => Number(b) - Number(a))
                .map(([table, count]) => (
                  <div key={table} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-secondary/40 border border-border/50">
                    <span className="text-muted-foreground truncate">{table}</span>
                    <span className="text-foreground font-semibold tabular-nums">{count}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <ModulePageLayout
      title="Backup Completo"
      subtitle="Exporte e restaure seus dados em JSON ou ZIP local"
      icon={DatabaseBackup}
      colorClass="module-finance"
    >
      {content}
    </ModulePageLayout>
  );
}
