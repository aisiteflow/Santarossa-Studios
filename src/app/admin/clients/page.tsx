"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { DemoClientRecord } from "@/types/platform";

export default function AdminClientsPage() {
  const { clients, projects } = useDemoStore();
  const [query, setQuery] = useState("");
  const [selectedClient, setSelectedClient] = useState<DemoClientRecord | null>(
    null
  );

  const filtered = useMemo(() => {
    return clients.filter((c) =>
      query.trim()
        ? c.fullName.toLowerCase().includes(query.toLowerCase()) ||
          c.businessName.toLowerCase().includes(query.toLowerCase())
        : true
    );
  }, [clients, query]);

  const getClientStats = (clientId: string) => {
    const orders = projects.filter(
      (p) => p.clientId === clientId && p.status !== "Draft"
    );
    const totalSpent = orders
      .filter((o) => o.paymentStatus === "Paid (Demo)")
      .reduce((s, o) => s + o.priceUsd, 0);
    const active = orders.filter((o) => o.status !== "Completed");
    return { orders, totalSpent, active };
  };

  return (
    <WorkspaceShell role="owner" pageTitle="Clients">
      <div className="space-y-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients or businesses..."
            className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((client) => {
            const { orders, totalSpent, active } = getClientStats(client.id);
            return (
              <div
                key={client.id}
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-[#111214]">
                        {client.businessName}
                      </h2>
                      <p className="text-xs text-zinc-500">
                        {client.fullName} · {client.email}
                      </p>
                    </div>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-medium text-zinc-600">
                      Demo Profile
                    </span>
                  </div>

                  <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-black/5 pt-4 text-xs">
                    <div>
                      <dt className="text-zinc-500">Orders</dt>
                      <dd className="mt-0.5 font-semibold text-[#111214]">
                        {orders.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Active</dt>
                      <dd className="mt-0.5 font-semibold text-[#111214]">
                        {active.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Demo Spend</dt>
                      <dd className="mt-0.5 font-semibold text-[#111214]">
                        ${totalSpent} USD
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setSelectedClient(client)}
                    className="w-full rounded-full border border-black/15 py-2 text-xs font-medium text-[#111214] hover:bg-zinc-100 cursor-pointer"
                  >
                    View Client Profile & Orders
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        open={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={selectedClient?.businessName}
        subtitle={
          selectedClient
            ? `${selectedClient.fullName} · ${selectedClient.website}`
            : undefined
        }
      >
        {selectedClient && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F7F7F5] p-4 text-xs space-y-1">
              <p>
                <strong>Email:</strong> {selectedClient.email}
              </p>
              <p>
                <strong>Website:</strong> {selectedClient.website}
              </p>
              <p>
                <strong>Total Demo Spend:</strong> $
                {getClientStats(selectedClient.id).totalSpent} USD
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Project History
              </h3>
              <div className="mt-2 space-y-2">
                {getClientStats(selectedClient.id).orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between rounded-xl border border-black/10 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#111214]">
                        {ord.projectName}
                      </p>
                      <p className="text-zinc-500">
                        {ord.orderNumber} · {ord.durationSeconds}s · ${ord.priceUsd}
                      </p>
                    </div>
                    <StatusBadge status={ord.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
