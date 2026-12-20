/**
 * Backup e restauração cifrada (.oncbackup) 100% local.
 * Criptografia: AES-256-GCM com chave derivada via PBKDF2-SHA256 (>= 210.000 iterações).
 * Validação rigorosa ANTES de tocar qualquer dado no IndexedDB:
 * se a senha estiver errada ou o arquivo estiver corrompido/adulterado,
 * nenhum dado existente é apagado ou alterado.
 */

import {
  CURRENT_SCHEMA_VERSION,
  ensureDatabaseReady,
  exportRawSnapshot,
  getAllFiles,
  getAllRows,
  getSchemaVersion,
  putFile,
  putRow,
  replaceAllRawData,
  runBatchWrite,
  runSchemaMigrations,
  setMeta,
  type FileRecord,
  type RowRecord,
} from "./localDb";

export const ONCB_MAGIC = "ONCB" as const;
export const ONCB_FORMAT_VERSION = 1;
export const ONCB_MIN_ITERATIONS = 210_000;
export const ONCB_DEFAULT_ITERATIONS = 210_000;
export const APP_VERSION = "1.0.0";

export interface BackupManifest {
  formatVersion: number;
  appVersion: string;
  schemaVersion: number;
  createdAt: string;
  tableCounts: Record<string, number>;
  totalRows: number;
  totalFiles: number;
  sha256: string;
}

export interface BackupSerializedFile {
  bucket: string;
  path: string;
  type: string;
  updated_at: string;
  dataBase64: string;
}

export interface BackupPlainPayload {
  manifest: Omit<BackupManifest, "sha256">;
  tables: Record<string, Record<string, any>[]>;
  files: BackupSerializedFile[];
  preferences: Record<string, string>;
}

export interface EncryptedBackupEnvelope {
  magic: typeof ONCB_MAGIC;
  formatVersion: number;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  cipher: "AES-256-GCM";
  salt: string;
  iv: string;
  sha256: string;
  ciphertext: string;
}

export interface BackupValidationResult {
  valid: true;
  manifest: BackupManifest;
  payload: BackupPlainPayload;
}

export interface RestoreReport {
  mode: "replace" | "merge";
  tablesRestored: number;
  rowsRestored: number;
  filesRestored: number;
  schemaVersion: number;
}

const EXCLUDED_PREF_PREFIXES = ["onc-offline-session", "sb-", "supabase."];

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Hex(data: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function deriveAesKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    usage,
  );
}

function buildAad(header: Pick<EncryptedBackupEnvelope, "magic" | "formatVersion" | "kdf" | "iterations" | "cipher" | "salt" | "iv" | "sha256">): Uint8Array<ArrayBuffer> {
  const str = [
    header.magic,
    header.formatVersion,
    header.kdf,
    header.iterations,
    header.cipher,
    header.salt,
    header.iv,
    header.sha256,
  ].join("|");
  const encoded = new TextEncoder().encode(str);
  const buf = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  buf.set(encoded);
  return buf;
}

function collectSafePreferences(): Record<string, string> {
  const prefs: Record<string, string> = {};
  if (typeof localStorage === "undefined") return prefs;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (EXCLUDED_PREF_PREFIXES.some((p) => key.startsWith(p))) continue;
      const val = localStorage.getItem(key);
      if (val !== null) prefs[key] = val;
    }
  } catch {
    /* ignore */
  }
  return prefs;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const ab = await blob.arrayBuffer();
  return toBase64(new Uint8Array(ab));
}

