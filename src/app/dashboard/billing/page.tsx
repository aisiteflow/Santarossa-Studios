"use client";

import React, { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { Project } from "@/types/platform";

export default function ClientBillingPage() {
  const { projects, clientProfile } = useDemoStore();
  const [invoiceProject, setInvoiceProject] = useState<Project | null>(null);

  const clientOrders = useMemo(
    () => projects.filter((p) => p.clientId === clientProfile.id && p.status !== "Draft"),
    [projects, clientProfile.id]
  );

  const totalPaidDemo = clientOrders
    .filter((p) => p.paymentStatus === "Paid (Demo)")
    .reduce((sum, p) => sum + p.priceUsd, 0);

  return (
    <WorkspaceShell role="client" pageTitle="Billing">
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <strong>Demo Billing Notice:</strong> Payment history and invoices below reflect simulated demonstration orders. No real credit card charges or receipts exist.
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Total Paid in Demo Data
            </p>
            <p className="mt-2 text-3xl font-semibold text-[#111214]">
              ${totalPaidDemo} USD
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Demo Orders Placed
            </p>
            <p className="mt-2 text-3xl font-semibold text-[#111214]">
              {clientOrders.length}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3.5">Order ID</th>
                  <th className="px-5 py-3.5">Project</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {clientOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-4 font-medium text-[#111214]">
                      {ord.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-zinc-700">{ord.projectName}</td>
                    <td className="px-5 py-4 text-zinc-600">{ord.durationSeconds}s</td>
                    <td className="px-5 py-4 font-medium text-[#111214]">
                      ${ord.priceUsd} USD
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={ord.paymentStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoiceProject(ord)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111214] hover:underline cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Preview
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
        open={Boolean(invoiceProject)}
        onClose={() => setInvoiceProject(null)}
        title="Demo Invoice Preview"
        subtitle="Simulated receipt — not a valid tax or payment document"
      >
        {invoiceProject && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-black/10 pb-3">
              <div>
                <p className="font-semibold text-[#111214]">Santarossa Studios</p>
                <p className="text-xs text-zinc-500">Demo Order {invoiceProject.orderNumber}</p>
              </div>
              <PaymentStatusBadge status={invoiceProject.paymentStatus} />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-zinc-500">Billed To</p>
              <p className="font-medium text-[#111214]">
                {invoiceProject.clientName} — {invoiceProject.businessName}
              </p>
            </div>
            <div className="flex justify-between rounded-xl bg-[#F7F7F5] p-4">
              <span>
                {invoiceProject.projectName} ({invoiceProject.durationSeconds}s)
              </span>
              <span className="font-semibold">${invoiceProject.priceUsd} USD</span>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
