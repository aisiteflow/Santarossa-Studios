import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Draft Privacy Policy for Santarossa Studios pending legal review.",
};

export default function PrivacyPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Draft for Legal Review — Replace with counselor-approved copy before public commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">1. Account & Authentication Data</h2>
            <p className="mt-2">
              {BRAND_CONFIG.name} uses Supabase Authentication to manage user accounts. When you register using email and password or Google Sign-In, we store your email address, name, business name, preferred language, and account role in our PostgreSQL database protected by Row Level Security (RLS).
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">2. Customer Classification & Marketing Consent</h2>
            <p className="mt-2">
              Accounts are categorized internally as registered, paid, or monthly to manage active studio services. Promotional marketing consent is optional, unchecked by default during registration, stored separately with a timestamp, and can be changed anytime inside your Account Settings.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">3. Uploaded Assets & Deliverables</h2>
            <p className="mt-2">
              Photos, raw videos, logos, voice recordings, and completed commercials are stored inside private Supabase Storage buckets and served only to authorized account owners, assigned studio producers, and studio administrators using time-limited signed URLs.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">4. Payments & External Services</h2>
            <p className="mt-2">
              Online card checkout and automated transactional email delivery are not yet enabled in the current release; payment status is tracked manually by studio administration until a payment processor is connected.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">5. Data Access & Deletion Requests</h2>
            <p className="mt-2">
              To request export or deletion of your account and stored project files, contact {BRAND_CONFIG.contactEmail} (configurable studio inbox).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
