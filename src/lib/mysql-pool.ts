import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";

const globalForMysql = globalThis as unknown as {
  __rphMysqlPool?: mysql.Pool;
  __rphEnvLoaded?: boolean;
  __rphEnvSource?: string;
};

/**
 * Load key=value pairs from a `.env` file if Hostinger did not inject
 * `MYSQL_*` variables directly into `process.env` (for example when `.env`
 * was uploaded to `public_html/.env` via File Manager).
 */
export function ensureEnvLoaded(): string {
  if (process.env.MYSQL_HOST || process.env.MYSQL_DATABASE || process.env.DATABASE_URL) {
    return globalForMysql.__rphEnvSource || "process.env";
  }

  const candidates = [
    path.join(process.cwd(), ".env"),
    path.join(process.cwd(), ".env.local"),
    path.join(process.cwd(), ".env.production"),
    path.join(process.cwd(), "..", ".env"),
    path.join(process.cwd(), "..", "public_html", ".env"),
    path.join(process.cwd(), "..", "..", "public_html", ".env"),
    "/home/u965540789/domains/alrakib.com/public_html/.env",
    "/home/u965540789/public_html/.env",
  ];

  for (const filePath of candidates) {
    try {
      const resolved = path.resolve(filePath);
      if (!fs.existsSync(resolved)) continue;
      const content = fs.readFileSync(resolved, "utf-8");
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key && !process.env[key]) {
          process.env[key] = val;
        }
      }
      globalForMysql.__rphEnvLoaded = true;
      globalForMysql.__rphEnvSource = resolved;
      return resolved;
    } catch {
      // Ignore unreadable paths and continue checking
    }
  }

  return "none";
}

function resolveMysqlHost(rawHost: string): string {
  const host = (rawHost || "127.0.0.1").trim();
  // Inside Hostinger Shared Hosting (/home/uXXXXXXXXX/...), connecting to the
  // external `srvXXXX.hstgr.io` hostname routes over IPv6 and triggers
  // ER_ACCESS_DENIED_ERROR for `'user'@'2a02:4780:...'`. Using `127.0.0.1`
  // connects over local IPv4 loopback where Hostinger grants full DB access.
  if (
    host.endsWith(".hstgr.io") &&
    process.cwd().startsWith("/home/") &&
    process.env.MYSQL_FORCE_EXTERNAL_HOST !== "1"
  ) {
    return "127.0.0.1";
  }
  return host;
}

export function getResolvedMysqlHost(): string {
  ensureEnvLoaded();
  if (process.env.MYSQL_HOST) return resolveMysqlHost(process.env.MYSQL_HOST);
  const dbUrl = process.env.DATABASE_URL || "";
  if (dbUrl.startsWith("mysql://") || dbUrl.startsWith("mysql2://")) {
    try {
      return resolveMysqlHost(new URL(dbUrl).hostname || "127.0.0.1");
    } catch {}
  }
  return "127.0.0.1";
}

function buildPoolConfig(): mysql.PoolOptions {
  ensureEnvLoaded();

  // Support either explicit MYSQL_* env vars or a mysql:// DATABASE_URL
  if (process.env.MYSQL_HOST || process.env.MYSQL_DATABASE) {
    return {
      host: resolveMysqlHost(process.env.MYSQL_HOST || "127.0.0.1"),
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "",
      waitForConnections: true,
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
      queueLimit: 0,
      connectTimeout: 8000,
      decimalNumbers: true,
      timezone: "Z",
      charset: "utf8mb4",
    };
  }

  const dbUrl = process.env.DATABASE_URL || "";
  if (dbUrl.startsWith("mysql://") || dbUrl.startsWith("mysql2://")) {
    const parsed = new URL(dbUrl);
    return {
      host: resolveMysqlHost(parsed.hostname || "127.0.0.1"),
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || ""),
      password: decodeURIComponent(parsed.password || ""),
      database: parsed.pathname.replace(/^\//, ""),
      waitForConnections: true,
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
      queueLimit: 0,
      connectTimeout: 8000,
      decimalNumbers: true,
      timezone: "Z",
      charset: "utf8mb4",
    };
  }

  return {
    host: "127.0.0.1",
    port: 3306,
    user: "",
    password: "",
    database: "",
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 5000,
    decimalNumbers: true,
    timezone: "Z",
    charset: "utf8mb4",
  };
}

export function getMysqlPool(): mysql.Pool {
  if (!globalForMysql.__rphMysqlPool) {
    const cfg = buildPoolConfig();
    const pool = mysql.createPool(cfg);
    // Only cache the pool once database credentials are actually present
    if (cfg.database) {
      globalForMysql.__rphMysqlPool = pool;
    }
    return pool;
  }
  return globalForMysql.__rphMysqlPool;
}
