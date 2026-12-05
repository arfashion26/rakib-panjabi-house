import crypto from "crypto";
import { getMysqlPool } from "@/lib/mysql-pool";

const globalForIncomplete = globalThis as unknown as {
  __rphIncompleteTableReady?: boolean;
};

export interface IncompleteOrderItem {
  productId?: string;
  name: string;
  slug?: string;
  sku?: string;
  image?: string | null;
  price: number;
  discountPrice?: number | null;
  quantity: number;
  selectedSize?: string | null;
  selectedColor?: string | null;
}

export interface IncompleteOrderRecord {
  id: string;
  session_key: string;
  customer_name: string | null;
  customer_phone: string | null;
  address: string | null;
  area: string;
  note: string | null;
  items: IncompleteOrderItem[];
  subtotal: number;
  delivery_charge: number;
  grand_total: number;
  status: "INCOMPLETE" | "CALLED" | "RECOVERED" | "DISMISSED";
  admin_note: string | null;
  converted_order_number: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Auto-create `incomplete_orders` table in Hostinger MySQL if it does not exist yet.
 * Runs once per server boot with zero manual DB migration needed.
 */
export async function ensureIncompleteOrdersTable(): Promise<void> {
  if (globalForIncomplete.__rphIncompleteTableReady) return;
  const pool = getMysqlPool();
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS \`incomplete_orders\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`session_key\` VARCHAR(128) NOT NULL,
      \`customer_name\` VARCHAR(255) DEFAULT NULL,
      \`customer_phone\` VARCHAR(64) DEFAULT NULL,
      \`address\` TEXT DEFAULT NULL,
      \`area\` VARCHAR(32) DEFAULT 'inside_dhaka',
      \`note\` TEXT DEFAULT NULL,
      \`items_json\` LONGTEXT DEFAULT NULL,
      \`subtotal\` DECIMAL(12,2) DEFAULT 0,
      \`delivery_charge\` DECIMAL(12,2) DEFAULT 0,
      \`grand_total\` DECIMAL(12,2) DEFAULT 0,
      \`status\` VARCHAR(32) DEFAULT 'INCOMPLETE',
      \`admin_note\` TEXT DEFAULT NULL,
      \`converted_order_number\` VARCHAR(128) DEFAULT NULL,
      \`created_at\` DATETIME(3) NOT NULL,
      \`updated_at\` DATETIME(3) NOT NULL,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uniq_incomplete_session_key\` (\`session_key\`),
      KEY \`idx_incomplete_status\` (\`status\`),
      KEY \`idx_incomplete_updated\` (\`updated_at\`),
      KEY \`idx_incomplete_phone\` (\`customer_phone\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  globalForIncomplete.__rphIncompleteTableReady = true;
}

export async function upsertIncompleteOrder(input: {
  sessionKey: string;
  name?: string;
  phone?: string;
  address?: string;
  area?: string;
  note?: string;
  items: IncompleteOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}): Promise<void> {
  await ensureIncompleteOrdersTable();
  const pool = getMysqlPool();
  const now = new Date();
  const id = crypto.randomUUID();
  const sessionKey = String(input.sessionKey || "").trim().slice(0, 120);
  if (!sessionKey) return;

  const customerName = (input.name || "").trim().slice(0, 250) || null;
  const customerPhone = (input.phone || "").trim().slice(0, 60) || null;
  const address = (input.address || "").trim().slice(0, 2000) || null;
  const area = input.area === "outside_dhaka" ? "outside_dhaka" : "inside_dhaka";
  const note = (input.note || "").trim().slice(0, 1000) || null;
  const itemsJson = JSON.stringify((input.items || []).slice(0, 50));
  const subtotal = Number(input.subtotal || 0);
  const deliveryCharge = Number(input.deliveryCharge || 0);
  const grandTotal = Number(input.total || 0);

  await pool.execute(
    `
    INSERT INTO \`incomplete_orders\` (
      \`id\`, \`session_key\`, \`customer_name\`, \`customer_phone\`, \`address\`,
      \`area\`, \`note\`, \`items_json\`, \`subtotal\`, \`delivery_charge\`,
      \`grand_total\`, \`status\`, \`created_at\`, \`updated_at\`
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INCOMPLETE', ?, ?)
    ON DUPLICATE KEY UPDATE
      \`customer_name\` = VALUES(\`customer_name\`),
      \`customer_phone\` = VALUES(\`customer_phone\`),
      \`address\` = VALUES(\`address\`),
      \`area\` = VALUES(\`area\`),
      \`note\` = VALUES(\`note\`),
      \`items_json\` = VALUES(\`items_json\`),
      \`subtotal\` = VALUES(\`subtotal\`),
      \`delivery_charge\` = VALUES(\`delivery_charge\`),
      \`grand_total\` = VALUES(\`grand_total\`),
      \`updated_at\` = VALUES(\`updated_at\`)
    `,
    [
      id,
      sessionKey,
      customerName,
      customerPhone,
      address,
      area,
      note,
      itemsJson,
      subtotal,
      deliveryCharge,
      grandTotal,
      now,
      now,
    ]
  );
}

export async function markIncompleteOrderConverted(
  sessionKey: string,
  orderNumber?: string
): Promise<void> {
  await ensureIncompleteOrdersTable();
  const pool = getMysqlPool();
  const cleanKey = String(sessionKey || "").trim().slice(0, 120);
  if (!cleanKey) return;

  await pool.execute(
    `
    UPDATE \`incomplete_orders\`
    SET \`status\` = 'RECOVERED',
        \`converted_order_number\` = ?,
        \`updated_at\` = ?
    WHERE \`session_key\` = ?
    `,
    [orderNumber || null, new Date(), cleanKey]
  );
}

export function parseIncompleteRow(row: any): IncompleteOrderRecord {
  let items: IncompleteOrderItem[] = [];
  if (row.items_json) {
    try {
      const parsed =
        typeof row.items_json === "string" ? JSON.parse(row.items_json) : row.items_json;
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      items = [];
    }
  }
  return {
    id: String(row.id),
    session_key: String(row.session_key),
    customer_name: row.customer_name || null,
    customer_phone: row.customer_phone || null,
    address: row.address || null,
    area: row.area || "inside_dhaka",
    note: row.note || null,
    items,
    subtotal: Number(row.subtotal || 0),
    delivery_charge: Number(row.delivery_charge || 0),
    grand_total: Number(row.grand_total || 0),
    status: (row.status || "INCOMPLETE") as IncompleteOrderRecord["status"],
    admin_note: row.admin_note || null,
    converted_order_number: row.converted_order_number || null,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at || ""),
    updated_at:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at || ""),
  };
}
