// ============================================
// Hostinger MySQL + Local Auth + Local Storage Adapter
// ============================================
// Drop-in replacement for the previous Supabase client utilities so all
// Server Components, Route Handlers, and Server Actions run directly on
// Hostinger MySQL (`mysql2`), signed HTTP-only cookie sessions, and local
// disk uploads — with zero dependency on external Supabase services.

import crypto from "crypto";
import { cookies } from "next/headers";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getMysqlPool } from "@/lib/mysql-pool";
import { MYSQL_SCHEMA_META } from "@/lib/mysql-schema-meta";
import { createLocalStorage } from "@/lib/file-storage";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth-token";

// ============================================
// Helpers: Identifiers, Dates, Passwords, Types
// ============================================

const SAFE_IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function quoteIdent(name: string): string {
  const trimmed = name.trim();
  if (!SAFE_IDENT.test(trimmed)) {
    throw new Error(`Unsafe SQL identifier: ${name}`);
  }
  return `\`${trimmed}\``;
}

function nowMysqlDateTime(): string {
  const d = new Date();
  return d.toISOString().slice(0, 23).replace("T", " ");
}

function toMysqlDateTime(val: unknown): string | null {
  if (val === null || val === undefined || val === "") return null;
  if (val instanceof Date) {
    return val.toISOString().slice(0, 23).replace("T", " ");
  }
  const s = String(val).trim();
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 23).replace("T", " ");
  }
  return s.slice(0, 23).replace("T", " ");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const dk = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${dk.toString("hex")}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const actual = crypto.scryptSync(password, salt, expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = Math.floor(Math.random() * 100000)
    .toString()
    .padStart(5, "0");
  return `RPH-${datePart}-${randPart}`;
}

function generateTicketNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `TKT-${datePart}-${randPart}`;
}

function serializeValue(table: string, col: string, val: unknown): unknown {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const meta = MYSQL_SCHEMA_META[table];
  if (meta?.booleans.includes(col)) {
    return val ? 1 : 0;
  }
  if (meta?.dates.includes(col)) {
    return toMysqlDateTime(val);
  }
  if (meta?.jsons.includes(col) || typeof val === "object") {
    return typeof val === "string" ? val : JSON.stringify(val);
  }
  if (typeof val === "boolean") {
    return val ? 1 : 0;
  }
  return val;
}

function deserializeRow(table: string, row: Record<string, any>): Record<string, any> {
  const meta = MYSQL_SCHEMA_META[table];
  const out: Record<string, any> = {};
  for (const [col, val] of Object.entries(row)) {
    if (val === null || val === undefined) {
      out[col] = val;
      continue;
    }
    if (meta?.booleans.includes(col)) {
      out[col] = Boolean(val);
    } else if (meta?.dates.includes(col)) {
      out[col] = val instanceof Date ? val.toISOString() : String(val);
    } else if (meta?.jsons.includes(col)) {
      if (typeof val === "string") {
        try {
          out[col] = JSON.parse(val);
        } catch {
          out[col] = val;
        }
      } else {
        out[col] = val;
      }
    } else if (val instanceof Date) {
      out[col] = val.toISOString();
    } else {
      out[col] = val;
    }
  }
  return out;
}

// ============================================
// Relational Select Parser
// ============================================

interface RelationSpec {
  alias: string;
  targetTable: string;
  columns: string[];
  fkColumn: string;
}

function parseSelectExpression(selectExpr: string): {
  baseColumns: string[];
  relations: RelationSpec[];
} {
  const relations: RelationSpec[] = [];
  // Match patterns like `user:profiles(name, image)` or `product:products(name, slug)`
  const cleaned = selectExpr.replace(
    /([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]+)\)/g,
    (_full, alias: string, targetTable: string, inner: string) => {
      const cols = inner
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      relations.push({
        alias,
        targetTable,
        columns: cols,
        fkColumn: `${alias}_id`,
      });
      return "";
    }
  );

  const baseColumns = cleaned
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  return {
    baseColumns: baseColumns.length > 0 ? baseColumns : ["*"],
    relations,
  };
}

// ============================================
// MySQL QueryBuilder (Supabase-compatible API)
// ============================================

