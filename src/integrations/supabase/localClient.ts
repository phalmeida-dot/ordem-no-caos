/**
 * Cliente compatível com as chamadas supabase-js que o app já faz,
 * gravando tudo no aparelho. Não abre HTTP, WebSocket nem Auth remoto.
 */
import {
  deleteFile,
  deleteRow,
  ensureDatabaseReady,
  getAllAuth,
  getAllFiles,
  getAllRows,
  getMeta,
  getRowsByTable,
  putAuth,
  putFile,
  putRow,
  resetOfflineStore,
  setMeta,
  type AuthRecord,
} from "./localDb";
import { FOREIGN_KEYS } from "./foreignKeys";
import { explainServerFunction } from "@/offline/serverFunctions";

const SESSION_KEY = "onc-offline-session";
const MODULES: Array<[string, string]> = [
  ["hoje", "Hoje"],
  ["dinheiro", "Dinheiro"],
  ["planejar", "Planejar"],
  ["organizar", "Organizar"],
  ["ajustes", "Ajustes"],
  ["ordem-financeira", "Ordem Financeira"],
  ["tributos-juros", "Tributos e Juros"],
  ["previdencias", "Previdências"],
  ["aquisicoes", "Compras"],
  ["relatorios", "Relatórios"],
  ["vault", "Cofre"],
  ["tarefas", "Tarefas"],
  ["raio-x-auto", "Veículos"],
  ["lides-processos", "Processos"],
  ["decisoes", "Decisões"],
  ["imposto-renda", "Imposto de Renda"],
];

type Row = Record<string, any>;
type Listener = (event: string, session: Session | null) => void;

type SessionUser = {
  id: string;
  aud: string;
  role: string;
  email: string;
  email_confirmed_at: string;
  phone: string;
  confirmed_at: string;
  last_sign_in_at: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  identities: unknown[];
  factors: unknown[];
  created_at: string;
  updated_at: string;
  is_anonymous: boolean;
};

type Session = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
  user: SessionUser;
};

type Cond =
  | { kind: "cmp"; column: string; op: string; value: any }
  | { kind: "or"; conds: Cond[] }
  | { kind: "not"; cond: Cond };

type Embed = { name: string; hint?: string; inner: Embed[] };

const listeners = new Set<Listener>();
let memorySession: Session | null = null;
let seedPromise: Promise<void> | null = null;
let chain: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function newId() {
  return crypto.randomUUID();
}

function nowIso() {
  return new Date().toISOString();
}

function readSession(): Session | null {
  if (memorySession) return memorySession;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.user?.id) return null;
    memorySession = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null) {
  memorySession = session;
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* armazenamento pode falhar em modo privado */
  }
  for (const listener of listeners) listener(session ? "SIGNED_IN" : "SIGNED_OUT", session);
}

function toUser(rec: AuthRecord): SessionUser {
  return {
    id: rec.id,
    aud: "authenticated",
    role: "authenticated",
    email: rec.email ?? "",
    email_confirmed_at: rec.created_at,
    phone: "",
    confirmed_at: rec.created_at,
    last_sign_in_at: rec.updated_at,
    app_metadata: { provider: rec.is_anonymous ? "anonymous" : "email" },
    user_metadata: { display_name: rec.display_name, is_anonymous: rec.is_anonymous },
    identities: [],
    factors: [],
    created_at: rec.created_at,
    updated_at: rec.updated_at,
    is_anonymous: rec.is_anonymous,
  };
}

function toSession(rec: AuthRecord): Session {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365 * 10;
  return {
    access_token: `local.${rec.id}`,
    refresh_token: `local.${rec.id}.refresh`,
    expires_in: 60 * 60 * 24 * 365 * 10,
    expires_at: exp,
    token_type: "bearer",
    user: toUser(rec),
  };
}

