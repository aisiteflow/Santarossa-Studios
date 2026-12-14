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

export default function SignupPage() {
  const router = useRouter();
  const { updateClientProfile, setActiveRole, pushToast } = useDemoStore();
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const featured = PORTFOLIO_ITEMS[0];

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password && confirmPassword && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    await authService.signUpDemo({ fullName, businessName, email });
    // Clear password fields immediately; never store in state or localStorage
    setPassword("");
    setConfirmPassword("");
    if (fullName.trim() || businessName.trim() || email.trim()) {
      updateClientProfile({
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
        ...(businessName.trim() ? { businessName: businessName.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
      });
    }
    setActiveRole("client");
    pushToast({
      title: "Demo profile initialized",
      description: "Entered client workspace without creating a server account.",
    });
    router.push("/dashboard");
  };

  return (
    <main className="grid min-h-screen bg-[#090A0C] text-[#F7F7F5] lg:grid-cols-2">
      {/* Left Brand Column */}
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
            Start Creating
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
            Commission cinema-grade ads tailored to your brand.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A5AC]">
            Save your brand kit once and launch new campaigns in minutes.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <BrandLogo tone="light" variant="compact" />
            </Link>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight">
            Create your account.
          </h1>
          <p className="mt-2 text-sm text-[#A1A5AC]">
            Set up your demo client workspace in seconds.
          </p>

          <div className="mt-5 rounded-xl border border-[#D6B98C]/30 bg-[#D6B98C]/10 px-3.5 py-2.5 text-xs text-[#D6B98C]">
            Demo phase: No real account is created on a backend server, and passwords are never saved.
          </div>

          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-xs font-medium text-[#A1A5AC]">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Mercer"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-business" className="block text-xs font-medium text-[#A1A5AC]">
                Business name
              </label>
              <input
                id="signup-business"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Mercer & Co. Properties"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-medium text-[#A1A5AC]">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@company.com"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="signup-pw" className="block text-xs font-medium text-[#A1A5AC]">
                  Password
                </label>
                <input
                  id="signup-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Demo only"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="signup-pw2" className="block text-xs font-medium text-[#A1A5AC]">
                  Confirm password
                </label>
                <input
                  id="signup-pw2"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Demo only"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <Button type="submit" variant="primary-light" size="lg" fullWidth>
              Create Account
            </Button>
          </form>

          <div className="mt-4">
            <Button
              type="button"
              onClick={() => {
                setActiveRole("client");
                router.push("/dashboard");
              }}
              variant="secondary-dark"
              size="lg"
              fullWidth
            >
              <span>Explore Demo Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <p className="mt-6 text-center text-sm text-[#A1A5AC]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#F7F7F5] hover:text-[#D6B98C]">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