interface QueryResult<T = any> {
  data: T;
  error: { message: string; code?: string } | null;
  count?: number | null;
}

type OpMode = "select" | "insert" | "update" | "upsert" | "delete";

interface FilterClause {
  sql: string;
  params: unknown[];
}

class MysqlQueryBuilder implements PromiseLike<QueryResult> {
  private table: string;
  private mode: OpMode = "select";
  private selectExpr: string = "*";
  private countMode: "exact" | null = null;
  private headOnly: boolean = false;
  private returnRows: boolean = false;
  private payload: any = null;
  private upsertConflictCols: string[] = [];
  private filters: FilterClause[] = [];
  private orders: Array<{ col: string; ascending: boolean }> = [];
  private limitVal: number | null = null;
  private offsetVal: number | null = null;
  private expectSingle: "none" | "single" | "maybeSingle" = "none";

  constructor(table: string) {
    this.table = table;
  }

  select(
    columns: string = "*",
    options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }
  ): this {
    this.selectExpr = columns || "*";
    if (options?.count) this.countMode = "exact";
    if (options?.head) this.headOnly = true;
    if (this.mode !== "select") {
      this.returnRows = true;
    }
    return this;
  }

  insert(values: Record<string, any> | Array<Record<string, any>>): this {
    this.mode = "insert";
    this.payload = Array.isArray(values) ? values : [values];
    return this;
  }

  update(values: Record<string, any>): this {
    this.mode = "update";
    this.payload = values;
    return this;
  }

  upsert(
    values: Record<string, any> | Array<Record<string, any>>,
    options?: { onConflict?: string }
  ): this {
    this.mode = "upsert";
    this.payload = Array.isArray(values) ? values : [values];
    if (options?.onConflict) {
      this.upsertConflictCols = options.onConflict
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
    }
    return this;
  }

  delete(): this {
    this.mode = "delete";
    return this;
  }

  eq(col: string, val: unknown): this {
    const serialized = serializeValue(this.table, col, val);
    if (serialized === null) {
      this.filters.push({ sql: `${quoteIdent(col)} IS NULL`, params: [] });
    } else {
      this.filters.push({ sql: `${quoteIdent(col)} = ?`, params: [serialized] });
    }
    return this;
  }

  neq(col: string, val: unknown): this {
    const serialized = serializeValue(this.table, col, val);
    if (serialized === null) {
      this.filters.push({ sql: `${quoteIdent(col)} IS NOT NULL`, params: [] });
    } else {
      this.filters.push({ sql: `${quoteIdent(col)} <> ?`, params: [serialized] });
    }
    return this;
  }

  gt(col: string, val: unknown): this {
    this.filters.push({
      sql: `${quoteIdent(col)} > ?`,
      params: [serializeValue(this.table, col, val)],
    });
    return this;
  }

  gte(col: string, val: unknown): this {
    this.filters.push({
      sql: `${quoteIdent(col)} >= ?`,
      params: [serializeValue(this.table, col, val)],
    });
    return this;
  }

  lt(col: string, val: unknown): this {
    this.filters.push({
      sql: `${quoteIdent(col)} < ?`,
      params: [serializeValue(this.table, col, val)],
    });
    return this;
  }

  lte(col: string, val: unknown): this {
    this.filters.push({
      sql: `${quoteIdent(col)} <= ?`,
      params: [serializeValue(this.table, col, val)],
    });
    return this;
  }

  like(col: string, pattern: string): this {
    this.filters.push({ sql: `${quoteIdent(col)} LIKE ?`, params: [pattern] });
    return this;
  }

  ilike(col: string, pattern: string): this {
    this.filters.push({
      sql: `LOWER(${quoteIdent(col)}) LIKE LOWER(?)`,
      params: [pattern],
    });
    return this;
  }

  is(col: string, val: null | boolean): this {
    if (val === null) {
      this.filters.push({ sql: `${quoteIdent(col)} IS NULL`, params: [] });
    } else {
      this.filters.push({ sql: `${quoteIdent(col)} = ?`, params: [val ? 1 : 0] });
    }
    return this;
  }

  in(col: string, values: unknown[]): this {
    if (!values || values.length === 0) {
      this.filters.push({ sql: "1 = 0", params: [] });
      return this;
    }
    const placeholders = values.map(() => "?").join(", ");
    this.filters.push({
      sql: `${quoteIdent(col)} IN (${placeholders})`,
      params: values.map((v) => serializeValue(this.table, col, v)),
    });
    return this;
  }

  not(col: string, op: string, val: unknown): this {
    const cleanOp = op.toLowerCase();
    if (cleanOp === "eq") {
      return this.neq(col, val);
    }
    if (cleanOp === "is" && val === null) {
      this.filters.push({ sql: `${quoteIdent(col)} IS NOT NULL`, params: [] });
      return this;
    }
    if (cleanOp === "in" && Array.isArray(val)) {
      if (val.length === 0) return this;
      const placeholders = val.map(() => "?").join(", ");
      this.filters.push({
        sql: `${quoteIdent(col)} NOT IN (${placeholders})`,
        params: val.map((v) => serializeValue(this.table, col, v)),
      });
      return this;
    }
    this.filters.push({
      sql: `NOT (${quoteIdent(col)} = ?)`,
      params: [serializeValue(this.table, col, val)],
    });
    return this;
  }

  filter(col: string, op: string, val: unknown): this {
    const cleanOp = op.toLowerCase();
    if (cleanOp === "eq") return this.eq(col, val);
    if (cleanOp === "neq") return this.neq(col, val);
    if (cleanOp === "gt") return this.gt(col, val);
    if (cleanOp === "gte") return this.gte(col, val);
    if (cleanOp === "lt") return this.lt(col, val);
    if (cleanOp === "lte") return this.lte(col, val);
    if (cleanOp === "like") return this.like(col, String(val));
    if (cleanOp === "ilike") return this.ilike(col, String(val));
    if (cleanOp === "is") return this.is(col, val as null | boolean);
    return this.eq(col, val);
  }

  or(expr: string): this {
    // Parse PostgREST-style OR expressions: "col1.op.val1,col2.op.val2"
    const parts = expr.split(",").map((p) => p.trim()).filter(Boolean);
    const subSql: string[] = [];
    const subParams: unknown[] = [];

    for (const part of parts) {
      const firstDot = part.indexOf(".");
      if (firstDot <= 0) continue;
      const secondDot = part.indexOf(".", firstDot + 1);
      if (secondDot <= firstDot) continue;

      const col = part.slice(0, firstDot).trim();
      const op = part.slice(firstDot + 1, secondDot).trim().toLowerCase();
      const rawVal = part.slice(secondDot + 1);

      const qCol = quoteIdent(col);
      if (op === "eq") {
        subSql.push(`${qCol} = ?`);
        subParams.push(serializeValue(this.table, col, rawVal));
      } else if (op === "neq") {
        subSql.push(`${qCol} <> ?`);
        subParams.push(serializeValue(this.table, col, rawVal));
      } else if (op === "ilike") {
        subSql.push(`LOWER(${qCol}) LIKE LOWER(?)`);
        subParams.push(rawVal);
      } else if (op === "like") {
        subSql.push(`${qCol} LIKE ?`);
        subParams.push(rawVal);
      } else if (op === "gt") {
        subSql.push(`${qCol} > ?`);
        subParams.push(rawVal);
      } else if (op === "gte") {
        subSql.push(`${qCol} >= ?`);
        subParams.push(rawVal);
      } else if (op === "lt") {
        subSql.push(`${qCol} < ?`);
        subParams.push(rawVal);
      } else if (op === "lte") {
        subSql.push(`${qCol} <= ?`);
        subParams.push(rawVal);
      } else if (op === "is" && rawVal === "null") {
        subSql.push(`${qCol} IS NULL`);
      }
    }

    if (subSql.length > 0) {
      this.filters.push({
        sql: `(${subSql.join(" OR ")})`,
        params: subParams,
      });
    }
    return this;
  }

  order(col: string, options?: { ascending?: boolean; nullsFirst?: boolean }): this {
    this.orders.push({
      col,
      ascending: options?.ascending !== false,
    });
    return this;
  }

  limit(n: number): this {
    this.limitVal = n;
    return this;
  }

  range(from: number, to: number): this {
    this.offsetVal = Math.max(0, from);
    this.limitVal = Math.max(0, to - from + 1);
    return this;
  }

  single(): this {
    this.expectSingle = "single";
    return this;
  }

  maybeSingle(): this {
    this.expectSingle = "maybeSingle";
    return this;
  }

  abortSignal(_signal: AbortSignal): this {
    return this;
  }

  private buildWhere(): { sql: string; params: unknown[] } {
    if (this.filters.length === 0) return { sql: "", params: [] };
    const clauses = this.filters.map((f) => f.sql).join(" AND ");
    const params = this.filters.flatMap((f) => f.params);
    return { sql: ` WHERE ${clauses}`, params };
  }

  private buildOrderLimit(): string {
    let sql = "";
    if (this.orders.length > 0) {
      const parts = this.orders.map(
        (o) => `${quoteIdent(o.col)} ${o.ascending ? "ASC" : "DESC"}`
      );
      sql += ` ORDER BY ${parts.join(", ")}`;
    }
    if (this.limitVal !== null) {
      sql += ` LIMIT ${Math.max(0, Math.floor(this.limitVal))}`;
      if (this.offsetVal !== null) {
        sql += ` OFFSET ${Math.max(0, Math.floor(this.offsetVal))}`;
      }
    }
    return sql;
  }

  private prepareInsertRow(raw: Record<string, any>): Record<string, any> {
    const meta = MYSQL_SCHEMA_META[this.table];
    const row: Record<string, any> = {};
    const now = nowMysqlDateTime();

    // Auto-populate UUID primary key if omitted
    if (meta?.pk.length === 1 && meta.pk[0] === "id" && !raw.id) {
      row.id = crypto.randomUUID();
    }

    // Auto-populate generated business numbers if omitted
    if (this.table === "orders" && !raw.order_number) {
      row.order_number = generateOrderNumber();
    }
    if (this.table === "support_tickets" && !raw.ticket_number) {
      row.ticket_number = generateTicketNumber();
    }

    // Auto-populate standard timestamps if column exists in table and omitted
    if (meta) {
      for (const tsCol of ["created_at", "updated_at", "placed_at", "timestamp", "added_at", "viewed_at", "subscribed_at"]) {
        if (meta.columns.includes(tsCol) && raw[tsCol] === undefined) {
          row[tsCol] = now;
        }
      }
    }

    for (const [k, v] of Object.entries(raw)) {
      if (v === undefined) continue;
      row[k] = serializeValue(this.table, k, v);
    }

    return row;
  }

  private async attachRelations(
    rows: Record<string, any>[],
    relations: RelationSpec[]
  ): Promise<void> {
    if (rows.length === 0 || relations.length === 0) return;
    const pool = getMysqlPool();

    for (const rel of relations) {
      const fkValues = Array.from(
        new Set(rows.map((r) => r[rel.fkColumn]).filter((v) => v != null))
      );
      if (fkValues.length === 0) {
        for (const r of rows) r[rel.alias] = null;
        continue;
      }

      const selectCols = Array.from(new Set(["id", ...rel.columns]))
        .map((c) => (c === "*" ? "*" : quoteIdent(c)))
        .join(", ");
      const placeholders = fkValues.map(() => "?").join(", ");
      const [relRows] = await pool.query<RowDataPacket[]>(
        `SELECT ${selectCols} FROM ${quoteIdent(rel.targetTable)} WHERE \`id\` IN (${placeholders})`,
        fkValues
      );

      const map = new Map<string, Record<string, any>>();
      for (const rr of relRows) {
        const clean = deserializeRow(rel.targetTable, rr);
        const picked: Record<string, any> = {};
        if (rel.columns.includes("*")) {
          Object.assign(picked, clean);
        } else {
          for (const c of rel.columns) picked[c] = clean[c];
        }
        map.set(String(clean.id), picked);
      }

      for (const r of rows) {
        const fk = r[rel.fkColumn];
        r[rel.alias] = fk != null ? map.get(String(fk)) ?? null : null;
      }
    }
  }

  private finalizeSingle(rows: Record<string, any>[], count?: number | null): QueryResult {
    if (this.expectSingle === "single") {
      if (rows.length === 0) {
        return {
          data: null,
          error: { message: "No rows returned", code: "PGRST116" },
          count: count ?? null,
        };
      }
      return { data: rows[0], error: null, count: count ?? null };
    }
    if (this.expectSingle === "maybeSingle") {
      return { data: rows[0] ?? null, error: null, count: count ?? null };
    }
    return { data: rows, error: null, count: count ?? null };
  }

  async execute(): Promise<QueryResult> {
    const pool = getMysqlPool();
    const qTable = quoteIdent(this.table);

    try {
      if (this.mode === "select") {
        const where = this.buildWhere();
        let totalCount: number | null = null;

        if (this.countMode === "exact") {
          const [cntRows] = await pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS cnt FROM ${qTable}${where.sql}`,
            where.params
          );
          totalCount = Number(cntRows[0]?.cnt ?? 0);
          if (this.headOnly) {
            return { data: null, error: null, count: totalCount };
          }
        }

        const { baseColumns, relations } = parseSelectExpression(this.selectExpr);
        let colSql: string;
        if (baseColumns.includes("*")) {
          colSql = "*";
        } else {
          const needed = new Set(baseColumns);
          for (const rel of relations) needed.add(rel.fkColumn);
          colSql = Array.from(needed).map(quoteIdent).join(", ");
        }

        const sql = `SELECT ${colSql} FROM ${qTable}${where.sql}${this.buildOrderLimit()}`;
        const [rawRows] = await pool.query<RowDataPacket[]>(sql, where.params);
        const rows = rawRows.map((r) => deserializeRow(this.table, r));

        if (relations.length > 0) {
          await this.attachRelations(rows, relations);
        }

        return this.finalizeSingle(rows, totalCount);
      }

      if (this.mode === "insert" || this.mode === "upsert") {
        const inputRows: Array<Record<string, any>> = this.payload || [];
        if (inputRows.length === 0) {
          return this.finalizeSingle([]);
        }

        const prepared = inputRows.map((r) => this.prepareInsertRow(r));
        const allCols = Array.from(
          new Set(prepared.flatMap((r) => Object.keys(r)))
        );
        const colList = allCols.map(quoteIdent).join(", ");
        const rowPlaceholder = `(${allCols.map(() => "?").join(", ")})`;
        const allPlaceholders = prepared.map(() => rowPlaceholder).join(", ");
        const params = prepared.flatMap((r) =>
          allCols.map((c) => (r[c] === undefined ? null : r[c]))
        );

        let sql = `INSERT INTO ${qTable} (${colList}) VALUES ${allPlaceholders}`;
        if (this.mode === "upsert") {
          const skipCols = new Set(
            this.upsertConflictCols.length > 0
              ? this.upsertConflictCols
              : MYSQL_SCHEMA_META[this.table]?.pk || ["id"]
          );
          const updateCols = allCols.filter((c) => !skipCols.has(c));
          const targetCols = updateCols.length > 0 ? updateCols : allCols;
          const updates = targetCols
            .map((c) => `${quoteIdent(c)} = VALUES(${quoteIdent(c)})`)
            .join(", ");
          sql += ` ON DUPLICATE KEY UPDATE ${updates}`;
        }

        await pool.query<ResultSetHeader>(sql, params);

        if (!this.returnRows) {
          return { data: null, error: null };
        }

        const meta = MYSQL_SCHEMA_META[this.table];
        const pkCol = meta?.pk[0] || "id";
        const pkVals = prepared.map((r) => r[pkCol]).filter((v) => v != null);
        if (pkVals.length > 0) {
          const placeholders = pkVals.map(() => "?").join(", ");
          const [fetched] = await pool.query<RowDataPacket[]>(
            `SELECT * FROM ${qTable} WHERE ${quoteIdent(pkCol)} IN (${placeholders})`,
            pkVals
          );
          const rows = fetched.map((r) => deserializeRow(this.table, r));
          return this.finalizeSingle(rows);
        }

        return this.finalizeSingle(prepared.map((r) => deserializeRow(this.table, r)));
      }

      if (this.mode === "update") {
        const patch: Record<string, any> = { ...(this.payload || {}) };
        const meta = MYSQL_SCHEMA_META[this.table];
        if (meta?.columns.includes("updated_at") && patch.updated_at === undefined) {
          patch.updated_at = nowMysqlDateTime();
        }

        const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
        if (entries.length === 0) {
          return { data: null, error: null };
        }

        const setSql = entries.map(([k]) => `${quoteIdent(k)} = ?`).join(", ");
        const setParams = entries.map(([k, v]) => serializeValue(this.table, k, v));
        const where = this.buildWhere();

        await pool.query<ResultSetHeader>(
          `UPDATE ${qTable} SET ${setSql}${where.sql}`,
          [...setParams, ...where.params]
        );

        if (!this.returnRows) {
          return { data: null, error: null };
        }

        const [fetched] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM ${qTable}${where.sql}`,
          where.params
        );
        const rows = fetched.map((r) => deserializeRow(this.table, r));
        return this.finalizeSingle(rows);
      }

      if (this.mode === "delete") {
        const where = this.buildWhere();
        await pool.query<ResultSetHeader>(
          `DELETE FROM ${qTable}${where.sql}`,
          where.params
        );
        return { data: null, error: null };
      }

      return { data: null, error: null };
    } catch (err: any) {
      return {
        data: null,
        error: {
          message: err?.sqlMessage || err?.message || "Database error",
          code: err?.code,
        },
      };
    }
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  catch<TResult = never>(
    onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null
  ): Promise<QueryResult | TResult> {
    return this.execute().catch(onrejected);
  }
}

