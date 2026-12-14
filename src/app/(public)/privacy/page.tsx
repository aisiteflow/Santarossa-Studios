import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Placeholder privacy policy for Santarossa Studios.",
};

export default function PrivacyPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Placeholder Legal Notice — Draft for legal review prior to commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Placeholder
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <p>
            This frontend MVP operates strictly as a demonstration environment. No real user credentials, payment card numbers, or server-side file uploads are collected or transmitted.
          </p>
          <p>
            Any demo project briefs or preferences you enter are stored locally in your browser&apos;s storage for demonstration purposes and can be cleared at any time using the Reset Demo action.
          </p>
          <p>
            Before launching production services, this page should be reviewed and replaced with your finalized privacy policy covering account data, uploaded creative assets, analytics, and payment processors.
          </p>
        </div>
      </div>
    </section>
  );
}
