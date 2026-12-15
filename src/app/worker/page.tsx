"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clapperboard, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  type OrderStatus,
  type WorkerOrderRow,
} from "@/types/database";

type WorkerFilter =
  | "active"
  | "submitted"
  | "in_production"
  | "ready_for_review"
  | "revision_requested";

export default function WorkerAssignedOrdersPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<WorkerOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<WorkerFilter>("active");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    supabase
      .rpc("get_worker_orders")
      .then(({ data }: { data: unknown }) => {
        if (active) {
          setOrders((data as WorkerOrderRow[]) || []);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "completed" && o.status !== "cancelled"),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeOrders
      .filter((o) => (filter === "active" ? true : o.status === filter))
      .filter((o) =>
        q
          ? o.order_number.toLowerCase().includes(q) ||
            o.project_name.toLowerCase().includes(q) ||
            o.business_name.toLowerCase().includes(q) ||
            o.category.toLowerCase().includes(q)
          : true
      );
  }, [activeOrders, filter, query]);

  return (
    <WorkspaceShell role="worker" profile={profile} pageTitle="Assigned Orders">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Worker Queue
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5]">
              Assigned Orders
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5AC]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order, project, brand..."
              className="h-10 w-full rounded-full border border-white/10 bg-[#111317] pl-10 pr-4 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/70 focus:border-[#D6B98C] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["active", "All Active"],
              ["submitted", "Submitted"],
              ["in_production", "In Production"],
              ["ready_for_review", "Ready for Review"],
              ["revision_requested", "Revisions"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === key
                  ? "bg-[#F7F7F5] text-[#090A0C]"
                  : "border border-white/10 bg-[#111317] text-[#A1A5AC] hover:text-[#F7F7F5]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <Skeleton dark className="h-56 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={<Clapperboard className="h-5 w-5" />}
            title="No assigned orders right now"
            description="Orders assigned to you will appear here with creative briefs, assets, and upload tools."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs text-[#D6B98C]">
                      {ord.order_number}
                    </span>
                    <OrderStatusBadge status={ord.status as OrderStatus} theme="dark" />
                  </div>
                  <h2 className="text-base font-semibold text-[#F7F7F5]">
                    {ord.project_name}
                  </h2>
                  <p className="text-xs text-[#A1A5AC]">
                    {ord.business_name || "Client Brand"} · {ord.category} · {ord.duration_seconds}s · {ord.format} · Updated{" "}
                    {formatShortDate(ord.updated_at)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-[#A1A5AC] sm:inline">
                    {ORDER_STATUS_LABELS[ord.status]}
                  </span>
                  <Button
                    href={`/worker/orders/${ord.id}`}
                    variant="primary-light"
                    size="sm"
                  >
                    Open Brief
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
