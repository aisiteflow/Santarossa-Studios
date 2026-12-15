"use client";

import React, { useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import type { OrderRow } from "@/types/database";

export default function AdminRevenuePage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase
      .from("orders")
      .select("*")
      .then(({ data }: { data: unknown }) => {
        if (active) {
          setOrders((data as OrderRow[]) || []);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const paidOrders = orders.filter(
    (o) => o.payment_status === "paid" || o.payment_status === "monthly_plan"
  );
  const pendingOrders = orders.filter(
    (o) => o.payment_status === "unpaid" || o.payment_status === "pending"
  );

  const paidTotal = paidOrders.reduce((s, o) => s + o.price_usd, 0);
  const pendingTotal = pendingOrders.reduce((s, o) => s + o.price_usd, 0);

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Revenue">
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Confirmed Paid Revenue
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                ${paidTotal} USD
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Unpaid / Pending Orders
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                ${pendingTotal} USD
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Paid Order Count
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                {paidOrders.length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="text-base font-semibold text-[#111214]">
              Package Revenue Breakdown
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {DEFAULT_PRICING_PACKAGES.map((pkg) => {
                const matched = paidOrders.filter((o) => o.package_id === pkg.id);
                const rev = matched.reduce((s, o) => s + o.price_usd, 0);
                return (
                  <div
                    key={pkg.id}
                    className="rounded-xl border border-black/10 bg-[#F7F7F5] p-5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      {pkg.tierName} · {pkg.durationLabel} (${pkg.priceUsd})
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-[#111214]">
                      ${rev} USD
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {matched.length} paid order{matched.length === 1 ? "" : "s"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
