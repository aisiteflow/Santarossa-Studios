import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Placeholder terms of service for Santarossa Studios.",
};

export default function TermsPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Placeholder Legal Notice — Draft for legal review prior to commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Placeholder
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <p>
            This application is an interactive frontend prototype of {BRAND_CONFIG.name}. Order submissions, checkout previews, and status transitions within this environment are simulated.
          </p>
          <p>
            Prior to accepting commercial orders, replace this draft with finalized terms detailing project scope, revision policies, asset licensing, payment terms, and delivery timelines.
          </p>
        </div>
      </div>
    </section>
  );
}
