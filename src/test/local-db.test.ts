import { beforeEach, describe, expect, it } from "vitest";
import {
  CURRENT_SCHEMA_VERSION,
  SchemaVersionTooNewError,
  StorageUnavailableError,
  getAllRows,
  getMeta,
  getRowsByTable,
  getSchemaVersion,
  putRow,
  resetOfflineStore,
  runBatchWrite,
  runSchemaMigrations,
  setMeta,
  subscribeStorageError,
} from "@/offline/localDb";

describe("localDb — IndexedDB versionado sem fallback silencioso", () => {
  beforeEach(async () => {
    await resetOfflineStore();
  });

  it("executa migrações versionadas de 0 até a versão atual e preserva registros cortados em meta", async () => {
    await putRow("transactions", { id: "tx-1", amount: 150, description: "Mercado" });
    await putRow("wonc_documents", { id: "w-1", title: "Documento legado" });

    const ver = await runSchemaMigrations();
    expect(ver).toBe(CURRENT_SCHEMA_VERSION);
    expect(await getSchemaVersion()).toBe(CURRENT_SCHEMA_VERSION);

    // Transação mantida, tabela cortada exportada e limpa
    const txs = await getRowsByTable("transactions");
    expect(txs).toHaveLength(1);
    expect(txs[0].data.description).toBe("Mercado");

    const wonc = await getRowsByTable("wonc_documents");
    expect(wonc).toHaveLength(0);

    const legacyExport = await getMeta<{ count: number; rows: unknown[] }>("legacy_cut_export_v2");
    expect(legacyExport?.count).toBe(1);
  });

  it("faz rollback automático se uma migração falhar", async () => {
    await putRow("transactions", { id: "tx-keep", amount: 99 });
    await setMeta("schema_version", 1);

    await expect(
      runSchemaMigrations(
        [
          {
            version: 2,
            name: "0002-falha-simulada",
            up: async () => {
              await runBatchWrite([{ type: "delete", table: "transactions", id: "tx-keep" }]);
              throw new Error("falha proposital");
            },
          },
        ],
        2,
      ),
    ).rejects.toThrow("falha proposital");

    // Estado anterior restaurado intacto
    expect(await getSchemaVersion()).toBe(1);
    const all = await getAllRows();
    expect(all.some((r) => r.id === "tx-keep")).toBe(true);
  });

  it("recusa abrir banco de versão mais nova que a suportada", async () => {
    await setMeta("schema_version", CURRENT_SCHEMA_VERSION + 5);
    await expect(runSchemaMigrations()).rejects.toBeInstanceOf(SchemaVersionTooNewError);
  });

  it("NÃO faz fallback silencioso para memória quando IndexedDB está indisponível", async () => {
    const originalIdb = globalThis.indexedDB;
    const observedErrors: Array<Error | null> = [];
    const unsubscribe = subscribeStorageError((err) => observedErrors.push(err));

    try {
      await resetOfflineStore();
      Object.defineProperty(globalThis, "indexedDB", {
        configurable: true,
        writable: true,
        value: undefined,
      });

      await expect(
        putRow("transactions", { id: "tx-fail", amount: 10 }),
      ).rejects.toBeInstanceOf(StorageUnavailableError);

      expect(observedErrors.some((e) => e instanceof StorageUnavailableError)).toBe(true);
    } finally {
      unsubscribe();
      Object.defineProperty(globalThis, "indexedDB", {
        configurable: true,
        writable: true,
        value: originalIdb,
      });
      await resetOfflineStore();
    }
  });
});
