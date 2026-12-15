"use client";

import React, { useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type { OrderRow } from "@/types/database";

export default function ProducerCompletedPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    let query = supabase
      .from("orders")
      .select("*")
      .eq("status", "completed")
      .order("completed_at", { ascending: false });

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

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="Completed Orders">
      {loading ? (
        <Skeleton dark className="h-48 rounded-2xl" />
      ) : orders.length === 0 ? (
        <EmptyState
          theme="dark"
          title="No completed orders yet"
          description="Completed deliveries assigned to you will appear here."
          actionLabel="View Active Orders"
          actionHref="/producer/orders"
        />
      ) : (
        <div className="space-y-3">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-[#D6B98C]">
                    {ord.order_number}
                  </span>
                  <OrderStatusBadge status={ord.status} theme="dark" />
                </div>
                <h2 className="mt-1 text-base font-semibold text-[#F7F7F5]">
                  {ord.project_name} — {ord.business_name}
                </h2>
                <p className="text-xs text-[#A1A5AC]">
                  {ord.duration_seconds}s · Completed {formatShortDate(ord.completed_at)}
                </p>
              </div>
              <Button
                href={`/producer/orders/${ord.id}`}
                variant="secondary-dark"
                size="sm"
              >
                Inspect Delivery
              </Button>
            </div>
          ))}
        </div>
      )}
    </WorkspaceShell>
  );
}
