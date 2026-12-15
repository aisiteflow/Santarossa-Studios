"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { CustomerTierBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";

export default function ClientSettingsPage() {
  const router = useRouter();
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [fullName, setFullName] = useState(profile.full_name);
  const [businessName, setBusinessName] = useState(profile.business_name);
  const [website, setWebsite] = useState(profile.website);
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile.preferred_language || "English"
  );
  const [country, setCountry] = useState(profile.country || "");
  const [marketingConsent, setMarketingConsent] = useState(
    profile.marketing_consent
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          business_name: businessName.trim(),
          website: website.trim(),
          preferred_language: preferredLanguage,
          country: country.trim(),
          marketing_consent: marketingConsent,
        })
        .eq("id", profile.id);

      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }

      pushToast({ title: "Settings saved", variant: "success" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle="Settings">
      <div className="mx-auto max-w-2xl space-y-6">
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#111214]">
              Account Details
            </h2>
            <CustomerTierBadge tier={profile.customer_tier} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-zinc-600">
                Full name
              </label>
              <input
                id="set-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>

            <div>
              <label htmlFor="set-biz" className="block text-xs font-medium text-zinc-600">
                Business name
              </label>
              <input
                id="set-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>

            <div>
              <label htmlFor="set-email" className="block text-xs font-medium text-zinc-600">
                Email address
              </label>
              <input
                id="set-email"
                type="email"
                value={profile.email}
                disabled
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-zinc-100 px-3.5 py-2.5 text-sm text-zinc-500"
              />
            </div>

            <div>
              <label htmlFor="set-web" className="block text-xs font-medium text-zinc-600">
                Website
              </label>
              <input
                id="set-web"
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourbrand.com"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-lang" className="block text-xs font-medium text-zinc-600">
                Preferred video language
              </label>
              <select
                id="set-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              >
                {(["English", "Spanish", "French", "Arabic", "Other"] as const).map(
                  (l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label htmlFor="set-country" className="block text-xs font-medium text-zinc-600">
                Country
              </label>
              <input
                id="set-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="United States, Canada, UAE..."
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>
          </div>

          <div className="border-t border-black/10 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Marketing Consent
            </p>
            <label className="mt-3 flex items-start gap-2.5 text-sm text-[#111214] cursor-pointer">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#111214]"
              />
              <span className="text-xs leading-relaxed text-zinc-700">
                Receive optional product announcements and seasonal video campaign updates from Santarossa Studios.
              </span>
            </label>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary-dark" disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
