import { NextRequest, NextResponse } from "next/server";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
} from "@/lib/auth-token";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const supabase = await createServerClientHelper();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { success: false, error: error?.message || "Invalid email or password." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    await admin
      .from("profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", data.user.id);

    const { data: profile } = await admin
      .from("profiles")
      .select("role, status")
      .eq("id", data.user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Admin profile not found." },
        { status: 403 }
      );
    }

    if (profile.status === "SUSPENDED") {
      return NextResponse.json(
        { success: false, error: "Your account has been suspended." },
        { status: 403 }
      );
    }

    if (!["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"].includes(profile.role)) {
      return NextResponse.json(
        { success: false, error: "This account doesn't have admin privileges." },
        { status: 403 }
      );
    }

    const token = await signSessionToken({
      sub: data.user.id,
      email: data.user.email,
      role: profile.role,
    });

    const response = NextResponse.json({
      success: true,
      role: profile.role,
      redirectTo: "/admin",
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (e: any) {
    return NextResponse.json(
      { success: false, error: e?.message || "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
