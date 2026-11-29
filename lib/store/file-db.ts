// Sentinel's data, kept as JSON files in a folder of their own (a private git
// repo, see ./sync.ts) instead of the Supabase project. Moved 29 Nov 2026, when
// Supabase blocked that project for going over its free data allowance.
//
// It answers the same calls the code already makes on a Supabase client (from,
// select, insert, update, upsert, delete, eq, in, gte, like, ilike, order,
// limit, single, maybeSingle), so the data functions in console-db.ts didn't
// need rewriting. Joins ("site:sentinel_sites(*)") aren't supported: only the
// client portal used them, and it's switched off.
//
// One table is one file, <dir>/<table>.json, holding an array of rows. Every
// call reads the file and every write rewrites it whole (via a temporary file,
// so a crash can't leave half a file). Sentinel's runs are one at a time and the
// tables are small, so that is plenty.

import { randomBytes, randomUUID } from "crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";

export type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string } | null; count?: number | null };

/** Where the data lives unless SENTINEL_DATA_DIR says otherwise. */
export const DEFAULT_DATA_DIR = "/Users/Shared/Webly/sentinel-data";

export const dataDir = () => process.env.SENTINEL_DATA_DIR || DEFAULT_DATA_DIR;

const now = () => new Date().toISOString();

/** The columns a table keys on, for upsert and so no row is given a stray id. */
const KEYS: Record<string, string[]> = {
  sentinel_brand: ["site_id"],
  sentinel_settings: ["site_id"],
};

/** What Postgres filled in for a new row before. */
function defaults(table: string): Row {
  const base: Row = KEYS[table] ? { created_at: now() } : { id: randomUUID(), created_at: now() };
  switch (table) {
    case "sentinel_sites":
      return {
        ...base,
        property_string: null,
        gsc_connected: false,
        wp_connected: false,
        platform_detected: null,
        plugin_token: randomBytes(24).toString("hex"),
        write_channel: "wordpress",
        git_repo_path: null,
        git_push: false,
        git_branch: "main",
        content_schedule: "off",
      };
    case "sentinel_settings":
      return { ...base, master_lock: true, pro_view: false, auto_paused: false, updated_at: now() };
    case "sentinel_brand":
      return { ...base, summary: null, positioning: null, audience: null, tone: null, focus_keywords: [], updated_at: now() };
    case "sentinel_changes":
      return { ...base, status: "pending", source: "manual", target: null, before: null, after: null, diff: null, approved_at: null, published_at: null, reverted_at: null };
    case "sentinel_drafts":
      return { ...base, status: "draft", change_id: null, meta_description: null, wp_draft_id: null };
    case "sentinel_tasks":
      return { ...base, status: "open", auto: false, detail: null, evidence: null, done_at: null, last_checked_at: null };
    case "sentinel_issues":
      return { ...base, severity: null, detected_at: now() };
    default:
      return base;
  }
}

function read(dir: string, table: string): Row[] {
  try {
    const rows = JSON.parse(readFileSync(path.join(dir, `${table}.json`), "utf8"));
    return Array.isArray(rows) ? rows : [];
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error(`${table}.json can't be read: ${e instanceof Error ? e.message : e}`);
  }
}

