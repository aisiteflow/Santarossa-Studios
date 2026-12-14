"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { PORTFOLIO_ITEMS } from "@/config/media";
import { authService } from "@/services/auth.service";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { setActiveRole, pushToast } = useDemoStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotNotice, setForgotNotice] = useState(false);

  const featured = PORTFOLIO_ITEMS[1];

  const enterDemo = async (customEmail?: string) => {
    await authService.signInDemo(customEmail || "alex@demo.santarossa.example");
    // Never persist or transmit password in demo mode
    setPassword("");
    setActiveRole("client");
    pushToast({
      title: "Entered Client Demo Workspace",
      description: "Demo mode active — no real authentication was performed.",
    });
    router.push("/dashboard");
  };

  return (
    <main className="grid min-h-screen bg-[#090A0C] text-[#F7F7F5] lg:grid-cols-2">
      {/* Left Brand / Cinema Column */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 p-10 lg:flex">
        <img
          src={featured.posterSrc}
          alt={featured.title}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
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
            Upload creative assets, monitor production stages, review cuts, and download completed commercials in one calm workspace.
          </p>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <BrandLogo tone="light" variant="compact" />
            </Link>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight">Welcome back.</h1>
          <p className="mt-2 text-sm text-[#A1A5AC]">
            Sign in to manage your video projects and reviews.
          </p>

          <div className="mt-5 rounded-xl border border-[#D6B98C]/30 bg-[#D6B98C]/10 px-3.5 py-2.5 text-xs text-[#D6B98C]">
            Demo phase: Authentication is simulated. Passwords are not stored or verified against a server.
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              enterDemo(email);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A5AC]">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@company.com"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A5AC]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((v) => !v)}
                  className="text-xs text-[#D6B98C] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            {forgotNotice && (
              <p className="rounded-lg border border-white/10 bg-[#111317] px-3 py-2 text-xs text-[#A1A5AC]">
                Password reset emails are disabled in demo mode. Use &ldquo;Explore Demo Dashboard&rdquo; below to enter directly without credentials.
              </p>
            )}

            <Button type="submit" variant="primary-light" size="lg" fullWidth>
              Sign In
            </Button>
          </form>

          <div className="mt-4">
            <Button
              type="button"
              onClick={() => enterDemo()}
              variant="secondary-dark"
              size="lg"
              fullWidth
            >
              <span>Explore Demo Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <p className="mt-6 text-center text-sm text-[#A1A5AC]">
            New to Santarossa Studios?{" "}
            <Link href="/signup" className="font-medium text-[#F7F7F5] hover:text-[#D6B98C]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
