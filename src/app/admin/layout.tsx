import type { Metadata } from "next";
import React from "react";
import { requireRole } from "@/lib/supabase/auth-server";
import { WorkspaceProfileProvider } from "@/context/ProfileContext";

export const metadata: Metadata = {
  title: "Admin Workspace · Gino",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["admin"], "/studio");

  return (
    <WorkspaceProfileProvider profile={profile}>
      {children}
    </WorkspaceProfileProvider>
  );
}
