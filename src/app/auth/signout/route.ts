import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const { origin } = new URL(request.url);
  const redirectTo = request.nextUrl.searchParams.get("redirect") || "/login";
  const safePath =
    redirectTo.startsWith("/") && !redirectTo.startsWith("//")
      ? redirectTo
      : "/login";
  return NextResponse.redirect(`${origin}${safePath}`, { status: 303 });
}
