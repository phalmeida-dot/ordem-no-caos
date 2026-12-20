/**
 * Importador determinístico de extratos bancários (OFX 1.x/2.x e CSV), 100% no aparelho.
 * Nenhuma linha de extrato sai do dispositivo e não usa IA.
 */

export interface ImportedTransaction {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // positivo = entrada, negativo = saída
  type: "income" | "expense";
  fitId: string;
  isDuplicate?: boolean;
}

export interface StatementImportResult {
  format: "ofx" | "csv";
  accountId?: string;
  ledgerBalance?: number;
  transactions: ImportedTransaction[];
}

function parseBrazilianNumber(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, "").trim();
  if (!cleaned) return NaN;
  // Formato brasileiro: 1.234,56 ou -1.234,56
  if (/^-?\d{1,3}(\.\d{3})*,\d+$/.test(cleaned) || /^-?\d+,\d+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, "").replace(",", "."));
  }
  return Number(cleaned.replace(/,/g, ""));
}

function parseBrazilianDate(raw: string): string | null {
  const s = raw.trim();
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const ofx = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (ofx) return `${ofx[1]}-${ofx[2]}-${ofx[3]}`;
  return null;
}

function makeFallbackFitId(accountId: string, date: string, amount: number, desc: string, ordinal: number): string {
  const norm = desc.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 64);
  return `local:${accountId || "default"}:${date}:${amount.toFixed(2)}:${norm}:${ordinal}`;
}

export function decodeStatementBytes(bytes: Uint8Array): string {
  const asciiHead = new TextDecoder("latin1").decode(bytes.subarray(0, 512));
  const isWin1252 = /CHARSET\s*:\s*1252/i.test(asciiHead) || /ENCODING\s*:\s*USASCII/i.test(asciiHead);
  if (isWin1252) {
    try {
      return new TextDecoder("windows-1252").decode(bytes);
    } catch {
      return new TextDecoder("latin1").decode(bytes);
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder("windows-1252").decode(bytes);
    } catch {
      return new TextDecoder("latin1").decode(bytes);
    }
  }
}

export function parseOfxStatement(text: string): StatementImportResult {
  const acctMatch = text.match(/<ACCTID>([^<\r\n]+)/i);
  const accountId = acctMatch ? acctMatch[1].trim() : undefined;

  const balMatch = text.match(/<LEDGERBAL>[\s\S]*?<BALAMT>([^<\r\n]+)/i);
  const ledgerBalance = balMatch ? parseBrazilianNumber(balMatch[1]) : undefined;

  const transactions: ImportedTransaction[] = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  const dayCounter = new Map<string, number>();

  for (const rawBlock of blocks) {
    const block = rawBlock.split(/<\/STMTTRN>/i)[0];
    const getTag = (tag: string): string => {
      const m = block.match(new RegExp(`<${tag}>([^<\r\n]+)`, "i"));
      return m ? m[1].trim() : "";
    };
    const date = parseBrazilianDate(getTag("DTPOSTED"));
    const amount = parseBrazilianNumber(getTag("TRNAMT"));
    const name = getTag("NAME");
    const memo = getTag("MEMO");
    const description = [name, memo].filter(Boolean).join(" — ") || "Lançamento importado";
    if (!date || Number.isNaN(amount)) continue;

    const dayKey = `${date}:${amount.toFixed(2)}`;
    const ord = (dayCounter.get(dayKey) || 0) + 1;
    dayCounter.set(dayKey, ord);

    const fitId = getTag("FITID") || makeFallbackFitId(accountId || "", date, amount, description, ord);
    transactions.push({
      date,
      description,
      amount,
      type: amount >= 0 ? "income" : "expense",
      fitId,
    });
  }

  return { format: "ofx", accountId, ledgerBalance, transactions };
}

export function parseCsvStatement(text: string): StatementImportResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { format: "csv", transactions: [] };
  }

  const headerLine = lines[0];
  const sep = (headerLine.match(/;/g)?.length || 0) >= (headerLine.match(/,/g)?.length || 0) ? ";" : ",";
  const splitRow = (line: string) =>
    line.split(sep).map((cell) => cell.replace(/^"(.*)"$/, "$1").trim());

  const headers = splitRow(headerLine).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes("data") || h.includes("date"));
  const descIdx = headers.findIndex(
    (h) => h.includes("descri") || h.includes("hist") || h.includes("memo") || h.includes("lanç") || h.includes("lanc"),
  );
  const valIdx = headers.findIndex((h) => h.includes("valor") || h.includes("amount") || h.includes("quantia"));

  const colDate = dateIdx >= 0 ? dateIdx : 0;
  const colDesc = descIdx >= 0 ? descIdx : 1;
  const colVal = valIdx >= 0 ? valIdx : 2;

  const transactions: ImportedTransaction[] = [];
  const dayCounter = new Map<string, number>();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const date = parseBrazilianDate(cols[colDate] || "");
    const description = (cols[colDesc] || "").trim() || "Lançamento CSV";
    const amount = parseBrazilianNumber(cols[colVal] || "");
    if (!date || Number.isNaN(amount)) continue;

    const dayKey = `${date}:${amount.toFixed(2)}`;
    const ord = (dayCounter.get(dayKey) || 0) + 1;
    dayCounter.set(dayKey, ord);

    transactions.push({
      date,
      description,
      amount,
      type: amount >= 0 ? "income" : "expense",
      fitId: makeFallbackFitId("csv", date, amount, description, ord),
    });
  }

  return { format: "csv", transactions };
}

export function parseStatement(text: string, filename: string = ""): StatementImportResult {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".ofx") || /<OFX>/i.test(text) || /<STMTTRN>/i.test(text)) {
    return parseOfxStatement(text);
  }
  return parseCsvStatement(text);
}

export function markDuplicates(
  incoming: ImportedTransaction[],
  existingFitIds: Set<string>,
): ImportedTransaction[] {
  const seen = new Set(existingFitIds);
  return incoming.map((tx) => {
    const dup = seen.has(tx.fitId);
    seen.add(tx.fitId);
    return { ...tx, isDuplicate: dup };
  });
}
