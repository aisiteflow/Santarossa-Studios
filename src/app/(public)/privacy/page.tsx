import type { Metadata } from "next";
import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Draft Privacy Policy for Santarossa Studios pending legal review.",
};

export default function PrivacyPage() {
  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#D6B98C]/35 bg-[#D6B98C]/10 px-4 py-3 text-xs text-[#D6B98C]">
          Draft for Legal Review — Insert legal entity details and counselor-approved language before commercial launch.
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#F7F7F5] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#A1A5AC]">
          {BRAND_CONFIG.name} · Draft Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#A1A5AC]">
          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              When you register or sign in using email and password or Google Sign-In, {BRAND_CONFIG.name} collects your email address, full name, business name, website (optional), preferred video language, and session authentication cookies managed by Supabase Authentication. When you place a video order or submit a contact inquiry, we also store your creative brief, order metadata, uploaded creative materials (photos, video clips, logos, voice recordings, reference links), and revision notes.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              2. How We Use Information & Customer Classification
            </h2>
            <p className="mt-2">
              We use your account and project information strictly to authenticate access, assign studio production work, deliver completed commercials, track revisions, and respond to inquiries. Client accounts are categorized internally as registered, paid, or monthly to reflect service status. User roles (client, producer, administrator) are enforced server-side and cannot be modified by clients.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              3. Marketing Communications & Separate Consent
            </h2>
            <p className="mt-2">
              Promotional marketing updates are optional and unchecked by default during registration. Your marketing consent choice is stored separately in your profile with a timestamp and can be enabled or withdrawn at any time inside your dashboard Account Settings without affecting active orders.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              4. Private File Storage, Access Controls & Subprocessors
            </h2>
            <p className="mt-2">
              Uploaded source materials and finished video deliverables are stored in private cloud storage buckets (Supabase Storage) and accessed exclusively via time-limited signed URLs restricted to the order owner, assigned studio producer, and studio administration through PostgreSQL Row Level Security (RLS). Core infrastructure providers include Vercel (application hosting) and Supabase (authentication, PostgreSQL database, private object storage), as well as Google Sign-In or Google Drive only when you choose to authenticate with Google or provide/receive a Drive link.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              5. Pending Integrations & Payment Data
            </h2>
            <p className="mt-2">
              Online payment card processing and automated transactional emails are not yet enabled in this release; payment status is confirmed manually with studio administration, and order updates are delivered via in-app dashboard notifications. No credit card numbers are collected or stored on this platform.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              6. Retention, Security & Privacy Rights
            </h2>
            <p className="mt-2">
              We retain account records, project briefs, and deliverables for as long as needed to provide workspace access and fulfill legal obligations. Depending on your jurisdiction, you may request access to, correction of, export of, or deletion of your personal data and stored media by contacting{" "}
              <span className="text-[#F7F7F5]">{BRAND_CONFIG.contactEmail}</span>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
