import { NextRequest, NextResponse } from "next/server";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";
import { getMysqlPool } from "@/lib/mysql-pool";
import {
  ensureIncompleteOrdersTable,
  parseIncompleteRow,
} from "@/lib/incomplete-orders";

export const dynamic = "force-dynamic";

async function verifyAdmin() {
  const supabase = await createServerClientHelper();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.status !== "ACTIVE" ||
    !["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"].includes(profile.role)
  ) {
    return null;
  }
  return user;
}

/**
 * GET /api/admin/incomplete-orders
 * Lists captured abandoned checkouts with summary metrics.
 */
export async function GET() {
  try {
    const user = await verifyAdmin();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await ensureIncompleteOrdersTable();
    const pool = getMysqlPool();
    const [rows] = await pool.query<any[]>(
      `SELECT * FROM \`incomplete_orders\` ORDER BY \`updated_at\` DESC LIMIT 200`
    );

    const leads = (rows || []).map(parseIncompleteRow);
    const counts = {
      INCOMPLETE: 0,
      CALLED: 0,
      RECOVERED: 0,
      DISMISSED: 0,
    };
    let potentialRevenue = 0;

    for (const l of leads) {
      if (l.status in counts) {
        counts[l.status as keyof typeof counts] += 1;
      }
      if (l.status === "INCOMPLETE" || l.status === "CALLED") {
        potentialRevenue += Number(l.grand_total || 0);
      }
    }

    return NextResponse.json({
      success: true,
      leads,
      counts,
      potentialRevenue,
    });
  } catch (error: any) {
    console.error("GET /api/admin/incomplete-orders error:", error?.message);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load incomplete orders" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/incomplete-orders
 * Updates follow-up status (INCOMPLETE | CALLED | RECOVERED | DISMISSED) and admin note.
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await verifyAdmin();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    const allowedStatuses = ["INCOMPLETE", "CALLED", "RECOVERED", "DISMISSED"];
    const status = body?.status ? String(body.status).toUpperCase() : undefined;
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: "Invalid status" }, { status: 400 });
    }

    await ensureIncompleteOrdersTable();
    const pool = getMysqlPool();

    const sets: string[] = ["`updated_at` = ?"];
    const params: any[] = [new Date()];

    if (status) {
      sets.push("`status` = ?");
      params.push(status);
    }
    if (body?.admin_note !== undefined) {
      sets.push("`admin_note` = ?");
      params.push(String(body.admin_note || "").trim().slice(0, 1000) || null);
    }

    params.push(id);
    await pool.execute(
      `UPDATE \`incomplete_orders\` SET ${sets.join(", ")} WHERE \`id\` = ?`,
      params
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("PATCH /api/admin/incomplete-orders error:", error?.message);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to update lead" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/incomplete-orders?id=...
 * Deletes a single incomplete order record.
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await verifyAdmin();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    await ensureIncompleteOrdersTable();
    const pool = getMysqlPool();
    await pool.execute(`DELETE FROM \`incomplete_orders\` WHERE \`id\` = ?`, [id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/admin/incomplete-orders error:", error?.message);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to delete lead" },
      { status: 500 }
    );
  }
}
