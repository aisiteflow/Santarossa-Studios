import React from "react";
import { requireRole } from "@/lib/supabase/auth-server";
import { WorkspaceProfileProvider } from "@/context/ProfileContext";

export default async function WorkerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["worker", "producer", "admin"], "/studio");
  return <WorkspaceProfileProvider profile={profile}>{children}</WorkspaceProfileProvider>;
}
