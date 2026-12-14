import React, { Suspense } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { StudioOrdersList } from "@/components/studio/StudioOrdersList";

export default function StudioOrdersPage() {
  return (
    <WorkspaceShell role="production" pageTitle="Production Orders">
      <Suspense
        fallback={
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl bg-[#111317]"
              />
            ))}
          </div>
        }
      >
        <StudioOrdersList />
      </Suspense>
    </WorkspaceShell>
  );
}
