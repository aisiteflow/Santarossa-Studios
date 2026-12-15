"use client";

import React, { createContext, useContext } from "react";
import type { ProfileRow } from "@/types/database";

const ProfileContext = createContext<ProfileRow | null>(null);

export function WorkspaceProfileProvider({
  profile,
  children,
}: {
  profile: ProfileRow;
  children: React.ReactNode;
}) {
  return (
    <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>
  );
}

export function useWorkspaceProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error("useWorkspaceProfile must be used inside WorkspaceProfileProvider");
  }
  return ctx;
}