async function hashPassword(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 210000, hash: "SHA-256" },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text: string) {
  const bits = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rowsOf(table: string): Promise<Row[]> {
  const rows = await getRowsByTable(table);
  return rows.map((r) => ({ ...r.data }));
}

async function insertRow(table: string, data: Row): Promise<Row> {
  const row = { ...data };
  if (!row.id) row.id = newId();
  if (!row.created_at) row.created_at = nowIso();
  await putRow(table, row);
  return row;
}

async function ensureSeed() {
  if (!seedPromise) {
    seedPromise = (async () => {
      await ensureDatabaseReady();
      const done = await getMeta<boolean>("seeded_v1");
      if (done) return;
      const existing = await rowsOf("module_access");
      if (existing.length === 0) {
        for (const [module_key, module_label] of MODULES) {
          await insertRow("module_access", {
            module_key,
            module_label,
            guest_allowed: true,
            updated_at: nowIso(),
          });
        }
      }
      await setMeta("seeded_v1", true);
    })();
  }
  await seedPromise;
}

async function ensureWonc(userId: string) {
  const units = await rowsOf("wonc_units");
  let root = units.find((u) => u.code === "ROOT");
  if (!root) {
    root = await insertRow("wonc_units", {
      code: "ROOT",
      name: "Instituição Raiz",
      acronym: "ONC",
      description: "Unidade raiz local. Os dados ficam só neste aparelho.",
      parent_id: null,
    });
  }
  const members = await rowsOf("wonc_user_units");
  if (!members.some((m) => m.user_id === userId && m.unit_id === root.id)) {
    await insertRow("wonc_user_units", {
      user_id: userId,
      unit_id: root.id,
      role: "superadmin",
      is_default: true,
      active: true,
      granted_by: userId,
    });
  }
}

async function provision(rec: AuthRecord) {
  await insertRow("profiles", {
    user_id: rec.id,
    display_name: rec.display_name,
    email: rec.email,
    approved: true,
    is_guest: rec.is_anonymous,
    access_mode: "free",
    unlimited_storage: true,
  });
  if (!rec.is_anonymous) {
    await insertRow("user_roles", { user_id: rec.id, role: "admin" });
  }
  await insertRow("subscriptions", {
    user_id: rec.id,
    plan: "yearly",
    status: "active",
    trial_ends_at: null,
    current_period_end: "2099-12-31T00:00:00.000Z",
    amount_brl: 0,
    payment_method: "offline",
  });
}

function equals(a: any, b: any) {
  if (Object.is(a, b)) return true;
  if (a == null || b == null) return a == null && b == null;
  if (typeof a === "number" || typeof b === "number") {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && String(a) !== "" && String(b) !== "") return na === nb;
  }
  return String(a) === String(b);
}

function cmpValues(a: any, b: any) {
  if (a == null || b == null) return Number.NaN;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const na = Number(a);
  const nb = Number(b);
  if (String(a) !== "" && String(b) !== "" && !Number.isNaN(na) && !Number.isNaN(nb) && /^-?\d/.test(String(a)) && /^-?\d/.test(String(b))) {
    return na - nb;
  }
  return String(a).localeCompare(String(b));
}

function likeMatch(value: any, pattern: string, insensitive: boolean) {
  const body = String(pattern)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/%/g, ".*")
    .replace(/_/g, ".");
  return new RegExp(`^${body}$`, insensitive ? "i" : "").test(String(value ?? ""));
}

function splitTop(input: string) {
  const parts: string[] = [];
  let buf = "";
  let depth = 0;
  for (const ch of input) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (buf.trim()) parts.push(buf.trim());
      buf = "";
    } else buf += ch;
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function parseOr(input: string): Cond[] {
  return splitTop(input).map((part) => {
    const m = part.match(/^([A-Za-z0-9_]+)\.(eq|neq|gt|gte|lt|lte|like|ilike|is|in)\.([\s\S]*)$/);
    if (!m) return { kind: "cmp", column: part, op: "eq", value: part };
    let value: any = m[3];
    if (m[2] === "is") value = value === "null" ? null : value === "true" ? true : value === "false" ? false : value;
    if (m[2] === "in" && value.startsWith("(") && value.endsWith(")")) value = splitTop(value.slice(1, -1));
    return { kind: "cmp", column: m[1], op: m[2], value };
  });
}

