import { beforeEach, describe, expect, it } from "vitest";
import {
  ONCB_MIN_ITERATIONS,
  exportEncryptedBackup,
  restoreEncryptedBackup,
  validateEncryptedBackup,
} from "@/offline/encryptedBackup";
import { getRowsByTable, putRow, resetOfflineStore } from "@/offline/localDb";

describe("encryptedBackup (.oncbackup AES-256-GCM + PBKDF2 >= 210k)", () => {
  beforeEach(async () => {
    await resetOfflineStore();
  });

  it("faz ida e volta completa: exporta cifrado, apaga banco e restaura intacto", async () => {
    await putRow("transactions", { id: "t1", description: "Salário", amount: 5000, updated_at: "2026-12-01T10:00:00Z" });
    await putRow("tasks", { id: "k1", title: "Pagar conta", status: "pending", updated_at: "2026-12-02T10:00:00Z" });

    const { envelopeText, manifest, filename } = await exportEncryptedBackup("senha-forte-2026");
    expect(filename.endsWith(".oncbackup")).toBe(true);
    expect(manifest.totalRows).toBe(2);

    const parsed = JSON.parse(envelopeText);
    expect(parsed.magic).toBe("ONCB");
    expect(parsed.cipher).toBe("AES-256-GCM");
    expect(parsed.iterations).toBeGreaterThanOrEqual(ONCB_MIN_ITERATIONS);
    expect(envelopeText).not.toContain("Salário");

    // Apaga tudo do banco local
    await resetOfflineStore();
    expect(await getRowsByTable("transactions")).toHaveLength(0);

    // Restaura
    const report = await restoreEncryptedBackup(envelopeText, "senha-forte-2026", "replace");
    expect(report.rowsRestored).toBe(2);

    const txs = await getRowsByTable("transactions");
    expect(txs).toHaveLength(1);
    expect(txs[0].data.description).toBe("Salário");
    const tasks = await getRowsByTable("tasks");
    expect(tasks).toHaveLength(1);
  });

  it("recusa senha errada e NÃO apaga dados existentes no banco", async () => {
    await putRow("transactions", { id: "orig-1", description: "Dado original", amount: 100 });
    const { envelopeText } = await exportEncryptedBackup("senha-correta-123");

    // Adiciona um registro novo depois do backup
    await putRow("transactions", { id: "orig-2", description: "Dado recente", amount: 200 });

    await expect(
      restoreEncryptedBackup(envelopeText, "senha-ERRADA", "replace"),
    ).rejects.toThrow(/Senha incorreta|adulterado/i);

    // Nenhum dado existente foi perdido!
    const txs = await getRowsByTable("transactions");
    expect(txs).toHaveLength(2);
  });

  it("recusa arquivo adulterado (1 byte alterado no ciphertext) sem tocar no banco", async () => {
    await putRow("transactions", { id: "t1", description: "Intacto", amount: 50 });
    const { envelopeText } = await exportEncryptedBackup("senha-correta-123");

    const env = JSON.parse(envelopeText);
    const ct: string = env.ciphertext;
    const flippedChar = ct[10] === "A" ? "B" : "A";
    env.ciphertext = ct.slice(0, 10) + flippedChar + ct.slice(11);

    await expect(
      validateEncryptedBackup(JSON.stringify(env), "senha-correta-123"),
    ).rejects.toThrow(/Senha incorreta|adulterado/i);

    expect(await getRowsByTable("transactions")).toHaveLength(1);
  });

  it("recusa iterações PBKDF2 abaixo do mínimo seguro (210.000)", async () => {
    await expect(exportEncryptedBackup("senha-forte-2026", 10_000)).rejects.toThrow(/210000/);
  });
});
