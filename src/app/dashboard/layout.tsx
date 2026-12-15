import type { Metadata } from "next";
import React from "react";
import { requireRole } from "@/lib/supabase/auth-server";
import { WorkspaceProfileProvider } from "@/context/ProfileContext";

export const metadata: Metadata = {
  title: "Client Workspace",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["client", "admin", "producer"], "/login");

  return (
    <WorkspaceProfileProvider profile={profile}>
      {children}
    </WorkspaceProfileProvider>
  );
}
