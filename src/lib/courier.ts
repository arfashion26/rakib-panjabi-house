import { createAdminClient } from "@/lib/supabase";

export type CourierProvider = "steadfast" | "pathao" | "redx";

export interface CourierSettings {
  defaultProvider: CourierProvider;
  steadfast: {
    apiKey: string;
    secretKey: string;
    baseUrl: string;
  };
  pathao: {
    clientId: string;
    clientSecret: string;
    username: string;
    password: string;
    storeId: string;
    sandbox: boolean;
  };
  redx: {
    token: string;
    pickupStoreId: string;
  };
}

export interface CourierParcelInput {
  invoice: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  codAmount: number;
  note?: string;
  itemDescription?: string;
  itemQuantity?: number;
  weightKg?: number;
  area?: string;
}

export interface CourierBookingResult {
  provider: CourierProvider;
  providerLabel: string;
  consignmentId: string;
  trackingCode: string;
  trackingUrl: string;
  rawStatus?: string;
}

export const COURIER_SETTING_KEYS = [
  "courier_default_provider",
  "courier_steadfast_api_key",
  "courier_steadfast_secret_key",
  "courier_steadfast_base_url",
  "courier_pathao_client_id",
  "courier_pathao_client_secret",
  "courier_pathao_username",
  "courier_pathao_password",
  "courier_pathao_store_id",
  "courier_pathao_sandbox",
  "courier_redx_token",
  "courier_redx_pickup_store_id",
] as const;

export async function getCourierSettings(): Promise<CourierSettings> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("settings")
    .select("key, value")
    .in("key", [...COURIER_SETTING_KEYS]);

  const map: Record<string, string> = {};
  for (const row of data || []) {
    if (row.key && row.value != null) {
      map[row.key] = String(row.value).trim();
    }
  }

  const rawDefault = (map.courier_default_provider || "steadfast").toLowerCase();
  const defaultProvider: CourierProvider =
    rawDefault === "pathao" || rawDefault === "redx" ? rawDefault : "steadfast";

  return {
    defaultProvider,
    steadfast: {
      apiKey: map.courier_steadfast_api_key || process.env.STEADFAST_API_KEY || "",
      secretKey: map.courier_steadfast_secret_key || process.env.STEADFAST_SECRET_KEY || "",
      baseUrl: (
        map.courier_steadfast_base_url ||
        process.env.STEADFAST_BASE_URL ||
        "https://portal.packzy.com/api/v1"
      ).replace(/\/+$/, ""),
    },
    pathao: {
      clientId: map.courier_pathao_client_id || process.env.PATHAO_CLIENT_ID || "",
      clientSecret: map.courier_pathao_client_secret || process.env.PATHAO_CLIENT_SECRET || "",
      username: map.courier_pathao_username || process.env.PATHAO_USERNAME || "",
      password: map.courier_pathao_password || process.env.PATHAO_PASSWORD || "",
      storeId: map.courier_pathao_store_id || process.env.PATHAO_STORE_ID || "",
      sandbox: map.courier_pathao_sandbox === "true",
    },
    redx: {
      token: map.courier_redx_token || process.env.REDX_API_TOKEN || "",
      pickupStoreId: map.courier_redx_pickup_store_id || process.env.REDX_PICKUP_STORE_ID || "",
    },
  };
}

export function getCourierConfigSummary(cfg: CourierSettings) {
  return {
    defaultProvider: cfg.defaultProvider,
    configured: {
      steadfast: Boolean(cfg.steadfast.apiKey && cfg.steadfast.secretKey),
      pathao: Boolean(
        cfg.pathao.clientId &&
          cfg.pathao.clientSecret &&
          cfg.pathao.username &&
          cfg.pathao.password &&
          cfg.pathao.storeId
      ),
      redx: Boolean(cfg.redx.token),
    },
  };
}

function normalizeBdPhone(phone: string): string {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
}

