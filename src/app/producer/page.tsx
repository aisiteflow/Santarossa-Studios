"use client";

import React, { useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import { ORDER_STATUS_LABELS, type OrderRow, type OrderStatus } from "@/types/database";

const FILTERS: ("active" | OrderStatus)[] = [
  "active",
  "submitted",
  "in_production",
  "ready_for_review",
  "revision_requested",
];

export default function ProducerOrdersPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"active" | OrderStatus>("active");

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    let query = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (profile.role === "producer") {
      query = query.eq("assigned_producer_id", profile.id);
    }

    query.then(({ data }: { data: unknown }) => {
      if (active) {
        setOrders((data as OrderRow[]) || []);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [profile.id, profile.role]);

  const filtered = useMemo(() => {
    if (filter === "active") {
      return orders.filter(
        (o) => o.status !== "completed" && o.status !== "cancelled"
      );
    }
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="Assigned Orders">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: "Assigned Active",
              count: orders.filter(
                (o) => o.status !== "completed" && o.status !== "cancelled"
              ).length,
            },
            {
              label: "In Production",
              count: orders.filter((o) => o.status === "in_production").length,
            },
            {
              label: "Revisions",
              count: orders.filter((o) => o.status === "revision_requested").length,
            },
            {
              label: "Completed",
              count: orders.filter((o) => o.status === "completed").length,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-[#111317] p-5"
            >
              <p className="text-xs uppercase tracking-wider text-[#A1A5AC]">
                {stat.label}
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#F7F7F5]">
                {loading ? "—" : stat.count}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                filter === st
                  ? "border-[#F7F7F5] bg-[#F7F7F5] text-[#090A0C]"
                  : "border-white/12 bg-[#111317] text-[#A1A5AC] hover:text-white"
              }`}
            >
              {st === "active" ? "Active Queue" : ORDER_STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        {loading ? (
          <Skeleton dark className="h-48 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <EmptyState
            theme="dark"
            title="No assigned orders in this view"
            description="Orders assigned to you by Admin appear here automatically."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono text-[#D6B98C]">
                      {ord.order_number}
                    </span>
                    <OrderStatusBadge status={ord.status} theme="dark" />
                  </div>
                  <h2 className="text-base font-semibold text-[#F7F7F5]">
                    {ord.project_name} — {ord.business_name}
                  </h2>
                  <p className="text-xs text-[#A1A5AC]">
                    {ord.category} · {ord.duration_seconds}s · {ord.format} ·{" "}
                    {formatShortDate(ord.created_at)}
                  </p>
                </div>

                <Button
                  href={`/producer/orders/${ord.id}`}
                  variant="primary-light"
                  size="sm"
                >
                  Open Order Desk
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
