import { NextRequest, NextResponse } from "next/server";
import {
  upsertIncompleteOrder,
  markIncompleteOrderConverted,
} from "@/lib/incomplete-orders";

export const dynamic = "force-dynamic";

/**
 * POST /api/checkout/incomplete
 * Silently captures checkout draft information when a customer types their
 * phone number (or name + address) on /checkout before placing an order.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionKey = String(body?.sessionKey || "").trim();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();
    const address = String(body?.address || "").trim();
    const items = Array.isArray(body?.items) ? body.items : [];

    // Only capture meaningful leads (must have cart items + either a partial phone >= 6 digits or name+address)
    const phoneDigits = phone.replace(/[^0-9]/g, "");
    const hasContact =
      phoneDigits.length >= 6 || (name.length >= 2 && address.length >= 4);

    if (!sessionKey || items.length === 0 || !hasContact) {
      return NextResponse.json({ success: true, skipped: true });
    }

    await upsertIncompleteOrder({
      sessionKey,
      name,
      phone,
      address,
      area: body?.area,
      note: body?.note,
      items,
      subtotal: Number(body?.subtotal || 0),
      deliveryCharge: Number(body?.deliveryCharge || 0),
      total: Number(body?.total || 0),
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Incomplete order capture error:", error?.message);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}

/**
 * PATCH /api/checkout/incomplete
 * Marks a checkout draft as RECOVERED once the customer successfully places the order.
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionKey = String(body?.sessionKey || "").trim();
    const orderNumber = body?.orderNumber ? String(body.orderNumber) : undefined;
    if (!sessionKey) {
      return NextResponse.json({ success: true, skipped: true });
    }
    await markIncompleteOrderConverted(sessionKey, orderNumber);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Incomplete order convert error:", error?.message);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