export async function exportEncryptedBackup(
  password: string,
  iterations: number = ONCB_DEFAULT_ITERATIONS,
): Promise<{ blob: Blob; envelopeText: string; filename: string; manifest: BackupManifest }> {
  if (!password || password.length < 6) {
    throw new Error("A senha do backup deve ter pelo menos 6 caracteres.");
  }
  if (iterations < ONCB_MIN_ITERATIONS) {
    throw new Error(`O número de iterações PBKDF2 deve ser no mínimo ${ONCB_MIN_ITERATIONS}.`);
  }

  await ensureDatabaseReady();
  const [rows, files, schemaVersion] = await Promise.all([
    getAllRows(),
    getAllFiles(),
    getSchemaVersion(),
  ]);

  const tables: Record<string, Record<string, any>[]> = {};
  const tableCounts: Record<string, number> = {};
  for (const row of rows) {
    if (!tables[row.table]) tables[row.table] = [];
    tables[row.table].push(row.data);
  }
  for (const [table, items] of Object.entries(tables)) {
    tableCounts[table] = items.length;
  }

  const serializedFiles: BackupSerializedFile[] = [];
  for (const f of files) {
    serializedFiles.push({
      bucket: f.bucket,
      path: f.path,
      type: f.type,
      updated_at: f.updated_at,
      dataBase64: await blobToBase64(f.blob),
    });
  }

  const createdAt = new Date().toISOString();
  const payload: BackupPlainPayload = {
    manifest: {
      formatVersion: ONCB_FORMAT_VERSION,
      appVersion: APP_VERSION,
      schemaVersion,
      createdAt,
      tableCounts,
      totalRows: rows.length,
      totalFiles: serializedFiles.length,
    },
    tables,
    files: serializedFiles,
    preferences: collectSafePreferences(),
  };

  const plainBytesRaw = new TextEncoder().encode(JSON.stringify(payload));
  const plainBytes = new Uint8Array(new ArrayBuffer(plainBytesRaw.byteLength));
  plainBytes.set(plainBytesRaw);
  const sha256 = await sha256Hex(plainBytes);

  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);

  const saltB64 = toBase64(salt);
  const ivB64 = toBase64(iv);

  const headerPart = {
    magic: ONCB_MAGIC,
    formatVersion: ONCB_FORMAT_VERSION,
    kdf: "PBKDF2-SHA256" as const,
    iterations,
    cipher: "AES-256-GCM" as const,
    salt: saltB64,
    iv: ivB64,
    sha256,
  };

  const key = await deriveAesKey(password, salt, iterations, ["encrypt"]);
  const encryptedBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: buildAad(headerPart) },
    key,
    plainBytes,
  );

  const envelope: EncryptedBackupEnvelope = {
    ...headerPart,
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
  };

  const envelopeText = JSON.stringify(envelope);
  const blob = new Blob([envelopeText], { type: "application/octet-stream" });
  const dateStamp = createdAt.slice(0, 10);
  const filename = `ordem-no-caos-${dateStamp}.oncbackup`;

  await setMeta("last_backup_at", createdAt);
  await setMeta("changes_since_backup", 0);

  return {
    blob,
    envelopeText,
    filename,
    manifest: { ...payload.manifest, sha256 },
  };
}

async function readInputAsText(input: Blob | Uint8Array | string): Promise<string> {
  if (typeof input === "string") return input;
  if (input instanceof Uint8Array) return new TextDecoder("utf-8", { fatal: true }).decode(input);
  return await input.text();
}

