"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function StudioOverviewPage() {
  const { projects, updateProjectStatus } = useDemoStore();

  const studioOrders = useMemo(
    () => projects.filter((p) => p.status !== "Draft"),
    [projects]
  );

  const newOrders = studioOrders.filter(
    (p) => p.status === "Submitted" || p.status === "Awaiting Payment"
  );
  const inProduction = studioOrders.filter((p) => p.status === "In Production");
  const revisions = studioOrders.filter(
    (p) => p.status === "Revision Requested"
  );
  const completed = studioOrders.filter((p) => p.status === "Completed");

  return (
    <WorkspaceShell role="production" pageTitle="Production Studio Desk">
      <div className="space-y-8">
        {/* Queue KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "New Orders",
              count: newOrders.length,
              href: "/studio/orders?status=Submitted",
            },
            {
              label: "In Production",
              count: inProduction.length,
              href: "/studio/orders?status=In+Production",
            },
            {
              label: "Revisions",
              count: revisions.length,
              href: "/studio/revisions",
              accent: revisions.length > 0,
            },
            {
              label: "Completed",
              count: completed.length,
              href: "/studio/completed",
            },
          ].map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={`rounded-2xl border p-5 transition-colors ${
                card.accent
                  ? "border-[#D6B98C]/45 bg-[#D6B98C]/10"
                  : "border-white/10 bg-[#111317] hover:border-white/25"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-[#A1A5AC]">
                {card.label}
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-semibold text-[#F7F7F5]">
                  {card.count}
                </span>
                <ArrowRight className="h-4 w-4 text-[#A1A5AC]" />
              </div>
            </Link>
          ))}
        </div>

        {/* Active Production Queue */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F7F7F5]">
              Active Queue
            </h2>
            <Link
              href="/studio/orders"
              className="text-xs text-[#D6B98C] hover:underline"
            >
              View all orders →
            </Link>
          </div>

          <div className="space-y-3">
            {studioOrders
              .filter((p) => p.status !== "Completed")
              .map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-mono text-[#D6B98C]">
                        {ord.orderNumber}
                      </span>
                      <StatusBadge status={ord.status} theme="dark" />
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#F7F7F5]">
                      {ord.projectName} — {ord.businessName}
                    </h3>
                    <p className="mt-1 text-xs text-[#A1A5AC]">
                      {ord.category} · {ord.durationSeconds}s · {ord.format} ·{" "}
                      {ord.creativeStyle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {ord.status === "Submitted" && (
                      <Button
                        type="button"
                        variant="champagne"
                        size="sm"
                        onClick={() => updateProjectStatus(ord.id, "In Production")}
                      >
                        Start Production
                      </Button>
                    )}
                    <Button
                      href={`/studio/orders/${ord.id}`}
                      variant="primary-light"
                      size="sm"
                    >
                      Open Order Desk
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
