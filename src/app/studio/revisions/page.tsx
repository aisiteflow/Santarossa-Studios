"use client";

import React, { useMemo } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function StudioRevisionsPage() {
  const { projects } = useDemoStore();

  const revisionOrders = useMemo(
    () => projects.filter((p) => p.status === "Revision Requested"),
    [projects]
  );

  return (
    <WorkspaceShell role="production" pageTitle="Revisions Queue">
      {revisionOrders.length === 0 ? (
        <EmptyState
          theme="dark"
          title="No pending revisions"
          description="Client revision requests appear here automatically with timestamped notes."
          actionLabel="View All Studio Orders"
          actionHref="/studio/orders"
        />
      ) : (
        <div className="space-y-4">
          {revisionOrders.map((ord) => {
            const latestRev = ord.revisions[ord.revisions.length - 1];
            return (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-500/35 bg-[#111317] p-6 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono text-[#D6B98C]">
                      {ord.orderNumber}
                    </span>
                    <StatusBadge status={ord.status} theme="dark" />
                  </div>
                  <h2 className="text-base font-semibold text-[#F7F7F5]">
                    {ord.projectName} — {ord.businessName}
                  </h2>
                  {latestRev && (
                    <p className="text-sm text-orange-200">
                      {latestRev.timestampCode
                        ? `[${latestRev.timestampCode}] `
                        : ""}
                      {latestRev.feedback}
                    </p>
                  )}
                </div>

                <Button
                  href={`/studio/orders/${ord.id}`}
                  variant="primary-light"
                  size="sm"
                >
                  Upload Revised Cut
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </WorkspaceShell>
  );
}