function matchCond(row: Row, cond: Cond): boolean {
  if (cond.kind === "or") return cond.conds.some((c) => matchCond(row, c));
  if (cond.kind === "not") return !matchCond(row, cond.cond);
  const v = row[cond.column];
  const b = cond.value;
  switch (cond.op) {
    case "eq":
      return equals(v, b);
    case "neq":
      return !equals(v, b);
    case "gt":
      return cmpValues(v, b) > 0;
    case "gte":
      return cmpValues(v, b) >= 0;
    case "lt":
      return cmpValues(v, b) < 0;
    case "lte":
      return cmpValues(v, b) <= 0;
    case "like":
      return likeMatch(v, String(b), false);
    case "ilike":
      return likeMatch(v, String(b), true);
    case "is":
      return b == null ? v == null : equals(v, b);
    case "in":
      return Array.isArray(b) && b.some((item) => equals(v, item));
    case "contains":
      if (Array.isArray(v) && Array.isArray(b)) return b.every((item) => v.some((x) => equals(x, item)));
      if (typeof v === "string") return v.includes(String(b));
      return false;
    default:
      return false;
  }
}

function parseEmbeds(input?: string): Embed[] {
  if (!input) return [];
  const embeds: Embed[] = [];
  for (const part of splitTop(input)) {
    const open = part.indexOf("(");
    if (open < 0) continue;
    const head = part.slice(0, open).trim();
    const inner = part.slice(open + 1, part.lastIndexOf(")"));
    const [name, hint] = head.split(":").map((s) => s.trim());
    if (!name) continue;
    embeds.push({ name, hint: hint || undefined, inner: parseEmbeds(inner) });
  }
  return embeds;
}

function singular(name: string) {
  if (name.endsWith("ies")) return `${name.slice(0, -3)}y`;
  if (name.endsWith("s") && !name.endsWith("ss")) return name.slice(0, -1);
  return name;
}

function groupedRows(all: Awaited<ReturnType<typeof getAllRows>>) {
  const map = new Map<string, Row[]>();
  for (const rec of all) {
    const list = map.get(rec.table) ?? [];
    list.push(rec.data);
    map.set(rec.table, list);
  }
  return map;
}

function decorate(table: string, row: Row, embeds: Embed[], grouped: Map<string, Row[]>): Row {
  const copy = { ...row };
  for (const embed of embeds) copy[embed.name] = resolveEmbed(table, row, embed, grouped);
  return copy;
}

function resolveEmbed(parentTable: string, row: Row, embed: Embed, grouped: Map<string, Row[]>): any {
  const hint = embed.hint;
  if (hint?.endsWith("_id")) {
    if (row[hint] == null) return null;
    const mapped = FOREIGN_KEYS[parentTable]?.[hint];
    const tables = mapped ? [mapped] : [...grouped.keys()];
    for (const table of tables) {
      const found = (grouped.get(table) ?? []).find((r) => equals(r.id, row[hint]));
      if (found) return decorate(table, found, embed.inner, grouped);
    }
    return null;
  }

  const target = hint || embed.name;
  const cols = Object.entries(FOREIGN_KEYS[parentTable] ?? {})
    .filter(([, ref]) => ref === target)
    .map(([col]) => col);
  if (cols.length) {
    const preferred =
      cols.find((c) => c === `${embed.name}_id` || c === `${singular(target)}_id` || c === `${singular(embed.name)}_id`) ||
      cols.find((c) => row[c] != null) ||
      cols[0];
    if (row[preferred] == null) return null;
    const found = (grouped.get(target) ?? []).find((r) => equals(r.id, row[preferred]));
    return found ? decorate(target, found, embed.inner, grouped) : null;
  }

  const childCols = Object.entries(FOREIGN_KEYS[target] ?? {})
    .filter(([, ref]) => ref === parentTable)
    .map(([col]) => col);
  const guess = childCols.length ? childCols : [`${singular(parentTable)}_id`, `${parentTable}_id`];
  const children = (grouped.get(target) ?? []).filter((r) => guess.some((c) => equals(r[c], row.id)));
  return children.map((child) => decorate(target, child, embed.inner, grouped));
}

