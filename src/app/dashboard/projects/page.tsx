"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import { ORDER_STATUS_LABELS, type OrderRow, type OrderStatus } from "@/types/database";

const FILTERS: ("all" | OrderStatus)[] = [
  "all",
  "submitted",
  "in_production",
  "ready_for_review",
  "revision_requested",
  "completed",
];

export default function ClientOrdersPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase
      .from("orders")
      .select("*")
      .eq("client_id", profile.id)
      .order("created_at", { ascending: false })
      .then(({ data }: { data: unknown }) => {
        if (active) {
          setOrders((data as OrderRow[]) || []);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [profile.id]);

  const filtered = useMemo(() => {
    return orders
      .filter((o) => (statusFilter === "all" ? true : o.status === statusFilter))
      .filter((o) =>
        query.trim()
          ? o.project_name.toLowerCase().includes(query.toLowerCase()) ||
            o.order_number.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [orders, statusFilter, query]);

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle="My Orders">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search project or order number..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
            />
          </div>
          <Button href="/dashboard/new-project" variant="primary-dark">
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                statusFilter === st
                  ? "border-[#111214] bg-[#111214] text-white"
                  : "border-black/10 bg-white text-zinc-600"
              }`}
            >
              {st === "all" ? "All" : ORDER_STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Create a new order or clear your search filter."
            actionLabel="New Order"
            actionHref="/dashboard/new-project"
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-zinc-500">
                      {ord.order_number}
                    </span>
                    <PaymentStatusBadge status={ord.payment_status} />
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#111214]">
                    {ord.project_name}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {ord.category} · {ord.duration_seconds}s · ${ord.price_usd} USD ·{" "}
                    {formatShortDate(ord.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <OrderStatusBadge status={ord.status} />
                  <Button
                    href={`/dashboard/projects/${ord.id}`}
                    variant="secondary-light"
                    size="sm"
                  >
                    View Order
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
