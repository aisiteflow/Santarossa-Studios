import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Draft Terms of Service for Santarossa Studios pending legal review.",
};

export default function TermsPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Draft for Legal Review — Replace with counselor-approved copy before public commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">1. Scope of Managed Creative Services</h2>
            <p className="mt-2">
              {BRAND_CONFIG.name} provides custom commercial video production based on creative briefs, client-provided assets, and selected video duration packages (30 seconds at $90 USD, 45 seconds at $109 USD, and 60 seconds at $139 USD).
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">2. Orders & Payment Confirmation</h2>
            <p className="mt-2">
              Submitting a brief creates a project order in your client workspace. Because automated online checkout is pending integration, payment confirmation and monthly plan billing are verified directly with {BRAND_CONFIG.name} administration.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">3. Client Materials & Ownership</h2>
            <p className="mt-2">
              You represent that you hold rights to all photos, videos, audio recordings, logos, and references uploaded to your order. Delivered final videos are made available for download inside your workspace or via shared delivery link upon approval.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">4. Revisions Policy</h2>
            <p className="mt-2">
              Each standard order includes one (1) revision request once the cut reaches Ready for Review status. Revision requests are submitted with written feedback inside your order workspace.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">5. Account Access & Security</h2>
            <p className="mt-2">
              You are responsible for safeguarding your login credentials. Access to client orders, internal studio operations, and administrative tools is strictly separated and enforced server-side.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