function offlineError(message: string) {
  const error = new Error(message);
  (error as Error & { code?: string }).code = "OFFLINE_ONLY";
  return error;
}

function result(data: any, error: any = null, count: number | null = null) {
  return { data, error, count };
}

class QueryBuilder implements PromiseLike<{ data: any; error: any; count: number | null }> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" | null = null;
  private filters: Cond[] = [];
  private orGroups: Cond[] = [];
  private orders: Array<{ column: string; ascending: boolean }> = [];
  private limitN: number | null = null;
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private mode: "many" | "single" | "maybe" = "many";
  private payload: Row | Row[] | null = null;
  private onConflict: string | null = null;
  private ignoreDuplicates = false;
  private columns = "*";
  private promise: Promise<{ data: any; error: any; count: number | null }> | null = null;

  constructor(private table: string) {}

  select(columns = "*", _options?: Record<string, unknown>) {
    this.columns = columns || "*";
    if (!this.op) this.op = "select";
    return this;
  }
  insert(payload: Row | Row[]) {
    this.op = "insert";
    this.payload = payload;
    return this;
  }
  upsert(payload: Row | Row[], options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.op = "upsert";
    this.payload = payload;
    this.onConflict = options?.onConflict ?? "id";
    this.ignoreDuplicates = !!options?.ignoreDuplicates;
    return this;
  }
  update(payload: Row) {
    this.op = "update";
    this.payload = payload;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "eq", value });
    return this;
  }
  neq(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "neq", value });
    return this;
  }
  gt(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "gt", value });
    return this;
  }
  gte(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "gte", value });
    return this;
  }
  lt(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "lt", value });
    return this;
  }
  lte(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "lte", value });
    return this;
  }
  like(column: string, value: string) {
    this.filters.push({ kind: "cmp", column, op: "like", value });
    return this;
  }
  ilike(column: string, value: string) {
    this.filters.push({ kind: "cmp", column, op: "ilike", value });
    return this;
  }
  is(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "is", value });
    return this;
  }
  in(column: string, value: any[]) {
    this.filters.push({ kind: "cmp", column, op: "in", value });
    return this;
  }
  contains(column: string, value: any) {
    this.filters.push({ kind: "cmp", column, op: "contains", value });
    return this;
  }
  not(column: string, op: string, value: any) {
    this.filters.push({ kind: "not", cond: { kind: "cmp", column, op, value } });
    return this;
  }
  or(filters: string) {
    this.orGroups.push({ kind: "or", conds: parseOr(filters) });
    return this;
  }
  match(query: Row) {
    for (const [column, value] of Object.entries(query)) this.eq(column, value);
    return this;
  }
  filter(column: string, op: string, value: any) {
    this.filters.push({ kind: "cmp", column, op, value });
    return this;
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending !== false });
    return this;
  }
  limit(n: number) {
    this.limitN = n;
    return this;
  }
  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }
  abortSignal() {
    return this;
  }
  throwOnError() {
    return this;
  }
  returns() {
    return this;
  }
  csv() {
    return this;
  }

  private matches(row: Row) {
    return this.filters.every((f) => matchCond(row, f)) && this.orGroups.every((f) => matchCond(row, f));
  }

  private async run() {
    await ensureSeed();
    return withLock(async () => {
      const op = this.op ?? "select";
      if ((op === "update" || op === "delete") && this.filters.length === 0 && this.orGroups.length === 0) {
        return result(null, offlineError("Atualização sem filtro foi bloqueada para não apagar o arquivo local."));
      }

      if (op === "insert" || op === "upsert") {
        const incoming: Row[] = Array.isArray(this.payload) ? this.payload : [{ ...(this.payload ?? {}) }];
        const existing = await rowsOf(this.table);
        const written: Row[] = [];
        const keys = (this.onConflict ?? "id").split(",").map((k) => k.trim()).filter(Boolean);
        for (const item of incoming) {
          if (op === "upsert") {
            const found = existing.find((row) => keys.every((k) => equals(row[k], item[k])));
            if (found) {
              if (this.ignoreDuplicates) {
                written.push(found);
                continue;
              }
              const merged = { ...found, ...item, id: found.id, updated_at: nowIso() };
              await putRow(this.table, merged);
              const idx = existing.findIndex((row) => row.id === found.id);
              existing[idx] = merged;
              written.push(merged);
              continue;
            }
          }
          const created = await insertRow(this.table, item);
          existing.push(created);
          written.push(created);
        }
        return this.shape(await this.withEmbeds(written));
      }

      let rows = (await rowsOf(this.table)).filter((row) => this.matches(row));

      if (op === "update") {
        const patch: Row = { ...((this.payload as Row) ?? {}), updated_at: nowIso() };
        delete patch.id;
        const updated: Row[] = [];
        for (const row of rows) {
          const merged = { ...row, ...patch, id: row.id };
          await putRow(this.table, merged);
          updated.push(merged);
        }
        rows = updated;
      } else if (op === "delete") {
        for (const row of rows) await deleteRow(this.table, String(row.id));
      }

      if (this.orders.length) {
        rows.sort((a, b) => {
          for (const order of this.orders) {
            const av = a[order.column];
            const bv = b[order.column];
            let c = 0;
            if (av == null && bv == null) c = 0;
            else if (av == null) c = 1;
            else if (bv == null) c = -1;
            else if (typeof av === "number" && typeof bv === "number") c = av - bv;
            else if (typeof av === "boolean" && typeof bv === "boolean") c = Number(av) - Number(bv);
            else c = String(av).localeCompare(String(bv), "pt", { numeric: true, sensitivity: "base" });
            if (!order.ascending) c = -c;
            if (c !== 0) return c;
          }
          return 0;
        });
      }

      const count = rows.length;
      if (this.rangeFrom != null && this.rangeTo != null) rows = rows.slice(this.rangeFrom, this.rangeTo + 1);
      else if (this.limitN != null) rows = rows.slice(0, this.limitN);

      return this.shape(await this.withEmbeds(rows), count);
    });
  }

  private async withEmbeds(rows: Row[]) {
    const embeds = parseEmbeds(this.columns);
    if (!embeds.length || rows.length === 0) return rows;
    const grouped = groupedRows(await getAllRows());
    return rows.map((row) => decorate(this.table, row, embeds, grouped));
  }

  private shape(rows: Row[], count = rows.length) {
    if (this.mode === "single") {
      if (rows.length !== 1) {
        return result(null, { message: "A consulta local não retornou uma única linha.", code: "PGRST116" }, count);
      }
      return result(rows[0], null, count);
    }
    if (this.mode === "maybe") {
      if (rows.length > 1) {
        return result(null, { message: "A consulta local retornou mais de uma linha.", code: "PGRST116" }, count);
      }
      return result(rows[0] ?? null, null, count);
    }
    return result(rows, null, count);
  }

  then<TResult1 = { data: any; error: any; count: number | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: any; count: number | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    if (!this.promise) this.promise = this.run();
    return this.promise.then(onfulfilled, onrejected);
  }
  catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null) {
    return this.then(undefined, onrejected);
  }
  finally(onfinally?: (() => void) | null) {
    return this.then().finally(onfinally);
  }
}

