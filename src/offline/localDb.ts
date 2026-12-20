/**
 * Banco local do Ordem no Caos (IndexedDB versionado).
 * Sem fallback silencioso para memória: se o IndexedDB falhar ou estiver indisponível,
 * o erro é propagado explicitamente para proteger o usuário contra perda silenciosa de dados.
 */

export const DB_NAME = "onc-offline";
export const DB_VERSION = 1;
export const CURRENT_SCHEMA_VERSION = 2;

export class StorageUnavailableError extends Error {
  public readonly causeError?: unknown;
  constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = "StorageUnavailableError";
    this.causeError = causeError;
  }
}

export class SchemaVersionTooNewError extends Error {
  public readonly foundVersion: number;
  public readonly supportedVersion: number;
  constructor(foundVersion: number, supportedVersion: number) {
    super(
      `O banco local está na versão ${foundVersion}, mas este aplicativo suporta até a versão ${supportedVersion}. Atualize o aplicativo ou exporte um backup.`,
    );
    this.name = "SchemaVersionTooNewError";
    this.foundVersion = foundVersion;
    this.supportedVersion = supportedVersion;
  }
}

export type RowRecord = { key: string; table: string; id: string; data: Record<string, any> };
export type FileRecord = {
  key: string;
  bucket: string;
  path: string;
  blob: Blob;
  type: string;
  updated_at: string;
};
export type AuthRecord = {
  id: string;
  email: string | null;
  password_hash: string | null;
  salt: string | null;
  display_name: string;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
};

export type BatchOperation =
  | { type: "put"; table: string; data: Record<string, any> }
  | { type: "delete"; table: string; id: string };

export type RawDatabaseSnapshot = {
  rows: RowRecord[];
  files: FileRecord[];
  auth: AuthRecord[];
  meta: Array<{ key: string; value: unknown }>;
};

export type StorageErrorListener = (error: Error | null) => void;

const rowCache = new Map<string, RowRecord[]>();
const storageErrorListeners = new Set<StorageErrorListener>();
let lastStorageError: Error | null = null;
let dbPromise: Promise<IDBDatabase> | null = null;
let migrationPromise: Promise<number> | null = null;

const rowKey = (table: string, id: string) => `${table}\0${id}`;
const fileKey = (bucket: string, path: string) => `${bucket}\0${path}`;

function notifyStorageError(err: Error | null) {
  lastStorageError = err;
  for (const listener of storageErrorListeners) {
    try {
      listener(err);
    } catch {
      /* ignore listener errors */
    }
  }
}

export function subscribeStorageError(listener: StorageErrorListener): () => void {
  storageErrorListeners.add(listener);
  if (lastStorageError) listener(lastStorageError);
  return () => {
    storageErrorListeners.delete(listener);
  };
}

export function getLastStorageError(): Error | null {
  return lastStorageError;
}

export function clearRowCache(table?: string) {
  if (table) rowCache.delete(table);
  else rowCache.clear();
}

function getIndexedDB(): IDBFactory {
  try {
    if (typeof indexedDB !== "undefined" && indexedDB !== null) {
      return indexedDB;
    }
  } catch (err) {
    const wrapped = new StorageUnavailableError(
      "O armazenamento local (IndexedDB) não está acessível neste navegador ou janela privada.",
      err,
    );
    notifyStorageError(wrapped);
    throw wrapped;
  }
  const wrapped = new StorageUnavailableError(
    "O armazenamento local (IndexedDB) não está disponível neste ambiente. Os dados não podem ser salvos com segurança.",
  );
  notifyStorageError(wrapped);
  throw wrapped;
}

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const idb = getIndexedDB();
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = idb.open(DB_NAME, DB_VERSION);
    } catch (err) {
      dbPromise = null;
      const wrapped = new StorageUnavailableError(
        "Não foi possível abrir o banco local (IndexedDB).",
        err,
      );
      notifyStorageError(wrapped);
      reject(wrapped);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("rows")) {
        const rows = db.createObjectStore("rows", { keyPath: "key" });
        rows.createIndex("by_table", "table", { unique: false });
      }
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files", { keyPath: "key" });
      if (!db.objectStoreNames.contains("auth")) db.createObjectStore("auth", { keyPath: "id" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
    };
    req.onsuccess = () => {
      notifyStorageError(null);
      resolve(req.result);
    };
    req.onerror = () => {
      dbPromise = null;
      const wrapped = new StorageUnavailableError(
        "Falha ao abrir o banco local (IndexedDB). Verifique as permissões de armazenamento do aparelho.",
        req.error,
      );
      notifyStorageError(wrapped);
      reject(wrapped);
    };
    req.onblocked = () => {
      dbPromise = null;
      const wrapped = new StorageUnavailableError(
        "O banco local está bloqueado por outra aba aberta. Feche outras abas do Ordem no Caos e tente novamente.",
      );
      notifyStorageError(wrapped);
      reject(wrapped);
    };
  });
  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  storeName: "rows" | "files" | "auth" | "meta",
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => Promise<T> | T,
): Promise<T> {
  const db = await openDb();
  try {
    const tx = db.transaction(storeName, mode);
    const result = await fn(tx.objectStore(storeName));
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return result;
  } catch (err) {
    if (err instanceof StorageUnavailableError) throw err;
    const wrapped = new StorageUnavailableError(
      `Erro ao ${mode === "readonly" ? "ler" : "gravar"} no armazenamento local (IndexedDB).`,
      err,
    );
    notifyStorageError(wrapped);
    throw wrapped;
  }
}

