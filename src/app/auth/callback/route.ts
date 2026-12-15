import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { roleHomePath } from "@/lib/supabase/auth-server";
import type { UserRole } from "@/types/database";

function sanitizeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNextPath(searchParams.get("next"));
  const portal = searchParams.get("portal"); // "staff" if initiated from /studio

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const target = portal === "staff" ? "/studio" : "/login";
      return NextResponse.redirect(
        `${origin}${target}?error=${encodeURIComponent(error.message)}`
      );
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) {
      const target = portal === "staff" ? "/studio" : "/login";
      return NextResponse.redirect(
        `${origin}${target}?error=${encodeURIComponent(error.message)}`
      );
    }
  }

  if (type === "recovery") {
    return NextResponse.redirect(`${origin}/reset-password`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const target = portal === "staff" ? "/studio" : "/login";
    return NextResponse.redirect(
      `${origin}${target}?error=${encodeURIComponent("Could not complete authentication.")}`
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role = (profile?.role as UserRole | undefined) || "client";

  // If login started from /studio, require staff role
  if (
    portal === "staff" &&
    role !== "admin" &&
    role !== "producer" &&
    role !== "worker"
  ) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      `${origin}/studio?error=${encodeURIComponent("This portal is restricted to authorized Santarossa Studios staff.")}`
    );
  }

  const fallback = roleHomePath(role);
  if (next) {
    if (next.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(`${origin}${fallback}`);
    }
    if (next.startsWith("/producer") && role !== "producer" && role !== "admin") {
      return NextResponse.redirect(`${origin}${fallback}`);
    }
    if (
      next.startsWith("/worker") &&
      role !== "worker" &&
      role !== "producer" &&
      role !== "admin"
    ) {
      return NextResponse.redirect(`${origin}${fallback}`);
    }
    return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}${fallback}`);
}
