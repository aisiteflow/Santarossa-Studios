"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PaymentStatusBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { PaymentStatus, Project, ProjectStatus } from "@/types/platform";

export default function AdminOrdersPage() {
  const { projects, updatePaymentStatus } = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [selectedOrder, setSelectedOrder] = useState<Project | null>(null);

  const orders = useMemo(() => {
    return projects
      .filter((p) => p.status !== "Draft")
      .filter((p) => (statusFilter === "All" ? true : p.status === statusFilter))
      .filter((p) =>
        query.trim()
          ? p.orderNumber.toLowerCase().includes(query.toLowerCase()) ||
            p.projectName.toLowerCase().includes(query.toLowerCase()) ||
            p.businessName.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [projects, statusFilter, query]);

  const activeOrder = selectedOrder
    ? projects.find((p) => p.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <WorkspaceShell role="owner" pageTitle="Orders">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order ID, client, or project..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
            />
          </div>

          <select
            aria-label="Filter orders by production status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "All" | ProjectStatus)
            }
            className="h-10 rounded-full border border-black/10 bg-white px-4 text-xs font-medium text-[#111214]"
          >
            <option value="All">All Statuses</option>
            {(
              [
                "Submitted",
                "Awaiting Payment",
                "In Production",
                "Ready for Review",
                "Revision Requested",
                "Completed",
              ] as ProjectStatus[]
            ).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Project</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Retail Price</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Production</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3.5 font-medium text-[#111214] whitespace-nowrap">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-700">{ord.businessName}</td>
                    <td className="px-4 py-3.5 font-medium text-[#111214]">
                      {ord.projectName}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">{ord.durationSeconds}s</td>
                    <td className="px-4 py-3.5 font-semibold text-[#111214]">
                      ${ord.priceUsd} USD
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusBadge status={ord.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ord.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-500 whitespace-nowrap">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="text-xs font-semibold text-[#111214] hover:underline cursor-pointer"
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(activeOrder)}
        onClose={() => setSelectedOrder(null)}
        title={activeOrder?.projectName}
        subtitle={
          activeOrder
            ? `${activeOrder.orderNumber} · ${activeOrder.businessName}`
            : undefined
        }
      >
        {activeOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F7F7F5] p-4 text-xs">
              <div>
                <p className="text-zinc-500">Client Contact</p>
                <p className="mt-0.5 font-semibold text-[#111214]">
                  {activeOrder.clientName}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Retail Price</p>
                <p className="mt-0.5 font-semibold text-[#111214]">
                  ${activeOrder.priceUsd} USD ({activeOrder.durationSeconds}s)
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Production Status</p>
                <div className="mt-1">
                  <StatusBadge status={activeOrder.status} />
                </div>
              </div>
              <div>
                <p className="text-zinc-500">Demo Payment Status</p>
                <select
                  aria-label="Update demo payment status"
                  value={activeOrder.paymentStatus}
                  onChange={(e) =>
                    updatePaymentStatus(
                      activeOrder.id,
                      e.target.value as PaymentStatus
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111214]"
                >
                  <option value="Paid (Demo)">Paid (Demo)</option>
                  <option value="Pending (Demo)">Pending (Demo)</option>
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Creative Brief Summary
              </p>
              <p className="mt-1.5 text-sm text-zinc-700">
                {activeOrder.ideaDescription}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-black/10">
              <Link
                href={`/studio/orders/${activeOrder.id}`}
                className="rounded-full bg-[#111214] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Open in Production Studio
              </Link>
              <Link
                href={`/dashboard/projects/${activeOrder.id}`}
                className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-[#111214] hover:bg-zinc-100"
              >
                Preview Client View
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