export async function getAllRows(): Promise<RowRecord[]> {
  return withStore("rows", "readonly", (store) => requestToPromise(store.getAll()));
}

export async function getRowsByTable(table: string): Promise<RowRecord[]> {
  const cached = rowCache.get(table);
  if (cached) return cached;
  const rows = await withStore("rows", "readonly", (store) => {
    const index = store.index("by_table");
    return requestToPromise(index.getAll(IDBKeyRange.only(table)));
  });
  rowCache.set(table, rows);
  return rows;
}

export async function putRow(table: string, data: Record<string, any>): Promise<void> {
  const id = String(data.id);
  const rec: RowRecord = { key: rowKey(table, id), table, id, data };
  await withStore("rows", "readwrite", (store) => requestToPromise(store.put(rec)));
  rowCache.delete(table);
}

export async function deleteRow(table: string, id: string): Promise<void> {
  const key = rowKey(table, id);
  await withStore("rows", "readwrite", (store) => requestToPromise(store.delete(key)));
  rowCache.delete(table);
}

export async function runBatchWrite(ops: BatchOperation[]): Promise<void> {
  if (ops.length === 0) return;
  const touchedTables = new Set<string>();
  await withStore("rows", "readwrite", (store) => {
    for (const op of ops) {
      touchedTables.add(op.table);
      if (op.type === "put") {
        const id = String(op.data.id);
        const rec: RowRecord = { key: rowKey(op.table, id), table: op.table, id, data: op.data };
        store.put(rec);
      } else {
        store.delete(rowKey(op.table, op.id));
      }
    }
  });
  for (const t of touchedTables) rowCache.delete(t);
}

export async function getAllFiles(): Promise<FileRecord[]> {
  return withStore("files", "readonly", (store) => requestToPromise(store.getAll()));
}

export async function putFile(rec: Omit<FileRecord, "key">): Promise<void> {
  const full: FileRecord = { ...rec, key: fileKey(rec.bucket, rec.path) };
  await withStore("files", "readwrite", (store) => requestToPromise(store.put(full)));
}

export async function deleteFile(bucket: string, path: string): Promise<void> {
  const key = fileKey(bucket, path);
  await withStore("files", "readwrite", (store) => requestToPromise(store.delete(key)));
}

export async function getAllAuth(): Promise<AuthRecord[]> {
  return withStore("auth", "readonly", (store) => requestToPromise(store.getAll()));
}

export async function putAuth(rec: AuthRecord): Promise<void> {
  await withStore("auth", "readwrite", (store) => requestToPromise(store.put(rec)));
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const row = await withStore("meta", "readonly", (store) =>
    requestToPromise(store.get(key) as IDBRequest<{ key: string; value: T } | undefined>),
  );
  return row?.value ?? null;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await withStore("meta", "readwrite", (store) => requestToPromise(store.put({ key, value })));
}

export async function getAllMeta(): Promise<Array<{ key: string; value: unknown }>> {
  return withStore("meta", "readonly", (store) => requestToPromise(store.getAll()));
}

export async function exportRawSnapshot(): Promise<RawDatabaseSnapshot> {
  const [rows, files, auth, meta] = await Promise.all([
    getAllRows(),
    getAllFiles(),
    getAllAuth(),
    getAllMeta(),
  ]);
  return { rows, files, auth, meta };
}

