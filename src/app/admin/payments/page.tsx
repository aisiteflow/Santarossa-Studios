"use client";

import React, { useMemo } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { PaymentStatus } from "@/types/platform";

export default function AdminPaymentsPage() {
  const { projects, updatePaymentStatus } = useDemoStore();

  const orders = useMemo(
    () => projects.filter((p) => p.status !== "Draft"),
    [projects]
  );

  return (
    <WorkspaceShell role="owner" pageTitle="Payments">
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <strong>Demo Payment Ledger:</strong> Toggle simulated payment status for testing; real Stripe webhooks will automate this in production.
        </div>

        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3.5">Order ID</th>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-5 py-3.5">Project</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Demo Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-5 py-4 font-medium text-[#111214]">
                      {ord.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-zinc-700">{ord.businessName}</td>
                    <td className="px-5 py-4 text-zinc-700">{ord.projectName}</td>
                    <td className="px-5 py-4 font-semibold text-[#111214]">
                      ${ord.priceUsd} USD
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={ord.paymentStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <select
                        aria-label={`Update payment status for ${ord.orderNumber}`}
                        value={ord.paymentStatus}
                        onChange={(e) =>
                          updatePaymentStatus(
                            ord.id,
                            e.target.value as PaymentStatus
                          )
                        }
                        className="rounded-lg border border-black/15 bg-[#F7F7F5] px-2.5 py-1.5 text-xs font-medium text-[#111214]"
                      >
                        <option value="Paid (Demo)">Paid (Demo)</option>
                        <option value="Pending (Demo)">Pending (Demo)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