export async function validateEncryptedBackup(
  input: Blob | Uint8Array | string,
  password: string,
): Promise<BackupValidationResult> {
  if (!password) {
    throw new Error("Informe a senha do backup para validar ou restaurar.");
  }

  let rawText: string;
  try {
    rawText = await readInputAsText(input);
  } catch {
    throw new Error("Arquivo de backup ilegível ou corrompido.");
  }

  let env: EncryptedBackupEnvelope;
  try {
    env = JSON.parse(rawText) as EncryptedBackupEnvelope;
  } catch {
    throw new Error("Formato de arquivo inválido. Esperado um arquivo .oncbackup válido.");
  }

  if (!env || env.magic !== ONCB_MAGIC) {
    throw new Error("Assinatura de backup inválida (cabeçalho ONCB ausente).");
  }
  if (env.formatVersion !== ONCB_FORMAT_VERSION) {
    throw new Error(`Versão de formato de backup não suportada: ${env.formatVersion}.`);
  }
  if (env.kdf !== "PBKDF2-SHA256" || env.cipher !== "AES-256-GCM") {
    throw new Error("Algoritmo criptográfico do backup não reconhecido.");
  }
  if (typeof env.iterations !== "number" || env.iterations < ONCB_MIN_ITERATIONS) {
    throw new Error("Parâmetros de derivação de chave abaixo do mínimo seguro.");
  }
  if (!env.salt || !env.iv || !env.ciphertext || !env.sha256) {
    throw new Error("Arquivo de backup incompleto.");
  }

  let salt: Uint8Array<ArrayBuffer>;
  let iv: Uint8Array<ArrayBuffer>;
  let ciphertext: Uint8Array<ArrayBuffer>;
  try {
    salt = fromBase64(env.salt);
    iv = fromBase64(env.iv);
    ciphertext = fromBase64(env.ciphertext);
  } catch {
    throw new Error("Dados criptografados corrompidos no arquivo de backup.");
  }

  const key = await deriveAesKey(password, salt, env.iterations, ["decrypt"]);
  let decryptedBuf: ArrayBuffer;
  try {
    decryptedBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: buildAad(env) },
      key,
      ciphertext,
    );
  } catch {
    throw new Error("Senha incorreta ou arquivo de backup adulterado.");
  }

  const decryptedBytes = new Uint8Array(decryptedBuf);
  const actualSha256 = await sha256Hex(decryptedBytes);
  if (actualSha256 !== env.sha256) {
    throw new Error("Falha na verificação de integridade (SHA-256 divergente).");
  }

  let payload: BackupPlainPayload;
  try {
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decryptedBytes)) as BackupPlainPayload;
  } catch {
    throw new Error("Conteúdo interno do backup corrompido.");
  }

  if (!payload?.manifest || !payload?.tables || typeof payload.tables !== "object") {
    throw new Error("Estrutura interna do backup inválida.");
  }
  if (payload.manifest.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Este backup foi gerado por uma versão mais nova do app (esquema ${payload.manifest.schemaVersion}). Atualize o Ordem no Caos antes de restaurar.`,
    );
  }

  return {
    valid: true,
    manifest: { ...payload.manifest, sha256: actualSha256 },
    payload,
  };
}

export async function restoreEncryptedBackup(
  input: Blob | Uint8Array | string,
  password: string,
  mode: "replace" | "merge" = "replace",
): Promise<RestoreReport> {
  // 1. Valida e decifra TUDO antes de tocar no banco atual
  const validated = await validateEncryptedBackup(input, password);
  const { payload, manifest } = validated;

  // 2. Snapshot de segurança do estado atual antes de aplicar
  const safetySnapshot = await exportRawSnapshot();

  try {
    let rowsRestored = 0;
    let filesRestored = 0;
    const tableNames = Object.keys(payload.tables);

    if (mode === "replace") {
      const nextRows: RowRecord[] = [];
      for (const table of tableNames) {
        for (const item of payload.tables[table] || []) {
          const id = String(item.id);
          nextRows.push({ key: `${table}\0${id}`, table, id, data: item });
          rowsRestored++;
        }
      }
      const nextFiles: FileRecord[] = [];
      for (const f of payload.files || []) {
        const bytes = fromBase64(f.dataBase64);
        nextFiles.push({
          key: `${f.bucket}\0${f.path}`,
          bucket: f.bucket,
          path: f.path,
          blob: new Blob([bytes], { type: f.type || "application/octet-stream" }),
          type: f.type || "application/octet-stream",
          updated_at: f.updated_at,
        });
        filesRestored++;
      }

      // Preserva auth e pin_lock_config atuais
      const preservedMeta = safetySnapshot.meta.filter(
        (m) => m.key === "pin_lock_config",
      );
      preservedMeta.push({ key: "schema_version", value: manifest.schemaVersion });
      preservedMeta.push({ key: "last_restore_at", value: new Date().toISOString() });

      await replaceAllRawData({
        rows: nextRows,
        files: nextFiles,
        auth: safetySnapshot.auth,
        meta: preservedMeta,
      });
    } else {
      // Modo merge: mantém o registro com updated_at mais recente por (table, id)
      const existingRows = await getAllRows();
      const existingMap = new Map<string, RowRecord>();
      for (const r of existingRows) existingMap.set(r.key, r);

      const ops: Array<{ type: "put"; table: string; data: Record<string, any> }> = [];
      for (const table of tableNames) {
        for (const item of payload.tables[table] || []) {
          const id = String(item.id);
          const key = `${table}\0${id}`;
          const cur = existingMap.get(key);
          const curUpdated = String(cur?.data?.updated_at || "");
          const incomingUpdated = String(item.updated_at || "");
          if (!cur || incomingUpdated >= curUpdated) {
            ops.push({ type: "put", table, data: item });
            rowsRestored++;
          }
        }
      }
      if (ops.length > 0) await runBatchWrite(ops);

      for (const f of payload.files || []) {
        const bytes = fromBase64(f.dataBase64);
        await putFile({
          bucket: f.bucket,
          path: f.path,
          blob: new Blob([bytes], { type: f.type || "application/octet-stream" }),
          type: f.type || "application/octet-stream",
          updated_at: f.updated_at,
        });
        filesRestored++;
      }
      await setMeta("last_restore_at", new Date().toISOString());
    }

    // Aplica preferências seguras
    if (typeof localStorage !== "undefined" && payload.preferences) {
      try {
        for (const [k, v] of Object.entries(payload.preferences)) {
          if (EXCLUDED_PREF_PREFIXES.some((p) => k.startsWith(p))) continue;
          localStorage.setItem(k, v);
        }
      } catch {
        /* ignore */
      }
    }

    // Roda migrações caso o backup seja de esquema mais antigo
    const finalSchema = await runSchemaMigrations();

    return {
      mode,
      tablesRestored: tableNames.length,
      rowsRestored,
      filesRestored,
      schemaVersion: finalSchema,
    };
  } catch (err) {
    // Rollback automático em caso de qualquer erro durante a aplicação
    try {
      await replaceAllRawData(safetySnapshot);
    } catch {
      /* preserve original error */
    }
    throw err;
  }
}

export function suggestBackupPassphrase(): string {
  const words = [
    "mar", "nuvem", "rio", "pedra", "sol", "vento", "folha", "ponte",
    "porto", "chave", "mapa", "norte", "farol", "campo", "serra", "lago",
    "terra", "areia", "chuva", "brisa", "trilha", "casa", "mesa", "livro",
    "cafe", "cedro", "palma", "bambu", "ouro", "prata", "cobre", "ferro",
  ];
  const random = new Uint32Array(5);
  crypto.getRandomValues(random);
  return Array.from(random)
    .map((n) => words[n % words.length])
    .join("-");
}
