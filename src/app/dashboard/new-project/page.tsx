import React, { Suspense } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { NewProjectWizard } from "@/components/dashboard/NewProjectWizard";

export default function NewProjectPage() {
  return (
    <WorkspaceShell role="client" pageTitle="New Video Project">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="h-16 animate-pulse rounded-2xl bg-white" />
            <div className="h-96 animate-pulse rounded-2xl bg-white" />
          </div>
        }
      >
        <NewProjectWizard />
      </Suspense>
    </WorkspaceShell>
  );
}
