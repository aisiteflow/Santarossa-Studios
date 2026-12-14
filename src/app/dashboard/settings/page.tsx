"use client";

import React, { useState } from "react";
import { RotateCcw, Upload } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useDemoStore } from "@/context/DemoStoreContext";
import { getSessionFileUrl, registerSessionFile } from "@/services/storage.service";
import type { VideoLanguageOption } from "@/types/platform";

export default function ClientSettingsPage() {
  const { clientProfile, updateClientProfile, updateBrandKit, resetDemo } =
    useDemoStore();

  const [fullName, setFullName] = useState(clientProfile.fullName);
  const [businessName, setBusinessName] = useState(clientProfile.businessName);
  const [email, setEmail] = useState(clientProfile.email);
  const [website, setWebsite] = useState(clientProfile.website);
  const [preferredLanguage, setPreferredLanguage] =
    useState<VideoLanguageOption>(clientProfile.preferredLanguage);
  const [notifications, setNotifications] = useState(clientProfile.notifications);

  const [primaryColor, setPrimaryColor] = useState(
    clientProfile.brandKit.primaryColor
  );
  const [secondaryColor, setSecondaryColor] = useState(
    clientProfile.brandKit.secondaryColor
  );
  const [brandToneNotes, setBrandToneNotes] = useState(
    clientProfile.brandKit.brandToneNotes
  );

  const logoPreviewUrl = getSessionFileUrl(clientProfile.brandKit.brandLogoSessionKey);

  return (
    <WorkspaceShell role="client" pageTitle="Settings">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Account Profile */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateClientProfile({
              fullName,
              businessName,
              email,
              website,
              preferredLanguage,
              notifications,
            });
          }}
          className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 sm:p-8"
        >
          <h2 className="text-lg font-semibold text-[#111214]">Account Profile</h2>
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>
            <div>
              <label htmlFor="set-web" className="block text-xs font-medium text-zinc-600">
                Business website
              </label>
              <input
                id="set-web"
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-lang" className="block text-xs font-medium text-zinc-600">
              Preferred language
            </label>
            <select
              id="set-lang"
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as VideoLanguageOption)
              }
              className="mt-1.5 w-full max-w-xs rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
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

          <div className="space-y-2.5 border-t border-black/10 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Demo Notification Preferences
            </p>
            {(
              [
                ["statusUpdates", "Production status updates"],
                ["previewReady", "Preview ready alerts"],
                ["messageAlerts", "Studio message alerts"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 text-sm text-[#111214] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={notifications[key]}
                  onChange={(e) =>
                    setNotifications({ ...notifications, [key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#111214]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary-dark">
              Save Profile Settings
            </Button>
          </div>
        </form>

        {/* Reusable Brand Kit */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateBrandKit({ primaryColor, secondaryColor, brandToneNotes });
          }}
          className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 sm:p-8"
        >
          <div>
            <h2 className="text-lg font-semibold text-[#111214]">
              Reusable Brand Kit (Optional)
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Save your brand logo and colors once so you can apply them in one click on future projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-[#F7F7F5]">
              {logoPreviewUrl ? (
                <img
                  src={logoPreviewUrl}
                  alt="Brand logo preview"
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <span className="text-[10px] text-zinc-400">No logo</span>
              )}
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-[#F7F7F5] px-4 py-2 text-xs font-medium text-[#111214] hover:bg-zinc-200/70">
                <Upload className="h-3.5 w-3.5" />
                <span>Select Brand Logo (Local Preview)</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const key = registerSessionFile(f);
                    updateBrandKit({
                      brandLogoName: f.name,
                      brandLogoSessionKey: key,
                    });
                  }}
                />
              </label>
              {clientProfile.brandKit.brandLogoName && (
                <p className="mt-1 text-xs text-zinc-500">
                  {clientProfile.brandKit.brandLogoName}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bk-c1" className="block text-xs font-medium text-zinc-600">
                Primary brand color
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="bk-c1"
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-black/10 bg-white p-1"
                />
                <span className="text-xs font-mono text-zinc-600">{primaryColor}</span>
              </div>
            </div>
            <div>
              <label htmlFor="bk-c2" className="block text-xs font-medium text-zinc-600">
                Accent brand color
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="bk-c2"
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-black/10 bg-white p-1"
                />
                <span className="text-xs font-mono text-zinc-600">{secondaryColor}</span>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="bk-notes" className="block text-xs font-medium text-zinc-600">
              Brand style & tone notes
            </label>
            <textarea
              id="bk-notes"
              rows={2}
              value={brandToneNotes}
              onChange={(e) => setBrandToneNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary-dark">
              Save Brand Kit
            </Button>
          </div>
        </form>

        {/* Demo Reset */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-6">
          <div>
            <h3 className="text-sm font-semibold text-[#111214]">Reset Demo Data</h3>
            <p className="mt-1 text-xs text-zinc-500">
              Restore original sample projects, notifications, and $90 / $109 / $139 pricing.
            </p>
          </div>
          <Button type="button" variant="secondary-light" onClick={resetDemo}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </Button>
        </div>
      </div>
    </WorkspaceShell>
  );
}
