import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";

function defaultRouteForRole(role: string | null | undefined): string {
  if (role === "admin") return "/admin";
  if (role === "producer") return "/producer";
  if (role === "worker") return "/worker";
  return "/dashboard";
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isClientDashboard = pathname.startsWith("/dashboard");
  const isAdminArea = pathname.startsWith("/admin");
  const isProducerArea = pathname.startsWith("/producer");
  const isWorkerArea = pathname.startsWith("/worker");
  const isStaffLogin = pathname === "/studio";
  const isClientAuth = pathname === "/login" || pathname === "/signup";

  if (!user) {
    if (isClientDashboard) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (isAdminArea || isProducerArea || isWorkerArea) {
      const studioUrl = request.nextUrl.clone();
      studioUrl.pathname = "/studio";
      studioUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(studioUrl);
    }
    return supabaseResponse;
  }

  // Fetch authoritative server-side role from public.profiles
  let role: string = "client";
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role) {
    role = profile.role;
  }

  // Enforce strict role separation on protected routes
  if (isClientDashboard && role === "worker") {
    return NextResponse.redirect(new URL("/worker", request.url));
  }

  if (isAdminArea && role !== "admin") {
    return NextResponse.redirect(
      new URL(defaultRouteForRole(role), request.url)
    );
  }

  if (isProducerArea && role !== "producer" && role !== "admin") {
    return NextResponse.redirect(
      new URL(defaultRouteForRole(role), request.url)
    );
  }

  if (
    isWorkerArea &&
    role !== "worker" &&
    role !== "producer" &&
    role !== "admin"
  ) {
    return NextResponse.redirect(
      new URL(defaultRouteForRole(role), request.url)
    );
  }

  // Redirect already-signed-in staff away from /studio login
  if (
    isStaffLogin &&
    (role === "admin" || role === "producer" || role === "worker")
  ) {
    return NextResponse.redirect(
      new URL(defaultRouteForRole(role), request.url)
    );
  }

  // Redirect already-signed-in users away from /login or /signup
  if (isClientAuth) {
    return NextResponse.redirect(
      new URL(defaultRouteForRole(role), request.url)
    );
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|brand/|videos/|media/|posters/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|mov|html)$).*)",
  ],
};
