"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type { WorkerOrderRow } from "@/types/database";

export default function WorkerCompletedOrdersPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<WorkerOrderRow[]>([]);
  const [loading, setLoading] = useState(true);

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

  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === "completed"),
    [orders]
  );

  return (
    <WorkspaceShell role="worker" profile={profile} pageTitle="Completed Orders">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
            Worker Archive
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5]">
            Completed Orders
          </h1>
        </div>

        {loading ? (
          <Skeleton dark className="h-48 rounded-2xl" />
        ) : completedOrders.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="No completed orders yet"
            description="Assigned orders that have been approved and completed will appear here."
            actionLabel="Back to Assigned Orders"
            actionHref="/worker"
          />
        ) : (
          <div className="space-y-3">
            {completedOrders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-[#D6B98C]">
                      {ord.order_number}
                    </span>
                    <OrderStatusBadge status={ord.status} theme="dark" />
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#F7F7F5]">
                    {ord.project_name}
                    {ord.business_name ? ` — ${ord.business_name}` : ""}
                  </h2>
                  <p className="text-xs text-[#A1A5AC]">
                    {ord.duration_seconds}s · {ord.format} · Completed{" "}
                    {formatShortDate(ord.completed_at)}
                  </p>
                </div>

                <Button
                  href={`/worker/orders/${ord.id}`}
                  variant="secondary-dark"
                  size="sm"
                >
                  Inspect Delivery
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
