import { redirect } from "next/navigation";
import { createClient } from "./server";
import type { ProfileRow, UserRole } from "@/types/database";

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "producer":
      return "/producer";
    case "worker":
      return "/worker";
    default:
      return "/dashboard";
  }
}

export async function getServerAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null as ProfileRow | null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const resolvedProfile: ProfileRow = profile || {
    id: user.id,
    email: user.email || "",
    full_name:
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      "",
    business_name: (user.user_metadata?.business_name as string) || "",
    website: "",
    preferred_language: "English",
    role: "client",
    customer_tier: "registered",
    marketing_consent: Boolean(user.user_metadata?.marketing_consent),
    marketing_consent_updated_at: null,
    country: "",
    last_active_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return { supabase, user, profile: resolvedProfile };
}

export async function requireRole(
  allowedRoles: UserRole[],
  loginPath: "/login" | "/studio" = "/login"
) {
  const { supabase, user, profile } = await getServerAuthContext();

  if (!user || !profile) {
    redirect(loginPath);
  }

  if (!allowedRoles.includes(profile.role)) {
    redirect(roleHomePath(profile.role));
  }

  return { supabase, user, profile };
}
