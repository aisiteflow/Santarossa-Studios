"use client";

import { ActivityTracker } from "./ActivityTracker";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  Clapperboard,
  Download,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  RefreshCw,
  Settings,
  Users,
  Video,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import type { ProfileRow, UserRole } from "@/types/database";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  client: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard, matchExact: true },
    { label: "New Order", href: "/dashboard/new-project", icon: PlusCircle },
    { label: "My Orders", href: "/dashboard/projects", icon: FolderKanban },
    { label: "Downloads", href: "/dashboard/downloads", icon: Download },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ],
  admin: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard, matchExact: true },
    { label: "Orders", href: "/admin/orders", icon: FolderKanban },
    { label: "Clients", href: "/admin/clients", icon: Users },
    { label: "Revisions", href: "/admin/revisions", icon: RefreshCw },
    { label: "Revenue", href: "/admin/revenue", icon: BarChart3 },
  ],
  producer: [
    { label: "Overview", href: "/producer", icon: LayoutDashboard, matchExact: true },
    { label: "Assigned Orders", href: "/producer/orders", icon: Clapperboard },
    { label: "Completed", href: "/producer/completed", icon: CheckCircle2 },
    { label: "My Earnings", href: "/producer/earnings", icon: BarChart3 },
    { label: "Client Analytics", href: "/producer/analytics", icon: Users },
  ],
  worker: [
    { label: "Assigned Orders", href: "/worker", icon: Clapperboard, matchExact: true },
    { label: "Completed Orders", href: "/worker/completed", icon: CheckCircle2 },
  ],
};

const ROLE_META: Record<UserRole, { badge: string; darkCanvas: boolean }> = {
  client: { badge: "Client Workspace", darkCanvas: false },
  admin: { badge: "Admin · Gino", darkCanvas: false },
  producer: { badge: "Producer · Waqas", darkCanvas: true },
  worker: { badge: "Production Worker", darkCanvas: true },
};

export function WorkspaceShell({
  role,
  profile,
  pageTitle,
  children,
}: {
  role: UserRole;
  profile: ProfileRow;
  pageTitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = ROLE_META[role];
  const isDarkCanvas = meta.darkCanvas;
  const navItems = NAV_BY_ROLE[role];

  const displayName = profile.full_name || profile.email || "Account";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const signOutRedirect = role === "client" ? "/login" : "/studio";

  const isNavActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#090A0C] text-[#F7F7F5]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link href="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo tone="light" variant="compact" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-[#A1A5AC] hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-5 pt-5 pb-2">
        <span className="inline-flex items-center rounded-full border border-[#D6B98C]/30 bg-[#D6B98C]/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#D6B98C]">
          {meta.badge}
        </span>
      </div>

      <nav aria-label={`${meta.badge} navigation`} className="flex-1 space-y-1 px-3 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-white/[0.09] text-[#F7F7F5]"
                  : "text-[#A1A5AC] hover:bg-white/[0.04] hover:text-[#F7F7F5]"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[#D6B98C]" : ""}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {role === "admin" && (
          <Link
            href="/producer"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#A1A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F7F7F5]"
          >
            <Video className="h-4 w-4" />
            <span>Producer Queue</span>
          </Link>
        )}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#A1A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F7F7F5]"
        >
          <ExternalLink className="h-4 w-4" />
          <span>Public Website</span>
        </Link>
        <form action={`/auth/signout?redirect=${encodeURIComponent(signOutRedirect)}`} method="post">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#A1A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F7F7F5] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex ${
        isDarkCanvas ? "bg-[#090A0C] text-[#F7F7F5]" : "bg-[#F7F7F5] text-[#111214]"
      }`}
    >
      <aside className="hidden w-64 shrink-0 border-r border-white/10 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-white/10">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b px-4 backdrop-blur-md sm:px-6 ${
            isDarkCanvas
              ? "border-white/10 bg-[#090A0C]/90"
              : "border-black/10 bg-[#F7F7F5]/90"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden cursor-pointer ${
                isDarkCanvas
                  ? "border-white/15 text-[#F7F7F5]"
                  : "border-black/10 bg-white text-[#111214]"
              }`}
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden text-xs sm:inline ${
                isDarkCanvas ? "text-[#A1A5AC]" : "text-zinc-600"
              }`}
            >
              {displayName}
            </span>
            <NotificationBell
              userId={profile.id}
              role={role}
              theme={isDarkCanvas ? "dark" : "light"}
            />
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                isDarkCanvas
                  ? "border border-white/15 bg-[#17191D] text-[#D6B98C]"
                  : "bg-[#111214] text-[#F7F7F5]"
              }`}
              title={displayName}
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <ActivityTracker />
          {children}
        </main>
      </div>
    </div>
  );
}
