"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button } from "@/components/ui/Button";
import { PORTFOLIO_ITEMS } from "@/config/media";
import { createClient } from "@/lib/supabase/client";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const initialError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const handleEmailSignIn = async (e: React.FormEvent) => {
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

      // Check authoritative profile role to route cleanly
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      const role = profile?.role || "client";
      if (role === "admin") {
        router.push("/admin");
      } else if (role === "producer") {
        router.push("/producer");
      } else {
        const safeNext =
          nextPath.startsWith("/dashboard") ? nextPath : "/dashboard";
        router.push(safeNext);
      }
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError("Could not start Google sign-in.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-8 lg:hidden">
        <Link href="/">
          <BrandLogo tone="light" variant="compact" />
        </Link>
      </div>

      <h1 className="text-3xl font-semibold tracking-tight">Welcome back.</h1>
      <p className="mt-2 text-sm text-[#A1A5AC]">
        Sign in to manage your video orders and reviews.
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
          onClick={handleGoogleSignIn}
          disabled={googleLoading || loading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-white/15 bg-[#111317] px-5 text-sm font-medium text-[#F7F7F5] transition-colors hover:border-white/30 hover:bg-[#17191D] disabled:opacity-50 cursor-pointer"
        >
          <GoogleIcon />
          <span>{googleLoading ? "Connecting to Google..." : "Continue with Google"}</span>
        </button>
      </div>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] uppercase tracking-widest text-[#A1A5AC]">or</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleEmailSignIn} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A5AC]">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A5AC]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-[#D6B98C] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
          />
        </div>

        <Button
          type="submit"
          variant="primary-light"
          size="lg"
          fullWidth
          disabled={loading || googleLoading}
        >
          {loading ? "Signing In..." : "Sign In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#A1A5AC]">
        New to Santarossa Studios?{" "}
        <Link href="/signup" className="font-medium text-[#F7F7F5] hover:text-[#D6B98C]">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  const featured = PORTFOLIO_ITEMS[1];

  return (
    <main className="grid min-h-screen bg-[#090A0C] text-[#F7F7F5] lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 p-10 lg:flex">
        <Image
          src={featured.posterSrc}
          alt={featured.title}
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/65 to-[#090A0C]/80" />

        <div className="relative z-10">
          <Link href="/">
            <BrandLogo tone="light" variant="full" />
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
            Client Workspace
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
            Your vision, managed from brief to final download.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A5AC]">
            Upload creative assets, track production progress, review finished cuts, and download your ads in one private workspace.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <Suspense fallback={<div className="mx-auto h-96 w-full max-w-md animate-pulse rounded-2xl bg-[#111317]" />}>
          <LoginFormInner />
        </Suspense>
      </div>
    </main>
  );
}
