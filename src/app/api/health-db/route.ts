import fs from "fs";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { ensureEnvLoaded, getMysqlPool } from "@/lib/mysql-pool";
import { getUploadRoot } from "@/lib/file-storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const envSource = ensureEnvLoaded();
  const uploadDir = getUploadRoot();
  const uploadDirExists = fs.existsSync(uploadDir);

  const info: Record<string, any> = {
    ok: false,
    envSource,
    host: process.env.MYSQL_HOST || null,
    port: process.env.MYSQL_PORT || "3306",
    database: process.env.MYSQL_DATABASE || null,
    hasUser: Boolean(process.env.MYSQL_USER),
    hasPassword: Boolean(process.env.MYSQL_PASSWORD),
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    cwd: process.cwd(),
    uploadDir,
    uploadDirExists,
  };

  try {
    const pool = getMysqlPool();
    const [catRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM `categories`"
    );
    const [prodRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM `products`"
    );
    info.ok = true;
    info.categoryCount = Number(catRows[0]?.cnt ?? 0);
    info.productCount = Number(prodRows[0]?.cnt ?? 0);
    return NextResponse.json(info, { status: 200 });
  } catch (err: any) {
    info.error = err?.sqlMessage || err?.message || "Connection failed";
    info.errorCode = err?.code || null;
    return NextResponse.json(info, { status: 500 });
  }
}
