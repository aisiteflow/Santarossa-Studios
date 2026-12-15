"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

function StaffLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const initialError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const handleStaffSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      const role = profile?.role;
      if (role !== "admin" && role !== "producer" && role !== "worker") {
        await supabase.auth.signOut();
        setError(
          "This portal is restricted to authorized Santarossa Studios staff. Please sign in through the client portal."
        );
        return;
      }

      if (role === "admin") {
        router.push(nextPath?.startsWith("/admin") ? nextPath : "/admin");
      } else if (role === "producer") {
        router.push(nextPath?.startsWith("/producer") ? nextPath : "/producer");
      } else {
        router.push(nextPath?.startsWith("/worker") ? nextPath : "/worker");
      }
      router.refresh();
    } catch {
      setError("Unable to authenticate staff account.");
    } finally {
      setLoading(false);
    }
  };

  const handleStaffGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?portal=staff${
        nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""
      }`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError("Could not start Google staff sign-in.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#111317] p-7 shadow-2xl sm:p-9">
      <div className="flex items-center justify-between">
        <Link href="/">
          <BrandLogo tone="light" variant="compact" />
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D6B98C]">
          <ShieldCheck className="h-3 w-3" />
          Staff Portal
        </span>
      </div>

      <h1 className="mt-7 text-2xl font-semibold tracking-tight text-[#F7F7F5]">
        Studio Staff Sign In
      </h1>
      <p className="mt-1.5 text-xs leading-relaxed text-[#A1A5AC]">
        Authorized access for Admin, Producer, and Worker accounts. Access roles are enforced server-side.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
        >
          {error}
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          onClick={handleStaffGoogle}
          disabled={googleLoading || loading}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-full border border-white/15 bg-[#090A0C] px-5 text-sm font-medium text-[#F7F7F5] transition-colors hover:border-white/30 hover:bg-[#17191D] disabled:opacity-50 cursor-pointer"
        >
          <GoogleIcon />
          <span>{googleLoading ? "Connecting..." : "Continue with Google"}</span>
        </button>
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] uppercase tracking-widest text-[#A1A5AC]">or</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleStaffSignIn} className="space-y-4">
        <div>
          <label htmlFor="staff-email" className="block text-xs font-medium text-[#A1A5AC]">
            Staff email
          </label>
          <input
            id="staff-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@santarossastudios.com"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="staff-pw" className="block text-xs font-medium text-[#A1A5AC]">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-[#D6B98C] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="staff-pw"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
          />
        </div>

        <Button
          type="submit"
          variant="primary-light"
          size="lg"
          fullWidth
          disabled={loading || googleLoading}
        >
          {loading ? "Verifying..." : "Sign In to Studio"}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-[#A1A5AC]">
        <Link href="/" className="hover:text-[#F7F7F5]">
          ← Public Site
        </Link>
        <Link href="/login" className="hover:text-[#F7F7F5]">
          Client Sign In
        </Link>
      </div>
    </div>
  );
}

export default function StudioStaffLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090A0C] px-4 py-12 text-[#F7F7F5]">
      <Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-[#111317]" />}>
        <StaffLoginInner />
      </Suspense>
    </main>
  );
}