async function localRpc(fn: string, args: Row = {}) {
  await ensureSeed();
  if (fn === "wonc_next_process_number") {
    const year = new Date().getFullYear();
    const prefix = `WONC-${year}-`;
    let max = 0;
    for (const row of await rowsOf("wonc_processes")) {
      const value = String(row.process_number ?? "");
      if (!value.startsWith(prefix)) continue;
      const n = Number.parseInt(value.split("-")[2] ?? "0", 10);
      if (n > max) max = n;
    }
    return result(`${prefix}${String(max + 1).padStart(6, "0")}`);
  }
  if (fn === "get_admin_user_id") {
    const admin = (await rowsOf("user_roles")).find((row) => row.role === "admin");
    return result(admin?.user_id ?? null);
  }
  if (fn === "get_ai_usage_summary") {
    return result({
      is_admin: true,
      allowed: false,
      used_brl: 0,
      limit_brl: 0,
      topup_brl: 0,
      total_limit_brl: 0,
      available_brl: 0,
      exchange_rate: 0,
      month_start: nowIso().slice(0, 10),
      offline: true,
    });
  }
  if (fn === "get_visit_details") return result([]);
  if (fn === "wonc_mark_notification_read") {
    const rows = await rowsOf("wonc_notifications");
    const row = rows.find((item) => equals(item.id, args._id));
    if (!row) return result(null, offlineError("Notificação não encontrada neste aparelho."));
    row.read_at = nowIso();
    await putRow("wonc_notifications", row);
    return result(row);
  }
  if (fn === "log_audit_event") {
    const existing = (await rowsOf("audit_log")).sort((a, b) => Number(a.id) - Number(b.id));
    const last = existing.at(-1);
    const entry: Row = {
      id: (Number(last?.id) || 0) + 1,
      actor_id: readSession()?.user.id ?? null,
      action: args._action,
      entity: args._entity,
      entity_id: args._entity_id ?? null,
      before: args._before ?? null,
      after: args._after ?? null,
      metadata: args._metadata ?? {},
      prev_hash: last?.hash ?? "GENESIS",
      created_at: nowIso(),
    };
    entry.hash = await sha256(
      `${entry.prev_hash}${JSON.stringify({
        id: entry.id,
        actor_id: entry.actor_id,
        action: entry.action,
        entity: entry.entity,
        entity_id: entry.entity_id,
        before: entry.before,
        after: entry.after,
        metadata: entry.metadata,
        prev_hash: entry.prev_hash,
      })}`,
    );
    await putRow("audit_log", entry);
    return result(entry.id);
  }
  if (fn === "verify_audit_chain") {
    const rows = (await rowsOf("audit_log")).sort((a, b) => Number(a.id) - Number(b.id));
    let prev = "GENESIS";
    const broken: number[] = [];
    for (const row of rows) {
      const expected = await sha256(
        `${row.prev_hash}${JSON.stringify({
          id: row.id,
          actor_id: row.actor_id,
          action: row.action,
          entity: row.entity,
          entity_id: row.entity_id,
          before: row.before,
          after: row.after,
          metadata: row.metadata,
          prev_hash: row.prev_hash,
        })}`,
      );
      if (row.prev_hash !== prev || row.hash !== expected) broken.push(Number(row.id));
      prev = row.hash;
    }
    return result({ total: rows.length, valid: broken.length === 0, broken_ids: broken, checked_at: nowIso() });
  }
  return result(null, offlineError(`A rotina “${fn}” existe só no servidor e não foi reescrita para o aparelho.`));
}

