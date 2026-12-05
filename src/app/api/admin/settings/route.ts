import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";
import { COURIER_SETTING_KEYS } from "@/lib/courier";

async function verifyAdmin() {
  const supabase = await createServerClientHelper();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();
  if (!profile || profile.status !== "ACTIVE") return null;
  if (!["SUPER_ADMIN", "ADMIN"].includes(profile.role)) return null;
  return profile;
}

/**
 * GET /api/admin/settings
 * Returns all store settings from the settings table.
 */
export async function GET() {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("settings")
      .select("key, value")
      .in("key", [
        "site_name", "tagline", "site_description",
        "meta_title", "meta_description", "meta_keywords",
        "og_title", "og_description",
        "logo_url", "favicon_url",
        "contact_email", "contact_phone", "whatsapp_number", "address",
        "facebook_url", "instagram_url", "youtube_url", "twitter_url",
        "free_shipping_threshold", "cod_inside_dhaka", "cod_outside_dhaka",
        "usd_rate",
        ...COURIER_SETTING_KEYS,
      ]);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Convert to key-value map
    const settings: Record<string, string> = {};
    (data || []).forEach((row: any) => {
      settings[row.key] = row.value;
    });

    return NextResponse.json({ success: true, settings });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

/**
 * PUT /api/admin/settings
 * Updates store settings.
 * Body: { site_name, tagline, contact_email, ... }
 */
export async function PUT(req: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const admin = createAdminClient();
    const now = new Date().toISOString();

    // All known setting keys with their type
    const settingKeys: Record<string, string> = {
      site_name: "text",
      tagline: "text",
      site_description: "text",
      meta_title: "text",
      meta_description: "text",
      meta_keywords: "text",
      og_title: "text",
      og_description: "text",
      logo_url: "text",
      favicon_url: "text",
      contact_email: "text",
      contact_phone: "text",
      whatsapp_number: "text",
      address: "text",
      facebook_url: "text",
      instagram_url: "text",
      youtube_url: "text",
      twitter_url: "text",
      free_shipping_threshold: "text",
      cod_inside_dhaka: "text",
      cod_outside_dhaka: "text",
      usd_rate: "text",
      courier_default_provider: "text",
      courier_steadfast_api_key: "text",
      courier_steadfast_secret_key: "text",
      courier_steadfast_base_url: "text",
      courier_pathao_client_id: "text",
      courier_pathao_client_secret: "text",
      courier_pathao_username: "text",
      courier_pathao_password: "text",
      courier_pathao_store_id: "text",
      courier_pathao_sandbox: "text",
      courier_redx_token: "text",
      courier_redx_pickup_store_id: "text",
    };

    // Upsert each setting
    for (const [key, type] of Object.entries(settingKeys)) {
      if (body[key] !== undefined) {
        const value = String(body[key]);

        // Check if exists
        const { data: existing } = await admin
          .from("settings")
          .select("key")
          .eq("key", key)
          .maybeSingle();

        if (existing) {
          await admin
            .from("settings")
            .update({ value, updated_at: now })
            .eq("key", key);
        } else {
          await admin.from("settings").insert({
            key,
            value,
            type,
            description: key.replace(/_/g, " "),
            updated_at: now,
          });
        }
      }
    }

    // Purge caches so the new settings (logo, favicon, USD rate, SEO, etc.)
    // appear immediately on the live site.
    try {
      // The public brand-assets endpoint is used by the client-side Logo
      // component and the currency toggle. Without this, the new logo won't
      // appear until the cache expires.
      revalidatePath("/api/brand-assets");
      // Homepage + root layout consume brand assets and SEO metadata.
      revalidatePath("/");
      revalidatePath("/", "layout");
      // Admin pages also display the logo in the sidebar.
      revalidatePath("/admin");
      revalidatePath("/admin", "layout");
    } catch {
      // Non-fatal — ISR will catch up on the next periodic refresh
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
