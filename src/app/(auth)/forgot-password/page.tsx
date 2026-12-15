"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?type=recovery`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSent(true);
    } catch {
      setError("Could not send password reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[#090A0C] px-5 py-12 text-[#F7F7F5]">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="inline-block mb-10">
          <BrandLogo tone="light" variant="compact" />
        </Link>

        {sent ? (
          <div className="rounded-2xl border border-white/10 bg-[#111317] p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D6B98C]/15 text-[#D6B98C]">
              <MailCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">
              Reset link sent.
            </h1>
            <p className="mt-2 text-sm text-[#A1A5AC]">
              If an account exists for <strong className="text-[#F7F7F5]">{email}</strong>, a password reset link has been sent.
            </p>
            <div className="mt-6">
              <Button href="/login" variant="primary-light" fullWidth>
                Back to Sign In
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#111317] p-7 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">
              Reset your password.
            </h1>
            <p className="mt-2 text-sm text-[#A1A5AC]">
              Enter your email address and we will send you a secure reset link.
            </p>

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fp-email" className="block text-xs font-medium text-[#A1A5AC]">
                  Email address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary-light"
                size="lg"
                fullWidth
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-[#A1A5AC]">
              <Link href="/login" className="hover:text-[#F7F7F5]">
                ← Back to Sign In
              </Link>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