/**
 * Book parcel with Steadfast Courier (Packzy API v1)
 */
async function sendToSteadfast(
  cfg: CourierSettings["steadfast"],
  input: CourierParcelInput
): Promise<CourierBookingResult> {
  if (!cfg.apiKey || !cfg.secretKey) {
    throw new Error(
      "Steadfast API Key and Secret Key are not configured yet. Go to Admin → Settings → Shipping & Payments → Courier API to add them."
    );
  }

  const res = await fetch(`${cfg.baseUrl}/create_order`, {
    method: "POST",
    headers: {
      "Api-Key": cfg.apiKey,
      "Secret-Key": cfg.secretKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      invoice: input.invoice,
      recipient_name: input.recipientName,
      recipient_phone: normalizeBdPhone(input.recipientPhone),
      recipient_address: input.recipientAddress,
      cod_amount: Math.max(0, Math.round(Number(input.codAmount || 0))),
      note: input.note || input.itemDescription || "",
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data?.status && Number(data.status) !== 200)) {
    const errMsg =
      data?.message ||
      (data?.errors ? JSON.stringify(data.errors) : "") ||
      `Steadfast API error (HTTP ${res.status})`;
    throw new Error(errMsg);
  }

  const consignment = data?.consignment || data;
  const consignmentId = String(consignment?.consignment_id || "");
  const trackingCode = String(consignment?.tracking_code || consignmentId || "");
  if (!consignmentId && !trackingCode) {
    throw new Error("Steadfast did not return a consignment ID or tracking code.");
  }

  return {
    provider: "steadfast",
    providerLabel: "Steadfast",
    consignmentId,
    trackingCode,
    trackingUrl: trackingCode
      ? `https://steadfast.com.bd/t/${encodeURIComponent(trackingCode)}`
      : "",
    rawStatus: consignment?.status || "in_review",
  };
}

/**
 * Check live delivery status from Steadfast by tracking code or consignment ID
 */
export async function checkSteadfastStatus(
  trackingOrConsignment: string
): Promise<{ deliveryStatus: string; raw?: any }> {
  const cfg = (await getCourierSettings()).steadfast;
  if (!cfg.apiKey || !cfg.secretKey) {
    throw new Error("Steadfast API credentials are not configured.");
  }

  const isNumericId = /^\d+$/.test(trackingOrConsignment.trim());
  const endpoint = isNumericId
    ? `${cfg.baseUrl}/status_by_cid/${encodeURIComponent(trackingOrConsignment.trim())}`
    : `${cfg.baseUrl}/status_by_trackingcode/${encodeURIComponent(trackingOrConsignment.trim())}`;

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      "Api-Key": cfg.apiKey,
      "Secret-Key": cfg.secretKey,
      Accept: "application/json",
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Steadfast status check failed (HTTP ${res.status})`);
  }

  return {
    deliveryStatus: String(data?.delivery_status || data?.status || "unknown"),
    raw: data,
  };
}

/**
 * Book parcel with Pathao Courier (Hermes API v1)
 */
async function sendToPathao(
  cfg: CourierSettings["pathao"],
  input: CourierParcelInput
): Promise<CourierBookingResult> {
  if (!cfg.clientId || !cfg.clientSecret || !cfg.username || !cfg.password || !cfg.storeId) {
    throw new Error(
      "Pathao credentials (Client ID, Client Secret, Username, Password, Store ID) are not fully configured. Please fill them in Admin → Settings → Shipping & Payments → Courier API."
    );
  }

  const baseUrl = cfg.sandbox
    ? "https://courier-api-sandbox.pathao.com"
    : "https://api-hermes.pathao.com";

  // 1. Issue OAuth access token
  const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      username: cfg.username,
      password: cfg.password,
      grant_type: "password",
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  const accessToken = tokenData?.access_token;
  if (!tokenRes.ok || !accessToken) {
    throw new Error(
      tokenData?.message || `Pathao authentication failed (HTTP ${tokenRes.status})`
    );
  }

  // 2. Create order
  const orderRes = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      store_id: Number(cfg.storeId),
      merchant_order_id: input.invoice,
      recipient_name: input.recipientName,
      recipient_phone: normalizeBdPhone(input.recipientPhone),
      recipient_address: input.recipientAddress,
      delivery_type: 48, // Normal delivery
      item_type: 2, // Parcel
      item_quantity: Math.max(1, Number(input.itemQuantity || 1)),
      item_weight: Number(input.weightKg || 0.5),
      amount_to_collect: Math.max(0, Math.round(Number(input.codAmount || 0))),
      item_description: input.itemDescription || `Order ${input.invoice}`,
      special_instruction: input.note || "",
    }),
  });

  const orderData = await orderRes.json().catch(() => ({}));
  const consignmentId = String(orderData?.data?.consignment_id || "");
  if (!orderRes.ok || !consignmentId) {
    const errMsg =
      orderData?.message ||
      (orderData?.errors ? JSON.stringify(orderData.errors) : "") ||
      `Pathao order creation failed (HTTP ${orderRes.status})`;
    throw new Error(errMsg);
  }

  return {
    provider: "pathao",
    providerLabel: "Pathao",
    consignmentId,
    trackingCode: consignmentId,
    trackingUrl: `https://merchant.pathao.com/tracking?consignment_id=${encodeURIComponent(consignmentId)}`,
    rawStatus: orderData?.data?.order_status || "Pending",
  };
}