function storageBucket(bucket: string) {
  return {
    async upload(path: string, file: Blob, options?: { contentType?: string }) {
      await putFile({
        bucket,
        path,
        blob: file,
        type: options?.contentType || file.type || "application/octet-stream",
        updated_at: nowIso(),
      });
      return result({ path, id: path, fullPath: `${bucket}/${path}` });
    },
    async download(path: string) {
      const file = (await getAllFiles()).find((item) => item.bucket === bucket && item.path === path);
      if (!file) return result(null, offlineError("Arquivo não encontrado no aparelho."));
      return result(file.blob);
    },
    async remove(paths: string[]) {
      for (const path of paths) await deleteFile(bucket, path);
      return result(paths.map((path) => ({ name: path })));
    },
    async list(prefix = "", _options?: { limit?: number }) {
      const files = (await getAllFiles()).filter((item) => item.bucket === bucket && item.path.startsWith(prefix));
      return result(
        files.map((item) => ({
          name: item.path.split("/").pop(),
          id: item.path,
          metadata: { mimetype: item.type, size: item.blob.size },
          updated_at: item.updated_at,
        })),
      );
    },
    async createSignedUrl(path: string, _expiresIn: number) {
      const file = (await getAllFiles()).find((item) => item.bucket === bucket && item.path === path);
      if (!file || typeof URL === "undefined" || !URL.createObjectURL) {
        return result(null, offlineError("Não foi possível abrir o arquivo local."));
      }
      return result({ signedUrl: URL.createObjectURL(file.blob), path });
    },
    getPublicUrl(path: string) {
      return { data: { publicUrl: `offline://${bucket}/${path}` } };
    },
  };
}

