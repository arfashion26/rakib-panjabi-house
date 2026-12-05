import mysql from "mysql2/promise";

const globalForMysql = globalThis as unknown as {
  __rphMysqlPool?: mysql.Pool;
};

function buildPoolConfig(): mysql.PoolOptions {
  // Support either explicit MYSQL_* env vars or a mysql:// DATABASE_URL
  if (process.env.MYSQL_HOST || process.env.MYSQL_DATABASE) {
    return {
      host: process.env.MYSQL_HOST || "127.0.0.1",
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
      host: parsed.hostname || "127.0.0.1",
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
    globalForMysql.__rphMysqlPool = mysql.createPool(buildPoolConfig());
  }
  return globalForMysql.__rphMysqlPool;
}