/**
 * Book parcel with RedX Courier (OpenAPI v1)
 */
async function sendToRedx(
  cfg: CourierSettings["redx"],
  input: CourierParcelInput
): Promise<CourierBookingResult> {
  if (!cfg.token) {
    throw new Error(
      "RedX API Access Token is not configured yet. Go to Admin → Settings → Shipping & Payments → Courier API to add it."
    );
  }

  const body: Record<string, any> = {
    customer_name: input.recipientName,
    customer_phone: normalizeBdPhone(input.recipientPhone),
    delivery_area: input.area === "outside_dhaka" ? "Outside Dhaka" : "Dhaka",
    customer_address: input.recipientAddress,
    merchant_invoice_id: input.invoice,
    cash_collection_amount: Math.max(0, Math.round(Number(input.codAmount || 0))),
    parcel_weight: Math.max(100, Math.round(Number(input.weightKg || 0.5) * 1000)), // grams
    instruction: input.note || input.itemDescription || "",
    value: Math.max(0, Math.round(Number(input.codAmount || 0))),
  };
  if (cfg.pickupStoreId) {
    body.pickup_store_id = Number(cfg.pickupStoreId) || cfg.pickupStoreId;
  }

  const res = await fetch("https://openapi.redx.com.bd/v1.0.0-beta/parcel", {
    method: "POST",
    headers: {
      "API-ACCESS-TOKEN": `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  const trackingId = String(data?.tracking_id || "");
  if (!res.ok || !trackingId) {
    throw new Error(data?.message || `RedX API error (HTTP ${res.status})`);
  }

  return {
    provider: "redx",
    providerLabel: "RedX",
    consignmentId: trackingId,
    trackingCode: trackingId,
    trackingUrl: `https://redx.com.bd/track-global-parcel/?trackingId=${encodeURIComponent(trackingId)}`,
    rawStatus: "pickup-pending",
  };
}

/**
 * Unified courier entry dispatcher
 */
export async function bookOrderWithCourier(
  provider: CourierProvider,
  input: CourierParcelInput
): Promise<CourierBookingResult> {
  const settings = await getCourierSettings();
  if (provider === "pathao") {
    return sendToPathao(settings.pathao, input);
  }
  if (provider === "redx") {
    return sendToRedx(settings.redx, input);
  }
  return sendToSteadfast(settings.steadfast, input);
}
