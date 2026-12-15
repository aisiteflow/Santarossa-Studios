"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button } from "@/components/ui/Button";
import { PORTFOLIO_ITEMS } from "@/config/media";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const featured = PORTFOLIO_ITEMS[0];

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName.trim(),
            business_name: businessName.trim(),
            marketing_consent: marketingConsent,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setConfirmationSent(true);
      }
    } catch {
      setError("Unable to create account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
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
            Start Creating
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
            Commission cinema-grade ads tailored to your brand.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A5AC]">
            Create your account to place video orders, share creative materials, and manage delivery cleanly.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <BrandLogo tone="light" variant="compact" />
            </Link>
          </div>

          {confirmationSent ? (
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D6B98C]/15 text-[#D6B98C]">
                <MailCheck className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                Check your inbox.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A5AC]">
                We sent a confirmation link to <strong className="text-[#F7F7F5]">{email}</strong>. Confirm your email to sign in to your client workspace.
              </p>
              <div className="mt-6">
                <Button href="/login" variant="primary-light" fullWidth>
                  Return to Sign In
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-semibold tracking-tight">
                Create your account.
              </h1>
              <p className="mt-2 text-sm text-[#A1A5AC]">
                Set up your Santarossa Studios client account.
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
                  onClick={handleGoogleSignUp}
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

              <form onSubmit={handleSignup} className="space-y-4">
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
                    placeholder="Your full name"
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
                    placeholder="Company or brand name"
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
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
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
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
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
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#111317] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Separate optional Marketing Consent */}
                <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#111317] px-3.5 py-3 text-xs leading-relaxed text-[#A1A5AC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#D6B98C]"
                  />
                  <span>
                    Optional: Keep me informed about Santarossa Studios updates and seasonal creative offerings. You can opt out anytime in Settings.
                  </span>
                </label>

                <p className="text-[11px] leading-relaxed text-[#A1A5AC]">
                  By creating an account, you agree to our{" "}
                  <Link href="/terms" className="text-[#F7F7F5] underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-[#F7F7F5] underline">
                    Privacy Policy
                  </Link>
                  .
                </p>

                <Button
                  type="submit"
                  variant="primary-light"
                  size="lg"
                  fullWidth
                  disabled={loading || googleLoading}
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-[#A1A5AC]">
                Already have an account?{" "}
                <Link href="/login" className="font-medium text-[#F7F7F5] hover:text-[#D6B98C]">
                  Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
