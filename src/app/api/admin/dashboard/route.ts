import { NextResponse } from "next/server";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";
import { getMysqlPool } from "@/lib/mysql-pool";
import { ensureIncompleteOrdersTable } from "@/lib/incomplete-orders";

/**
 * GET /api/admin/dashboard
 * Fetches rich real-time dashboard analytics:
 * - Total revenue (PAID/DELIVERED), Pending COD revenue, Today's orders & revenue
 * - Total orders, customers, active products, categories
 * - Order status breakdown
 * - 7-day daily sales & order chart series
 * - Recent 8 orders with payment details
 * - Top/recent 5 active products with thumbnail images
 */
export async function GET() {
  try {
    // Verify admin
    const supabase = await createServerClientHelper();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .single();

    if (!profile || profile.status !== "ACTIVE") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"].includes(profile.role)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all stats in parallel
    const [
      allOrdersRes,
      customersRes,
      productsRes,
      categoriesRes,
      recentOrdersRes,
      spotlightProductsRes,
    ] = await Promise.all([
      admin
        .from("orders")
        .select("grand_total, status, payment_status, placed_at, created_at"),

      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "CUSTOMER"),

      admin
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("status", "ACTIVE"),

      admin
        .from("categories")
        .select("id", { count: "exact", head: true }),

      admin
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_phone, grand_total, status, payment_status, payment_method, placed_at, created_at"
        )
        .order("placed_at", { ascending: false })
        .limit(8),

      admin
        .from("products")
        .select("id, name, slug, sku, price, discount_price, is_best_seller, is_featured, created_at")
        .eq("status", "ACTIVE")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const allOrders = allOrdersRes.data || [];

    // Status counts across all orders
    const statusCounts: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    const nonCancelledOrders: any[] = [];
    for (const o of allOrders) {
      const st = String(o.status || "PENDING").toUpperCase();
      if (st in statusCounts) {
        statusCounts[st] += 1;
      } else {
        statusCounts[st] = (statusCounts[st] || 0) + 1;
      }
      if (st !== "CANCELLED") {
        nonCancelledOrders.push(o);
      }
    }

    // Revenue metrics
    const totalRevenue = nonCancelledOrders
      .filter((o) => o.payment_status === "PAID" || o.status === "DELIVERED")
      .reduce((sum, o) => sum + Number(o.grand_total || 0), 0);

    const pendingRevenue = nonCancelledOrders
      .filter((o) => o.payment_status !== "PAID" && o.status !== "DELIVERED")
      .reduce((sum, o) => sum + Number(o.grand_total || 0), 0);

    // Build last 7 days chart buckets (local/UTC date key YYYY-MM-DD)
    const now = new Date();
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const bucketMap = new Map<string, { date: string; label: string; orders: number; revenue: number }>();
    const orderedKeys: string[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      orderedKeys.push(key);
      bucketMap.set(key, {
        date: key,
        label: i === 0 ? "Today" : dayLabels[d.getDay()],
        orders: 0,
        revenue: 0,
      });
    }

    const todayKey = orderedKeys[orderedKeys.length - 1];
    let todayOrders = 0;
    let todayRevenue = 0;

    for (const o of nonCancelledOrders) {
      const rawDate = o.placed_at || o.created_at;
      if (!rawDate) continue;
      const parsedDate = new Date(rawDate);
      if (isNaN(parsedDate.getTime())) continue;
      const dateStr = parsedDate.toISOString().slice(0, 10);
      const amt = Number(o.grand_total || 0);
      const bucket = bucketMap.get(dateStr);
      if (bucket) {
        bucket.orders += 1;
        bucket.revenue += amt;
      }
      if (dateStr === todayKey) {
        todayOrders += 1;
        todayRevenue += amt;
      }
    }

    const last7Days = orderedKeys.map((k) => bucketMap.get(k)!);

    // Attach primary thumbnail image to spotlight products (1 batched query)
    const spotlightRows = spotlightProductsRes.data || [];
    let recentProducts: any[] = spotlightRows;
    if (spotlightRows.length > 0) {
      const pIds = spotlightRows.map((p: any) => p.id);
      const { data: imgs } = await admin
        .from("product_images")
        .select("product_id, url, is_primary, position")
        .in("product_id", pIds)
        .order("position", { ascending: true });

      const firstImgMap = new Map<string, string>();
      for (const img of imgs || []) {
        if (!img.url) continue;
        if (!firstImgMap.has(img.product_id) || img.is_primary) {
          firstImgMap.set(img.product_id, img.url);
        }
      }

      recentProducts = spotlightRows.map((p: any) => ({
        ...p,
        thumbnail: firstImgMap.get(p.id) || null,
      }));
    }

    // Fetch active Incomplete Orders count & potential revenue (non-blocking)
    let incompleteOrdersCount = 0;
    let incompletePotentialRevenue = 0;
    try {
      await ensureIncompleteOrdersTable();
      const pool = getMysqlPool();
      const [incRows] = await pool.query<any[]>(
        `SELECT COUNT(*) AS cnt, COALESCE(SUM(\`grand_total\`), 0) AS total_amt
         FROM \`incomplete_orders\`
         WHERE \`status\` IN ('INCOMPLETE', 'CALLED')`
      );
      if (incRows && incRows[0]) {
        incompleteOrdersCount = Number(incRows[0].cnt || 0);
        incompletePotentialRevenue = Number(incRows[0].total_amt || 0);
      }
    } catch {
      // ignore if table unavailable
    }

    return NextResponse.json({
      success: true,
      data: {
        totalRevenue,
        pendingRevenue,
        todayRevenue,
        todayOrders,
        totalOrders: nonCancelledOrders.length,
        totalAllOrders: allOrders.length,
        totalCustomers: customersRes.count || 0,
        totalProducts: productsRes.count || 0,
        totalCategories: categoriesRes.count || 0,
        incompleteOrdersCount,
        incompletePotentialRevenue,
        statusCounts,
        last7Days,
        recentOrders: recentOrdersRes.data || [],
        recentProducts,
      },
    });
  } catch (error: any) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}
