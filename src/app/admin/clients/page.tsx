"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { CustomerTierBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  CUSTOMER_TIER_LABELS,
  type CustomerTier,
  type OrderRow,
  type ProfileRow,
} from "@/types/database";

export default function AdminClientsPage() {
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [clients, setClients] = useState<ProfileRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | CustomerTier>("all");
  const [consentFilter, setConsentFilter] = useState<"all" | "opted_in" | "opted_out">("all");

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [{ data: cli }, { data: ord }] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "client")
        .order("created_at", { ascending: false }),
      supabase.from("orders").select("*"),
    ]);
    setClients((cli as ProfileRow[]) || []);
    setOrders((ord as OrderRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadData());
  }, [loadData]);

  const filtered = useMemo(() => {
    return clients
      .filter((c) => (tierFilter === "all" ? true : c.customer_tier === tierFilter))
      .filter((c) =>
        consentFilter === "all"
          ? true
          : consentFilter === "opted_in"
          ? c.marketing_consent
          : !c.marketing_consent
      )
      .filter((c) =>
        query.trim()
          ? c.full_name.toLowerCase().includes(query.toLowerCase()) ||
            c.business_name.toLowerCase().includes(query.toLowerCase()) ||
            c.email.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [clients, tierFilter, consentFilter, query]);

  const updateTier = async (clientId: string, tier: CustomerTier) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ customer_tier: tier })
      .eq("id", clientId);
    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }
    pushToast({ title: `Customer tier set to ${CUSTOMER_TIER_LABELS[tier]}`, variant: "success" });
    await loadData();
  };

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Clients">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, business, or email..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(["all", "registered", "paid", "monthly"] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  tierFilter === tier
                    ? "border-[#111214] bg-[#111214] text-white"
                    : "border-black/10 bg-white text-zinc-600"
                }`}
              >
                {tier === "all" ? "All Tiers" : CUSTOMER_TIER_LABELS[tier]}
              </button>
            ))}

            <select
              aria-label="Filter by marketing consent"
              value={consentFilter}
              onChange={(e) =>
                setConsentFilter(e.target.value as "all" | "opted_in" | "opted_out")
              }
              className="h-9 rounded-full border border-black/10 bg-white px-3 text-xs font-medium text-[#111214]"
            >
              <option value="all">All Consent</option>
              <option value="opted_in">Marketing Opted In</option>
              <option value="opted_out">No Marketing Consent</option>
            </select>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-white p-10 text-center text-sm text-zinc-500">
            No clients match your filters.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/10 bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-4 py-3.5">Client</th>
                    <th className="px-4 py-3.5">Orders</th>
                    <th className="px-4 py-3.5">Tier</th>
                    <th className="px-4 py-3.5">Marketing Consent</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5 text-right">Update Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filtered.map((client) => {
                    const clientOrders = orders.filter((o) => o.client_id === client.id);
                    return (
                      <tr key={client.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#111214]">
                            {client.business_name || client.full_name || "Client"}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {client.full_name} · {client.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-700">
                          {clientOrders.length}
                        </td>
                        <td className="px-4 py-3.5">
                          <CustomerTierBadge tier={client.customer_tier} />
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              client.marketing_consent
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-zinc-200 bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {client.marketing_consent ? "Opted In" : "Not Opted In"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-500">
                          {formatShortDate(client.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <select
                            aria-label={`Set tier for ${client.email}`}
                            value={client.customer_tier}
                            onChange={(e) =>
                              updateTier(client.id, e.target.value as CustomerTier)
                            }
                            className="rounded-lg border border-black/15 bg-[#F7F7F5] px-2.5 py-1.5 text-xs font-medium text-[#111214]"
                          >
                            <option value="registered">Registered</option>
                            <option value="paid">Paid</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