// ============================================
// Local Auth Engine (MySQL `auth_users` + HTTP-only JWT Cookie)
// ============================================

async function setSessionCookie(userId: string, email: string, role?: string) {
  const token = await signSessionToken({ sub: userId, email, role });
  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  } catch {
    // Ignored when called from a read-only Server Component render
  }
  return token;
}

async function clearSessionCookie() {
  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  } catch {
    // Ignored in read-only Server Component context
  }
}

async function ensureProfileRow(
  userId: string,
  email: string,
  meta?: Record<string, any>
) {
  const pool = getMysqlPool();
  const now = nowMysqlDateTime();
  const name = meta?.full_name || meta?.name || email.split("@")[0];
  const phone = meta?.phone || null;
  const role = meta?.role || "CUSTOMER";
  await pool.query(
    `INSERT IGNORE INTO \`profiles\` (\`id\`, \`email\`, \`name\`, \`phone\`, \`role\`, \`status\`, \`created_at\`, \`updated_at\`)
     VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
    [userId, email, name, phone, role, now, now]
  );
}

function formatAuthUser(row: Record<string, any>) {
  const meta =
    typeof row.user_metadata === "string"
      ? (() => {
          try {
            return JSON.parse(row.user_metadata);
          } catch {
            return {};
          }
        })()
      : row.user_metadata || {};

  return {
    id: row.id as string,
    email: row.email as string,
    user_metadata: meta,
    app_metadata: { provider: "email" },
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at || new Date().toISOString(),
  };
}

function createAuthApi(withCookies: boolean) {
  const adminApi = {
    async createUser(params: {
      email: string;
      password?: string;
      email_confirm?: boolean;
      user_metadata?: Record<string, any>;
    }) {
      try {
        const pool = getMysqlPool();
        const email = params.email.toLowerCase().trim();
        const [existing] = await pool.query<RowDataPacket[]>(
          "SELECT `id` FROM `auth_users` WHERE `email` = ? LIMIT 1",
          [email]
        );
        if (existing.length > 0) {
          return {
            data: { user: null },
            error: { message: "A user with this email address has already been registered" },
          };
        }

        const id = crypto.randomUUID();
        const now = nowMysqlDateTime();
        const pwHash = hashPassword(params.password || crypto.randomBytes(16).toString("hex"));
        const meta = params.user_metadata || {};

        await pool.query(
          `INSERT INTO \`auth_users\` (\`id\`, \`email\`, \`password_hash\`, \`email_confirmed\`, \`user_metadata\`, \`created_at\`, \`updated_at\`)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [id, email, pwHash, params.email_confirm === false ? 0 : 1, JSON.stringify(meta), now, now]
        );

        await ensureProfileRow(id, email, meta);

        return {
          data: {
            user: formatAuthUser({
              id,
              email,
              user_metadata: meta,
              created_at: now,
            }),
          },
          error: null,
        };
      } catch (e: any) {
        return {
          data: { user: null },
          error: { message: e?.sqlMessage || e?.message || "Failed to create user" },
        };
      }
    },

    async updateUserById(
      userId: string,
      updates: {
        email?: string;
        password?: string;
        email_confirm?: boolean;
        user_metadata?: Record<string, any>;
      }
    ) {
      try {
        const pool = getMysqlPool();
        const fields: string[] = [];
        const params: unknown[] = [];

        if (updates.email) {
          fields.push("`email` = ?");
          params.push(updates.email.toLowerCase().trim());
        }
        if (updates.password) {
          fields.push("`password_hash` = ?");
          params.push(hashPassword(updates.password));
        }
        if (updates.email_confirm !== undefined) {
          fields.push("`email_confirmed` = ?");
          params.push(updates.email_confirm ? 1 : 0);
        }
        if (updates.user_metadata !== undefined) {
          fields.push("`user_metadata` = ?");
          params.push(JSON.stringify(updates.user_metadata));
        }
        fields.push("`updated_at` = ?");
        params.push(nowMysqlDateTime());

        if (fields.length > 0) {
          params.push(userId);
          await pool.query(
            `UPDATE \`auth_users\` SET ${fields.join(", ")} WHERE \`id\` = ?`,
            params
          );
        }

        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT * FROM `auth_users` WHERE `id` = ? LIMIT 1",
          [userId]
        );
        return {
          data: { user: rows[0] ? formatAuthUser(rows[0]) : null },
          error: null,
        };
      } catch (e: any) {
        return {
          data: { user: null },
          error: { message: e?.sqlMessage || e?.message || "Failed to update user" },
        };
      }
    },

    async deleteUser(userId: string) {
      try {
        const pool = getMysqlPool();
        await pool.query("DELETE FROM `auth_users` WHERE `id` = ?", [userId]);
        return { data: { user: null }, error: null };
      } catch (e: any) {
        return {
          data: { user: null },
          error: { message: e?.sqlMessage || e?.message || "Failed to delete user" },
        };
      }
    },

    async listUsers(_params?: any) {
      try {
        const pool = getMysqlPool();
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT * FROM `auth_users` ORDER BY `created_at` DESC"
        );
        return {
          data: { users: rows.map(formatAuthUser) },
          error: null,
        };
      } catch (e: any) {
        return {
          data: { users: [] },
          error: { message: e?.sqlMessage || e?.message || "Failed to list users" },
        };
      }
    },
  };

  return {
    admin: adminApi,

    async getSession() {
      if (!withCookies) return { data: { session: null }, error: null };
      try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
        const payload = await verifySessionToken(token);
        if (!payload) return { data: { session: null }, error: null };
        return {
          data: {
            session: {
              access_token: token!,
              user: { id: payload.sub, email: payload.email },
            },
          },
          error: null,
        };
      } catch {
        return { data: { session: null }, error: null };
      }
    },

    async getUser() {
      if (!withCookies) return { data: { user: null }, error: null };
      try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
        const payload = await verifySessionToken(token);
        if (!payload) return { data: { user: null }, error: null };

        const pool = getMysqlPool();
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT * FROM `auth_users` WHERE `id` = ? LIMIT 1",
          [payload.sub]
        );
        if (!rows[0]) return { data: { user: null }, error: null };
        return { data: { user: formatAuthUser(rows[0]) }, error: null };
      } catch {
        return { data: { user: null }, error: null };
      }
    },

    async signInWithPassword({ email, password }: { email: string; password: string }) {
      try {
        const pool = getMysqlPool();
        const normEmail = email.toLowerCase().trim();
        const [rows] = await pool.query<RowDataPacket[]>(
          "SELECT * FROM `auth_users` WHERE `email` = ? LIMIT 1",
          [normEmail]
        );
        let userRow = rows[0];

        // Check normal DB password hash first
        let passwordValid = Boolean(
          userRow && verifyPassword(password, userRow.password_hash)
        );

        // Also honor ADMIN_EMAIL + ADMIN_PASSWORD environment variables if configured
        // in Hostinger Environment Variables, syncing the DB admin row automatically.
        const envAdminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
        const envAdminPass = process.env.ADMIN_PASSWORD || "";
        if (
          !passwordValid &&
          envAdminEmail &&
          envAdminPass &&
          normEmail === envAdminEmail &&
          password === envAdminPass
        ) {
          passwordValid = true;
          const now = nowMysqlDateTime();
          const newHash = hashPassword(password);
          if (userRow) {
            await pool.query(
              "UPDATE `auth_users` SET `password_hash` = ?, `updated_at` = ? WHERE `id` = ?",
              [newHash, now, userRow.id]
            );
          } else {
            const newId = crypto.randomUUID();
            await pool.query(
              `INSERT INTO \`auth_users\` (\`id\`, \`email\`, \`password_hash\`, \`email_confirmed\`, \`user_metadata\`, \`created_at\`, \`updated_at\`)
               VALUES (?, ?, ?, 1, ?, ?, ?)`,
              [newId, normEmail, newHash, JSON.stringify({ role: "SUPER_ADMIN", name: "Admin" }), now, now]
            );
            await ensureProfileRow(newId, normEmail, { role: "SUPER_ADMIN", name: "Admin" });
            const [freshRows] = await pool.query<RowDataPacket[]>(
              "SELECT * FROM `auth_users` WHERE `id` = ? LIMIT 1",
              [newId]
            );
            userRow = freshRows[0];
          }
        }

        if (!userRow || !passwordValid) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
          };
        }

        const [profRows] = await pool.query<RowDataPacket[]>(
          "SELECT `role` FROM `profiles` WHERE `id` = ? LIMIT 1",
          [userRow.id]
        );
        const role = profRows[0]?.role || "CUSTOMER";
        const token = withCookies
          ? await setSessionCookie(userRow.id, userRow.email, role)
          : "";

        const user = formatAuthUser(userRow);
        return {
          data: {
            user,
            session: { access_token: token, user },
          },
          error: null,
        };
      } catch (e: any) {
        return {
          data: { user: null, session: null },
          error: { message: e?.sqlMessage || e?.message || "Sign in failed" },
        };
      }
    },

    async signUp({
      email,
      password,
      options,
    }: {
      email: string;
      password: string;
      options?: { data?: Record<string, any> };
    }) {
      const created = await adminApi.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: options?.data,
      });
      if (created.error || !created.data.user) {
        return { data: { user: null, session: null }, error: created.error };
      }
      const user = created.data.user;
      const token = withCookies
        ? await setSessionCookie(user.id, user.email, "CUSTOMER")
        : "";
      return {
        data: { user, session: { access_token: token, user } },
        error: null,
      };
    },

    async signOut() {
      if (withCookies) {
        await clearSessionCookie();
      }
      return { error: null };
    },

    async signInWithOAuth(_params: any) {
      return {
        data: { url: null },
        error: { message: "Google OAuth is not configured on self-hosted auth. Please sign in with email or phone." },
      };
    },

    async exchangeCodeForSession(_code: string) {
      return {
        data: { session: null, user: null },
        error: { message: "OAuth code exchange is not enabled." },
      };
    },

    async resetPasswordForEmail(_email: string, _options?: any) {
      return {
        data: {},
        error: {
          message: "Please contact store support on WhatsApp to reset your password.",
        },
      };
    },
  };
}

// ============================================
// Public Factory Exports
// ============================================

function buildClient(withCookies: boolean) {
  return {
    from(table: string) {
      return new MysqlQueryBuilder(table);
    },
    auth: createAuthApi(withCookies),
    storage: createLocalStorage(),
  };
}

/**
 * Server-side DB + Auth client for Server Components, Route Handlers, and Server Actions.
 */
export async function createServerClientHelper() {
  return buildClient(true);
}

/**
 * Admin DB + Auth + Storage client (server-only).
 */
export function createAdminClient() {
  return buildClient(false);
}

/**
 * Legacy browser helper stub — all DB queries run server-side now.
 */
export function createClient() {
  throw new Error(
    "Direct browser database access is disabled for security. Use server actions or API routes."
  );
}
