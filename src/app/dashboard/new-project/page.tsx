"use client";

import React, { Suspense } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { NewProjectWizard } from "@/components/dashboard/NewProjectWizard";
import { useWorkspaceProfile } from "@/context/ProfileContext";

export default function NewProjectPage() {
  const profile = useWorkspaceProfile();

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle="New Order">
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
