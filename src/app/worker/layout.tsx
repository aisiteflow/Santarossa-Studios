import type { Metadata } from "next";
import React from "react";
import { requireRole } from "@/lib/supabase/auth-server";
import { WorkspaceProfileProvider } from "@/context/ProfileContext";

export const metadata: Metadata = {
  title: "Worker Queue",
  robots: { index: false, follow: false },
};

export default async function WorkerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["worker", "producer", "admin"], "/studio");
  return <WorkspaceProfileProvider profile={profile}>{children}</WorkspaceProfileProvider>;
}