function mfaDisabled(message: string) {
  return { data: null, error: offlineError(message) };
}

export function createOfflineClient() {
  return {
    from(table: string) {
      return new QueryBuilder(table);
    },
    rpc(fn: string, args?: Row) {
      return localRpc(fn, args);
    },
    functions: {
      invoke(name: string, _options?: { body?: unknown }) {
        return Promise.resolve(result(null, offlineError(explainServerFunction(name))));
      },
    },
    channel(_name: string) {
      const ch = {
        on() {
          return ch;
        },
        subscribe(cb?: (status: string) => void) {
          cb?.("SUBSCRIBED");
          return ch;
        },
        unsubscribe() {
          return Promise.resolve("ok");
        },
      };
      return ch;
    },
    removeChannel() {
      return Promise.resolve("ok");
    },
    storage: {
      from: storageBucket,
    },
    auth: {
      async getSession() {
        await ensureSeed();
        return { data: { session: readSession() }, error: null };
      },
      async getUser() {
        const session = readSession();
        return { data: { user: session?.user ?? null }, error: null };
      },
      onAuthStateChange(callback: Listener) {
        listeners.add(callback);
        callback("INITIAL_SESSION", readSession());
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
      },
      async signUp(credentials: { email?: string; password?: string; options?: { data?: { display_name?: string } } }) {
        await ensureSeed();
        const email = credentials.email?.trim().toLowerCase() ?? "";
        const password = credentials.password ?? "";
        if (!email || password.length < 6) {
          return { data: { user: null, session: null }, error: offlineError("Use um e-mail e uma senha de pelo menos 6 caracteres. Eles ficam só neste aparelho.") };
        }
        const users = await getAllAuth();
        if (users.some((user) => user.email === email)) {
          return { data: { user: null, session: null }, error: offlineError("Já existe uma conta com este e-mail neste aparelho.") };
        }
        const salt = newId();
        const rec: AuthRecord = {
          id: newId(),
          email,
          password_hash: await hashPassword(password, salt),
          salt,
          display_name: credentials.options?.data?.display_name || email.split("@")[0],
          is_anonymous: false,
          created_at: nowIso(),
          updated_at: nowIso(),
        };
        await putAuth(rec);
        await provision(rec);
        const session = toSession(rec);
        writeSession(session);
        return { data: { user: session.user, session }, error: null };
      },
      async signInWithPassword(credentials: { email?: string; password?: string }) {
        await ensureSeed();
        const email = credentials.email?.trim().toLowerCase() ?? "";
        const password = credentials.password ?? "";
        const rec = (await getAllAuth()).find((user) => user.email === email && !user.is_anonymous);
        if (!rec?.salt || !rec.password_hash || (await hashPassword(password, rec.salt)) !== rec.password_hash) {
          return { data: { user: null, session: null }, error: offlineError("E-mail ou senha não conferem neste aparelho.") };
        }
        rec.updated_at = nowIso();
        await putAuth(rec);
        const session = toSession(rec);
        writeSession(session);
        return { data: { user: session.user, session }, error: null };
      },
      async ensureLocalProfile(displayName = "Meu Aparelho") {
        await ensureSeed();
        const existingSession = readSession();
        if (existingSession?.user?.id) {
          return { data: { user: existingSession.user, session: existingSession }, error: null };
        }
        const accounts = await getAllAuth();
        let rec = accounts[0];
        if (!rec) {
          const ts = nowIso();
          rec = {
            id: "local-owner",
            email: null,
            password_hash: null,
            salt: null,
            display_name: displayName,
            is_anonymous: false,
            created_at: ts,
            updated_at: ts,
          };
          await putAuth(rec);
          await provision(rec);
        }
        const session = toSession(rec);
        writeSession(session);
        return { data: { user: session.user, session }, error: null };
      },
      async signInAnonymously() {
        await ensureSeed();
        const rec: AuthRecord = {
          id: newId(),
          email: null,
          password_hash: null,
          salt: null,
          display_name: "Convidado",
          is_anonymous: true,
          created_at: nowIso(),
          updated_at: nowIso(),
        };
        await putAuth(rec);
        await provision(rec);
        const session = toSession(rec);
        writeSession(session);
        return { data: { user: session.user, session }, error: null };
      },
      async signOut() {
        writeSession(null);
        return { error: null };
      },
      async updateUser(attributes: { password?: string; data?: Record<string, unknown> }) {
        const session = readSession();
        if (!session) return { data: { user: null }, error: offlineError("Nenhuma conta aberta neste aparelho.") };
        const rec = (await getAllAuth()).find((user) => user.id === session.user.id);
        if (!rec) return { data: { user: null }, error: offlineError("Conta local não encontrada.") };
        if (attributes.password) {
          if (attributes.password.length < 6) return { data: { user: null }, error: offlineError("A senha precisa ter pelo menos 6 caracteres.") };
          rec.salt = newId();
          rec.password_hash = await hashPassword(attributes.password, rec.salt);
        }
        if (attributes.data?.display_name) rec.display_name = String(attributes.data.display_name);
        rec.updated_at = nowIso();
        await putAuth(rec);
        const next = toSession(rec);
        writeSession(next);
        return { data: { user: next.user }, error: null };
      },
      async setSession() {
        return { data: { session: null, user: null }, error: offlineError("Sessão de outro serviço não é aceita. A conta é só deste aparelho.") };
      },
      async resetPasswordForEmail() {
        return { data: null, error: offlineError("Não há servidor de e-mail. Troque a senha em Configurações, neste aparelho.") };
      },
      async signInWithOAuth() {
        return { data: null, error: offlineError("Entrar com Google, Apple ou Microsoft exige um servidor. Use a conta local.") };
      },
      mfa: {
        async getAuthenticatorAssuranceLevel() {
          return { data: { currentLevel: "aal1", nextLevel: "aal1", currentAuthenticationMethods: [] }, error: null };
        },
        async listFactors() {
          return { data: { all: [], totp: [], phone: [] }, error: null };
        },
        async enroll() {
          return mfaDisabled("A verificação em duas etapas online não existe nesta edição. A senha fica só no aparelho.");
        },
        async challenge() {
          return mfaDisabled("Não há desafio 2FA para completar.");
        },
        async verify() {
          return mfaDisabled("Não há desafio 2FA para completar.");
        },
        async unenroll() {
          return mfaDisabled("Nenhum fator 2FA está cadastrado neste aparelho.");
        },
      },
    },
  };
}

export async function resetOfflineDatabase() {
  seedPromise = null;
  memorySession = null;
  listeners.clear();
  chain = Promise.resolve();
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  await resetOfflineStore();
}
