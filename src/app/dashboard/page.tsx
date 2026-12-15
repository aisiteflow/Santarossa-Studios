"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type { OrderRow } from "@/types/database";

export default function ClientDashboardOverviewPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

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

  const activeCount = orders.filter(
    (o) => !["completed", "cancelled"].includes(o.status)
  ).length;
  const reviewCount = orders.filter((o) => o.status === "ready_for_review").length;
  const completedCount = orders.filter((o) => o.status === "completed").length;
  const firstName = profile.full_name?.split(" ")[0] || "there";

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle="Overview">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
              Welcome back, {firstName}.
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Create new video orders, track production, and download completed ads.
            </p>
          </div>

          <Button href="/dashboard/new-project" variant="primary-dark">
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Active Orders", value: activeCount },
            { label: "Ready for Review", value: reviewCount, highlight: reviewCount > 0 },
            { label: "Completed Videos", value: completedCount },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-5 ${
                stat.highlight
                  ? "border-[#D6B98C]/60 bg-[#FBF6EC]"
                  : "border-black/10 bg-white"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {stat.label}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#111214]">
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-48 rounded-2xl" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="Your first video starts here."
            description="Share your photos, product shots, or creative direction in four simple steps."
            actionLabel="Create Your First Order"
            actionHref="/dashboard/new-project"
          />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111214]">Recent Orders</h3>
              <Link
                href="/dashboard/projects"
                className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
              >
                View all orders →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {orders.slice(0, 6).map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-zinc-500">
                        {ord.order_number}
                      </span>
                      <PaymentStatusBadge status={ord.payment_status} />
                    </div>
                    <h4 className="mt-2 text-base font-semibold text-[#111214]">
                      {ord.project_name}
                    </h4>
                    <p className="mt-1 text-xs text-zinc-500">
                      {ord.category} · {ord.duration_seconds}s · {formatShortDate(ord.created_at)}
                    </p>
                    <div className="mt-3">
                      <OrderStatusBadge status={ord.status} />
                    </div>
                  </div>

                  <div className="mt-5 border-t border-black/5 pt-4">
                    <Button
                      href={`/dashboard/projects/${ord.id}`}
                      variant="secondary-light"
                      size="sm"
                      fullWidth
                    >
                      View Order
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
