"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  CustomerTierBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import type { OrderRevisionRow, OrderRow, ProfileRow } from "@/types/database";

export default function AdminOverviewPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [clients, setClients] = useState<ProfileRow[]>([]);
  const [revisions, setRevisions] = useState<OrderRevisionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "client")
        .order("created_at", { ascending: false }),
      supabase.from("order_revisions").select("*").order("created_at", { ascending: false }),
    ]).then(([ordRes, cliRes, revRes]) => {
      if (!active) return;
      setOrders((ordRes.data as OrderRow[]) || []);
      setClients((cliRes.data as ProfileRow[]) || []);
      setRevisions((revRes.data as OrderRevisionRow[]) || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const paidRevenue = orders
    .filter((o) => o.payment_status === "paid" || o.payment_status === "monthly_plan")
    .reduce((s, o) => s + o.price_usd, 0);

  const pendingRevenue = orders
    .filter((o) => o.payment_status === "unpaid" || o.payment_status === "pending")
    .reduce((s, o) => s + o.price_usd, 0);

  const registeredCount = clients.filter((c) => c.customer_tier === "registered").length;
  const paidCount = clients.filter((c) => c.customer_tier === "paid").length;
  const monthlyCount = clients.filter((c) => c.customer_tier === "monthly").length;
  const openRevisions = revisions.filter((r) => r.status !== "resolved").length;

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Admin Overview">
      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: "Paid Revenue", value: `$${paidRevenue}` },
            { label: "Pending Revenue", value: `$${pendingRevenue}` },
            { label: "Total Clients", value: clients.length },
            { label: "Total Orders", value: orders.length },
            { label: "Open Revisions", value: openRevisions },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-black/10 bg-white p-5"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                {kpi.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
                {loading ? "—" : kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Customer Tier Breakdown */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Registered Customers", count: registeredCount },
            { label: "Paid Customers", count: paidCount },
            { label: "Monthly Customers", count: monthlyCount },
          ].map((tier) => (
            <div
              key={tier.label}
              className="rounded-2xl border border-black/10 bg-white p-5"
            >
              <p className="text-xs font-medium text-zinc-500">{tier.label}</p>
              <p className="mt-1.5 text-2xl font-semibold text-[#111214]">
                {loading ? "—" : tier.count}
              </p>
            </div>
          ))}
        </div>

        {loading ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#111214]">
                  Recent Orders
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
                >
                  Manage all →
                </Link>
              </div>
              {orders.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  No orders submitted yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-black/10 text-[11px] uppercase tracking-wider text-zinc-500">
                      <tr>
                        <th className="py-2.5 pr-3">Order</th>
                        <th className="py-2.5 pr-3">Price</th>
                        <th className="py-2.5 pr-3">Payment</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {orders.slice(0, 6).map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 pr-3 font-medium text-[#111214]">
                            {ord.project_name}
                            <span className="block text-[11px] font-normal text-zinc-500">
                              {ord.order_number} · {ord.business_name}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-medium text-[#111214]">
                            ${ord.price_usd}
                          </td>
                          <td className="py-3 pr-3">
                            <PaymentStatusBadge status={ord.payment_status} />
                          </td>
                          <td className="py-3">
                            <OrderStatusBadge status={ord.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#111214]">
                  Recent Clients
                </h2>
                <Link
                  href="/admin/clients"
                  className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
                >
                  Manage all →
                </Link>
              </div>
              {clients.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  No registered clients yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {clients.slice(0, 6).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F7F5] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111214]">
                          {c.business_name || c.full_name || c.email}
                        </p>
                        <p className="truncate text-xs text-zinc-500">{c.email}</p>
                      </div>
                      <CustomerTierBadge tier={c.customer_tier} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
