"use client";

import React, { useMemo } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function StudioCompletedPage() {
  const { projects } = useDemoStore();

  const completed = useMemo(
    () => projects.filter((p) => p.status === "Completed"),
    [projects]
  );

  return (
    <WorkspaceShell role="production" pageTitle="Completed Productions">
      <div className="space-y-4">
        {completed.map((ord) => (
          <div
            key={ord.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-4">
              <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-black">
                {ord.thumbnailUrl && (
                  <img
                    src={ord.thumbnailUrl}
                    alt={ord.projectName}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-[#D6B98C]">
                    {ord.orderNumber}
                  </span>
                  <StatusBadge status={ord.status} theme="dark" />
                </div>
                <h2 className="mt-1 text-base font-semibold text-[#F7F7F5]">
                  {ord.projectName}
                </h2>
                <p className="text-xs text-[#A1A5AC]">
                  {ord.businessName} · {ord.versions.length} version
                  {ord.versions.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <Button
              href={`/studio/orders/${ord.id}`}
              variant="secondary-dark"
              size="sm"
            >
              Inspect Delivery
            </Button>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  );
}