function write(dir: string, table: string, rows: Row[]) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${table}.json`);
  const tmp = `${file}.${process.pid}.tmp`; // the data repo's .gitignore keeps these out
  writeFileSync(tmp, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
  renameSync(tmp, file);
}

type Filter = (r: Row) => boolean;

/**
 * Columns that were Postgres enums sort in the order their values were declared,
 * not alphabetically: listTasks orders by status to put "open" before "done".
 */
const ENUMS: Record<string, Record<string, string[]>> = {
  sentinel_tasks: { status: ["open", "done"] },
};

function sortKey(table: string, col: string, v: unknown): unknown {
  const order = ENUMS[table]?.[col];
  if (!order || typeof v !== "string") return v;
  const i = order.indexOf(v);
  return i < 0 ? order.length : i;
}

/** SQL LIKE: % is any run of characters, _ is one. */
function likeRegex(pattern: string, flags = "") {
  const body = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
  return new RegExp(`^${body}$`, flags);
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1; // nulls last, as Postgres does ascending
  if (b === null || b === undefined) return -1;
  return a < b ? -1 : 1;
}

function project(row: Row, columns: string): Row {
  const cols = columns.split(",").map((c) => c.trim()).filter(Boolean);
  if (!cols.length || cols.includes("*")) return { ...row };
  return Object.fromEntries(cols.map((c) => [c, row[c] ?? null]));
}

type Op = "select" | "insert" | "update" | "upsert" | "delete";

/** Supabase sent rows as JSON, which drops undefined keys: a missing value left the column alone. */
const defined = (r: Row): Row => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined));

class Query implements PromiseLike<Result> {
  private op: Op = "select";
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private max: number | null = null;
  private columns: string | null = null; // what to return; null = nothing (a bare write)
  private payload: Row[] = [];
  private patch: Row = {};
  private conflict: string[] = [];
  private countMode = false;
  private headOnly = false;
  private one: "single" | "maybe" | null = null;

  constructor(private dir: string, private table: string) {}

  select(columns = "*", opts: { count?: string; head?: boolean } = {}) {
    this.columns = columns;
    if (opts.count) this.countMode = true;
    if (opts.head) this.headOnly = true;
    return this;
  }

  insert(rows: Row | Row[], opts: { count?: string } = {}) {
    this.op = "insert";
    this.payload = (Array.isArray(rows) ? rows : [rows]).map(defined);
    if (opts.count) this.countMode = true;
    return this;
  }

  upsert(rows: Row | Row[], opts: { onConflict?: string } = {}) {
    this.op = "upsert";
    this.payload = (Array.isArray(rows) ? rows : [rows]).map(defined);
    this.conflict = opts.onConflict ? opts.onConflict.split(",").map((c) => c.trim()) : KEYS[this.table] ?? ["id"];
    return this;
  }

  update(patch: Row) {
    this.op = "update";
    this.patch = defined(patch);
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, v: unknown) {
    this.filters.push((r) => r[col] === v);
    return this;
  }

  in(col: string, vs: unknown[]) {
    this.filters.push((r) => vs.includes(r[col]));
    return this;
  }

  gte(col: string, v: unknown) {
    this.filters.push((r) => r[col] !== null && r[col] !== undefined && compare(r[col], v) >= 0);
    return this;
  }

  like(col: string, pattern: string) {
    const re = likeRegex(pattern);
    this.filters.push((r) => typeof r[col] === "string" && re.test(r[col] as string));
    return this;
  }

  ilike(col: string, pattern: string) {
    const re = likeRegex(pattern, "i");
    this.filters.push((r) => typeof r[col] === "string" && re.test(r[col] as string));
    return this;
  }

  order(col: string, opts: { ascending?: boolean } = {}) {
    this.orders.push({ col, asc: opts.ascending !== false });
    return this;
  }

  limit(n: number) {
    this.max = n;
    return this;
  }

  single() {
    this.one = "single";
    return this;
  }

  maybeSingle() {
    this.one = "maybe";
    return this;
  }

  then<A = Result, B = never>(ok?: ((r: Result) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    let result: Result;
    try {
      result = this.run();
    } catch (e) {
      result = { data: null, error: { message: e instanceof Error ? e.message : String(e) } };
    }
    return Promise.resolve(result).then(ok, no);
  }

  private matches = (r: Row) => this.filters.every((f) => f(r));

  private run(): Result {
    if (this.columns?.includes("(")) throw new Error(`joins aren't supported by Sentinel's file store: ${this.columns}`);
    const rows = read(this.dir, this.table);
    let out: Row[];

    if (this.op === "select") {
      out = rows.filter(this.matches);
    } else if (this.op === "insert") {
      out = this.payload.map((p) => ({ ...defaults(this.table), ...p }));
      write(this.dir, this.table, [...rows, ...out]);
    } else if (this.op === "upsert") {
      out = [];
      for (const p of this.payload) {
        const at = rows.findIndex((r) => this.conflict.every((c) => r[c] === p[c]));
        const row = at >= 0 ? { ...rows[at], ...p } : { ...defaults(this.table), ...p };
        if (at >= 0) rows[at] = row;
        else rows.push(row);
        out.push(row);
      }
      write(this.dir, this.table, rows);
    } else if (this.op === "update") {
      out = [];
      const next = rows.map((r) => {
        if (!this.matches(r)) return r;
        const row = { ...r, ...this.patch };
        out.push(row);
        return row;
      });
      write(this.dir, this.table, next);
    } else {
      out = rows.filter(this.matches);
      write(this.dir, this.table, rows.filter((r) => !this.matches(r)));
    }

    const count = this.countMode ? out.length : null;
    if (this.op !== "select" && this.columns === null) return { data: null, error: null, count };

    for (const o of [...this.orders].reverse()) {
      const key = (r: Row) => sortKey(this.table, o.col, r[o.col]);
      out = [...out].sort((a, b) => (o.asc ? 1 : -1) * compare(key(a), key(b)));
    }
    if (this.max !== null) out = out.slice(0, this.max);
    if (this.headOnly) return { data: null, error: null, count };
    const data = out.map((r) => project(r, this.columns ?? "*"));

    if (this.one) {
      if (data.length > 1) return { data: null, error: { message: `expected one ${this.table} row, found ${data.length}` }, count };
      if (!data.length) return this.one === "single" ? { data: null, error: { message: `no ${this.table} row found` }, count } : { data: null, error: null, count };
      return { data: data[0], error: null, count };
    }
    return { data, error: null, count };
  }
}

export class FileDb {
  constructor(readonly dir: string = dataDir()) {}

  from(table: string) {
    return new Query(this.dir, table);
  }
}

let shared: FileDb | null = null;

/**
 * The client every data function uses. Typed loosely on purpose: callers treat
 * it as the Supabase client they were written for.
 */
export function fileDb(): FileDb {
  const dir = dataDir();
  if (!shared || shared.dir !== dir) shared = new FileDb(dir);
  return shared;
}