export async function replaceAllRawData(snapshot: RawDatabaseSnapshot): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(["rows", "files", "auth", "meta"], "readwrite");
  const rowsStore = tx.objectStore("rows");
  const filesStore = tx.objectStore("files");
  const authStore = tx.objectStore("auth");
  const metaStore = tx.objectStore("meta");

  rowsStore.clear();
  filesStore.clear();
  authStore.clear();
  metaStore.clear();

  for (const r of snapshot.rows) rowsStore.put(r);
  for (const f of snapshot.files) filesStore.put(f);
  for (const a of snapshot.auth) authStore.put(a);
  for (const m of snapshot.meta) metaStore.put(m);

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  clearRowCache();
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}

export async function getStorageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean }> {
  let usage = 0;
  let quota = 0;
  let persisted = false;
  try {
    if (typeof navigator !== "undefined" && navigator.storage) {
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        usage = est.usage ?? 0;
        quota = est.quota ?? 0;
      }
      if (navigator.storage.persisted) {
        persisted = await navigator.storage.persisted();
      }
    }
  } catch {
    /* ignore */
  }
  return { usage, quota, persisted };
}

// ============================================================================
// Migrações versionadas de esquema (schema_version no store meta)
// ============================================================================

const OBSOLETE_TABLE_PREFIXES = [
  "wonc_",
  "health_",
  "travel_",
  "forum_",
  "news_",
  "conselho_",
  "liquidity_",
  "stablecoin_",
  "signal_",
];

export interface SchemaMigration {
  version: number;
  name: string;
  up: () => Promise<void>;
}

export const SCHEMA_MIGRATIONS: SchemaMigration[] = [
  {
    version: 1,
    name: "0001-inicializacao-schema",
    up: async () => {
      const createdAt = await getMeta<string>("db_created_at");
      if (!createdAt) {
        await setMeta("db_created_at", new Date().toISOString());
      }
    },
  },
  {
    version: 2,
    name: "0002-corte-modulos-e-5-pilares",
    up: async () => {
      // Exporta registros de módulos removidos para meta antes de limpar as tabelas obsoletas
      const allRows = await getAllRows();
      const removedRows = allRows.filter((r) =>
        OBSOLETE_TABLE_PREFIXES.some((prefix) => r.table.startsWith(prefix)),
      );
      if (removedRows.length > 0) {
        await setMeta("legacy_cut_export_v2", {
          exportedAt: new Date().toISOString(),
          count: removedRows.length,
          rows: removedRows,
        });
        await runBatchWrite(
          removedRows.map((r) => ({ type: "delete", table: r.table, id: r.id })),
        );
      }
      const changeCounter = await getMeta<number>("changes_since_backup");
      if (changeCounter === null) {
        await setMeta("changes_since_backup", 0);
      }
    },
  },
];

export async function getSchemaVersion(): Promise<number> {
  const v = await getMeta<number>("schema_version");
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export async function runSchemaMigrations(
  customMigrations: SchemaMigration[] = SCHEMA_MIGRATIONS,
  targetVersion: number = CURRENT_SCHEMA_VERSION,
): Promise<number> {
  const current = await getSchemaVersion();
  if (current > targetVersion) {
    throw new SchemaVersionTooNewError(current, targetVersion);
  }
  if (current === targetVersion) {
    return current;
  }

  // Backup automático antes de migrar
  const preSnapshot = await exportRawSnapshot();

  const pending = customMigrations
    .filter((m) => m.version > current && m.version <= targetVersion)
    .sort((a, b) => a.version - b.version);

  try {
    for (const mig of pending) {
      await mig.up();
      await setMeta("schema_version", mig.version);
    }
    if (pending.length === 0 || (await getSchemaVersion()) < targetVersion) {
      await setMeta("schema_version", targetVersion);
    }
    return targetVersion;
  } catch (err) {
    // Rollback automático para o estado anterior à migração
    try {
      await replaceAllRawData(preSnapshot);
    } catch {
      /* if rollback itself fails, preserve original error */
    }
    throw err;
  }
}

export async function ensureDatabaseReady(): Promise<number> {
  if (!migrationPromise) {
    migrationPromise = runSchemaMigrations().catch((err) => {
      migrationPromise = null;
      throw err;
    });
  }
  return migrationPromise;
}

export async function resetOfflineStore(): Promise<void> {
  clearRowCache();
  migrationPromise = null;
  notifyStorageError(null);
  if (dbPromise) {
    try {
      (await dbPromise).close();
    } catch {
      /* ignore */
    }
    dbPromise = null;
  }
  if (typeof indexedDB !== "undefined" && indexedDB !== null) {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  }
}
