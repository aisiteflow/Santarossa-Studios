import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Draft Terms of Service for Santarossa Studios pending legal review.",
};

export default function TermsPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Draft for Legal Review — Insert legal entity name, governing jurisdiction, and refund terms before commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              1. Scope of Managed Production Services
            </h2>
            <p className="mt-2">
              {BRAND_CONFIG.name} provides custom commercial video production managed by our creative team based on your submitted brief, uploaded materials, and chosen runtime package: Essential (30 seconds, $90 USD), Signature (45 seconds, $109 USD), or Cinematic (60 seconds, $139 USD). Portfolio examples shown on the public site are concept advertisements illustrating studio style and pacing.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              2. Accounts, Roles & Workspace Security
            </h2>
            <p className="mt-2">
              You must provide accurate registration details and safeguard your credentials. Access across Client, Producer, and Admin dashboards is separated and enforced server-side; unauthorized attempts to access restricted portals or bypass order controls are prohibited.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              3. Orders & Payment Confirmation
            </h2>
            <p className="mt-2">
              Submitting an order brief records your project in your client workspace with the package price fixed at submission. Because automated online checkout is pending integration, payment confirmation, monthly plan arrangements, and applicable refund terms are confirmed directly with {BRAND_CONFIG.name} administration prior to final release.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              4. Client Materials & Deliverable Rights
            </h2>
            <p className="mt-2">
              You represent and warrant that you own or hold valid permissions for all photos, videos, logos, audio recordings, scripts, and reference links uploaded to your order. Upon full payment confirmation and final approval, you receive commercial usage rights to distribute the delivered video advertisement for your brand&apos;s marketing channels (counsel to verify final IP assignment/licensing terms).
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              5. Revisions & Final Delivery
            </h2>
            <p className="mt-2">
              Each standard order includes one (1) revision request once a cut is marked Ready for Review. Revision feedback is submitted once inside your order page with optional video timestamps. Finished videos are delivered through private signed downloads in your dashboard or via a shared Google Drive link provided by your assigned producer.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              6. Disclaimers, Liability & Governing Law
            </h2>
            <p className="mt-2">
              Services are provided on an &ldquo;as-available&rdquo; basis without implied guarantees of advertising performance or return on ad spend. To the fullest extent permitted by applicable law, total liability arising from an order shall not exceed the fee paid for that order. Governing law and dispute resolution venue: [Insert Governing Jurisdiction Prior to Launch]. Questions may be directed to{" "}
              <span className="text-[#F7F7F5]">{BRAND_CONFIG.contactEmail}</span>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
