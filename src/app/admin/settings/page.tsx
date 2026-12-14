"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { BRAND_CONFIG } from "@/config/brand";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function AdminSettingsPage() {
  const { pricing, updatePricing, resetPricing, resetDemo } = useDemoStore();

  const store30 = pricing.find((p) => p.id === "30s")?.priceUsd ?? 90;
  const store45 = pricing.find((p) => p.id === "45s")?.priceUsd ?? 109;
  const store60 = pricing.find((p) => p.id === "60s")?.priceUsd ?? 139;

  const [draftPrices, setDraftPrices] = useState<{
    p30: number;
    p45: number;
    p60: number;
  } | null>(null);

  const p30 = draftPrices?.p30 ?? store30;
  const p45 = draftPrices?.p45 ?? store45;
  const p60 = draftPrices?.p60 ?? store60;

  return (
    <WorkspaceShell role="owner" pageTitle="Owner Settings">
      <div className="mx-auto max-w-3xl space-y-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updatePricing({ "30s": p30, "45s": p45, "60s": p60 });
            setDraftPrices(null);
          }}
          className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 sm:p-8"
        >
          <div>
            <h2 className="text-lg font-semibold text-[#111214]">
              Centralized Retail Pricing (Demo)
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Updates immediately reflect on the homepage, pricing page, and client new-project checkout across this demo session.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="price-30" className="block text-xs font-semibold text-zinc-700">
                30-Second Price (USD)
              </label>
              <input
                id="price-30"
                type="number"
                min={1}
                value={p30}
                onChange={(e) =>
                  setDraftPrices({ p30: Number(e.target.value), p45, p60 })
                }
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm font-semibold text-[#111214]"
              />
            </div>
            <div>
              <label htmlFor="price-45" className="block text-xs font-semibold text-zinc-700">
                45-Second Price (USD)
              </label>
              <input
                id="price-45"
                type="number"
                min={1}
                value={p45}
                onChange={(e) =>
                  setDraftPrices({ p30, p45: Number(e.target.value), p60 })
                }
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm font-semibold text-[#111214]"
              />
            </div>
            <div>
              <label htmlFor="price-60" className="block text-xs font-semibold text-zinc-700">
                60-Second Price (USD)
              </label>
              <input
                id="price-60"
                type="number"
                min={1}
                value={p60}
                onChange={(e) =>
                  setDraftPrices({ p30, p45, p60: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm font-semibold text-[#111214]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setDraftPrices(null);
                resetPricing();
              }}
              className="text-xs font-medium text-zinc-600 hover:text-[#111214] underline cursor-pointer"
            >
              Restore Default ($90 / $109 / $139)
            </button>
            <Button type="submit" variant="primary-dark">
              Save Demo Pricing
            </Button>
          </div>
        </form>

        <div className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <h2 className="text-base font-semibold text-[#111214]">
            Brand & Domain Configuration
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Agency Name</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">{BRAND_CONFIG.name}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Configured Base URL</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">{BRAND_CONFIG.siteUrl}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-6">
          <div>
            <h3 className="text-sm font-semibold text-[#111214]">Reset Full Demo State</h3>
            <p className="mt-1 text-xs text-zinc-500">
              Restores all seed projects, pricing, clients, and notifications.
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
