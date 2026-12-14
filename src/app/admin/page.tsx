"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PaymentStatusBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { ProjectStatus } from "@/types/platform";

export default function AdminOverviewPage() {
  const { projects, clients } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");

  const nonDraftOrders = useMemo(
    () => projects.filter((p) => p.status !== "Draft"),
    [projects]
  );

  const totalRevenueDemo = nonDraftOrders
    .filter((p) => p.paymentStatus === "Paid (Demo)")
    .reduce((sum, p) => sum + p.priceUsd, 0);

  const activeOrders = nonDraftOrders.filter(
    (p) => p.status !== "Completed"
  ).length;
  const completedOrders = nonDraftOrders.filter(
    (p) => p.status === "Completed"
  ).length;
  const pendingPayments = nonDraftOrders.filter(
    (p) => p.paymentStatus === "Pending (Demo)"
  ).length;

  const filteredOrders = useMemo(() => {
    return nonDraftOrders
      .filter((p) => (statusFilter === "All" ? true : p.status === statusFilter))
      .filter((p) =>
        query.trim()
          ? p.projectName.toLowerCase().includes(query.toLowerCase()) ||
            p.businessName.toLowerCase().includes(query.toLowerCase()) ||
            p.orderNumber.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [nonDraftOrders, statusFilter, query]);

  const statusBreakdown = (
    [
      "Submitted",
      "Awaiting Payment",
      "In Production",
      "Ready for Review",
      "Revision Requested",
      "Completed",
    ] as ProjectStatus[]
  ).map((st) => ({
    status: st,
    count: nonDraftOrders.filter((p) => p.status === st).length,
  }));

  // Simple demo monthly chart bars anchored to live demo revenue
  const chartData = [
    { month: "Jul", value: 318 },
    { month: "Aug", value: 427 },
    { month: "Sep", value: 536 },
    { month: "Oct", value: 447 },
    { month: "Nov", value: 656 },
    { month: "Dec", value: totalRevenueDemo },
  ];
  const maxBar = Math.max(...chartData.map((d) => d.value), 100);

  return (
    <WorkspaceShell role="owner" pageTitle="Owner Overview">
      <div className="space-y-8">
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <strong>Demonstration Data Only:</strong> Revenue figures, client records, and order metrics shown here are simulated demo values and do not represent actual business revenue.
        </div>

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: "Total Revenue (Demo)", value: `$${totalRevenueDemo}` },
            { label: "Total Clients", value: clients.length },
            { label: "Active Orders", value: activeOrders },
            { label: "Completed Orders", value: completedOrders },
            { label: "Pending Payments", value: pendingPayments },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-black/10 bg-white p-5"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                {kpi.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Chart + Status Overview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#111214]">
                  Demo Monthly Retail Volume
                </h2>
                <p className="text-xs text-zinc-500">
                  Simulated USD revenue across demonstration months
                </p>
              </div>
              <Link
                href="/admin/revenue"
                className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
              >
                Details →
              </Link>
            </div>

            <div className="mt-8 flex h-44 items-end gap-4">
              {chartData.map((bar, idx) => {
                const heightPct = Math.max(10, Math.round((bar.value / maxBar) * 100));
                const isLatest = idx === chartData.length - 1;
                return (
                  <div key={bar.month} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-medium text-zinc-600">
                      ${bar.value}
                    </span>
                    <div className="flex h-32 w-full items-end">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-lg transition-all ${
                          isLatest ? "bg-[#D6B98C]" : "bg-[#111214]"
                        }`}
                      />
                    </div>
                    <span className="text-xs text-zinc-500">{bar.month}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-semibold text-[#111214]">
              Order Status Overview
            </h2>
            <div className="mt-5 space-y-3">
              {statusBreakdown.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between rounded-xl bg-[#F7F7F5] px-3.5 py-2.5"
                >
                  <StatusBadge status={row.status} />
                  <span className="text-sm font-semibold text-[#111214]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Orders + Recent Customers */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-base font-semibold text-[#111214]">
                Recent Orders
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search orders..."
                    className="h-9 rounded-full border border-black/10 bg-[#F7F7F5] pl-8 pr-3 text-xs text-[#111214]"
                  />
                </div>
                <select
                  aria-label="Filter orders by status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "All" | ProjectStatus)
                  }
                  className="h-9 rounded-full border border-black/10 bg-[#F7F7F5] px-3 text-xs text-[#111214]"
                >
                  <option value="All">All Statuses</option>
                  {statusBreakdown.map((s) => (
                    <option key={s.status} value={s.status}>
                      {s.status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-black/10 text-[11px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 pr-3">Client</th>
                    <th className="py-2.5 pr-3">Price</th>
                    <th className="py-2.5 pr-3">Payment</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filteredOrders.slice(0, 6).map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-3 font-medium text-[#111214]">
                        {ord.projectName}
                        <span className="block text-[11px] font-normal text-zinc-500">
                          {ord.orderNumber}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-zinc-600">{ord.businessName}</td>
                      <td className="py-3 pr-3 font-medium text-[#111214]">
                        ${ord.priceUsd}
                      </td>
                      <td className="py-3 pr-3">
                        <PaymentStatusBadge status={ord.paymentStatus} />
                      </td>
                      <td className="py-3">
                        <StatusBadge status={ord.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111214]">
                Recent Customers
              </h2>
              <Link
                href="/admin/clients"
                className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
              >
                All →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {clients.map((c) => {
                const count = nonDraftOrders.filter((p) => p.clientId === c.id).length;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-black/5 bg-[#F7F7F5] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111214]">
                        {c.businessName}
                      </p>
                      <p className="truncate text-xs text-zinc-500">{c.fullName}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-zinc-700">
                      {count} order{count === 1 ? "" : "s"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
