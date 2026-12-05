import { NextRequest, NextResponse } from "next/server";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";
import {
  bookOrderWithCourier,
  checkSteadfastStatus,
  getCourierConfigSummary,
  getCourierSettings,
  type CourierProvider,
} from "@/lib/courier";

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
    .select("id, role, status")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.status !== "ACTIVE" ||
    !["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"].includes(profile.role)
  ) {
    return null;
  }
  return profile;
}

/**
 * GET /api/admin/orders/courier
 * Returns which courier providers are currently configured (boolean flags only, never secrets).
 */
export async function GET() {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const settings = await getCourierSettings();
    return NextResponse.json({
      success: true,
      ...getCourierConfigSummary(settings),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to read courier status" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/orders/courier
 * Sends an order directly to the chosen courier provider API and saves
 * consignment ID, tracking number, tracking URL, and SHIPPED status on the order.
 */
export async function POST(req: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const orderId = String(body?.orderId || "").trim();
    if (!orderId) {
      return NextResponse.json({ success: false, error: "Missing orderId" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: order, error: orderErr } = await admin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (orderErr || !order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    const { data: items } = await admin
      .from("order_items")
      .select("name, quantity, selected_size, selected_color")
      .eq("order_id", order.id);

    // Parse saved shipping address JSON
    let parsedAddr: any = {};
    if (order.shipping_address_json) {
      try {
        parsedAddr =
          typeof order.shipping_address_json === "string"
            ? JSON.parse(order.shipping_address_json)
            : order.shipping_address_json;
      } catch {
        parsedAddr = {};
      }
    }

    const settings = await getCourierSettings();
    const rawProvider = String(body?.provider || settings.defaultProvider).toLowerCase();
    const provider: CourierProvider =
      rawProvider === "pathao" || rawProvider === "redx" ? rawProvider : "steadfast";

    const recipientName = String(body?.recipientName || order.customer_name || "").trim();
    const recipientPhone = String(body?.recipientPhone || order.customer_phone || "").trim();
    const recipientAddress = String(
      body?.recipientAddress || parsedAddr?.address || ""
    ).trim();

    if (!recipientName || !recipientPhone || !recipientAddress) {
      return NextResponse.json(
        {
          success: false,
          error: "Recipient name, phone number, and delivery address are required for courier booking.",
        },
        { status: 400 }
      );
    }

    const defaultCod = order.payment_status === "PAID" ? 0 : Number(order.grand_total || 0);
    const codAmount =
      body?.codAmount !== undefined && body?.codAmount !== ""
        ? Number(body.codAmount)
        : defaultCod;

    const itemDesc = (items || [])
      .map(
        (it: any) =>
          `${it.name}${it.selected_size ? ` (${it.selected_size})` : ""}${it.quantity > 1 ? ` x${it.quantity}` : ""}`
      )
      .join(", ");

    const totalQty = (items || []).reduce(
      (sum: number, it: any) => sum + Number(it.quantity || 1),
      0
    );

    const booking = await bookOrderWithCourier(provider, {
      invoice: order.order_number || order.id,
      recipientName,
      recipientPhone,
      recipientAddress,
      codAmount,
      note: String(body?.note || order.customer_note || itemDesc || "").trim(),
      itemDescription: itemDesc || `Order ${order.order_number}`,
      itemQuantity: Math.max(1, totalQty),
      weightKg: Number(body?.weightKg || 0.5),
      area: parsedAddr?.area || "inside_dhaka",
    });

    const now = new Date().toISOString();
    const noteLine = `[${booking.providerLabel}] Consignment: ${booking.consignmentId || booking.trackingCode}`;
    const updatedAdminNote = order.admin_note
      ? `${order.admin_note}\n${noteLine}`
      : noteLine;

    await admin
      .from("orders")
      .update({
        shipping_provider: booking.providerLabel,
        tracking_number: booking.trackingCode || booking.consignmentId,
        tracking_url: booking.trackingUrl || null,
        status: "SHIPPED",
        shipped_at: now,
        admin_note: updatedAdminNote,
        updated_at: now,
      })
      .eq("id", order.id);

    // Record tracking history entry (non-fatal)
    try {
      await admin.from("order_tracking_history").insert({
        order_id: order.id,
        status: "SHIPPED",
        message: `Booked with ${booking.providerLabel} Courier (Tracking: ${booking.trackingCode || booking.consignmentId})`,
        location: booking.providerLabel,
        timestamp: now,
      });
    } catch {
      // ignore tracking history insert failure
    }

    return NextResponse.json({
      success: true,
      booking,
    });
  } catch (error: any) {
    console.error("Courier booking error:", error?.message);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to send order to courier" },
      { status: 400 }
    );
  }
}

/**
 * PATCH /api/admin/orders/courier
 * Checks live delivery status from courier (Steadfast supported out of the box).
 */
export async function PATCH(req: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const orderId = String(body?.orderId || "").trim();
    if (!orderId) {
      return NextResponse.json({ success: false, error: "Missing orderId" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("id, shipping_provider, tracking_number")
      .eq("id", orderId)
      .single();

    if (!order || !order.tracking_number) {
      return NextResponse.json(
        { success: false, error: "This order has not been sent to a courier yet." },
        { status: 400 }
      );
    }

    const provider = String(order.shipping_provider || "").toLowerCase();
    if (provider === "steadfast") {
      const result = await checkSteadfastStatus(order.tracking_number);
      return NextResponse.json({
        success: true,
        provider: "Steadfast",
        deliveryStatus: result.deliveryStatus,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: `Live status sync is currently enabled for Steadfast. Open the tracking link for ${order.shipping_provider || "this courier"}.`,
      },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to check courier status" },
      { status: 400 }
    );
  }
}
