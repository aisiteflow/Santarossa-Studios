"use client";

import React, { useMemo } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function AdminRevenuePage() {
  const { projects, pricing } = useDemoStore();

  const paidOrders = useMemo(
    () =>
      projects.filter(
        (p) => p.status !== "Draft" && p.paymentStatus === "Paid (Demo)"
      ),
    [projects]
  );

  const totalRevenue = paidOrders.reduce((s, p) => s + p.priceUsd, 0);
  const avgOrder =
    paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;

  const byTier = pricing.map((pkg) => {
    const matched = paidOrders.filter((o) => o.packageId === pkg.id);
    return {
      ...pkg,
      count: matched.length,
      revenue: matched.reduce((s, o) => s + o.priceUsd, 0),
    };
  });

  return (
    <WorkspaceShell role="owner" pageTitle="Revenue">
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <strong>Demonstration Analytics:</strong> Revenue summaries reflect simulated demo orders only.
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Demo Gross Volume
            </p>
            <p className="mt-2 text-3xl font-semibold text-[#111214]">
              ${totalRevenue} USD
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Paid Demo Orders
            </p>
            <p className="mt-2 text-3xl font-semibold text-[#111214]">
              {paidOrders.length}
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Average Order Value
            </p>
            <p className="mt-2 text-3xl font-semibold text-[#111214]">
              ${avgOrder} USD
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-6">
          <h2 className="text-base font-semibold text-[#111214]">
            Retail Package Breakdown
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {byTier.map((tier) => (
              <div
                key={tier.id}
                className="rounded-xl border border-black/10 bg-[#F7F7F5] p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {tier.tierName} · {tier.durationLabel}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#111214]">
                  ${tier.revenue} USD
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  {tier.count} demo order{tier.count === 1 ? "" : "s"} at current $
                  {tier.priceUsd} retail tier
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
