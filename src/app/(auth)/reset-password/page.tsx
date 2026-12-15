"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/context/ToastContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      pushToast({ title: "Password updated", variant: "success" });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not update password. Request a new reset link.");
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

        <div className="rounded-2xl border border-white/10 bg-[#111317] p-7 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            Choose a new password.
          </h1>
          <p className="mt-2 text-sm text-[#A1A5AC]">
            Enter a new password for your Santarossa Studios account.
          </p>

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </p>
          )}

          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <div>
              <label htmlFor="rp-pw" className="block text-xs font-medium text-[#A1A5AC]">
                New password
              </label>
              <input
                id="rp-pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5]"
              />
            </div>
            <div>
              <label htmlFor="rp-pw2" className="block text-xs font-medium text-[#A1A5AC]">
                Confirm new password
              </label>
              <input
                id="rp-pw2"
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat password"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5]"
              />
            </div>

            <Button
              type="submit"
              variant="primary-light"
              size="lg"
              fullWidth
              disabled={loading}
            >
              {loading ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
