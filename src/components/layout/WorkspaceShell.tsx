"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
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
  BarChart3,
  Receipt,
  CheckCircle2,
  Clapperboard,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { DemoRoleSwitcher } from "@/components/layout/DemoRoleSwitcher";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { DemoRole } from "@/types/platform";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const NAV_BY_ROLE: Record<DemoRole, NavItem[]> = {
  client: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard, matchExact: true },
    { label: "New Project", href: "/dashboard/new-project", icon: PlusCircle },
    { label: "My Projects", href: "/dashboard/projects", icon: FolderKanban },
    { label: "Downloads", href: "/dashboard/downloads", icon: Download },
    { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ],
  owner: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard, matchExact: true },
    { label: "Orders", href: "/admin/orders", icon: FolderKanban },
    { label: "Clients", href: "/admin/clients", icon: Users },
    { label: "Revenue", href: "/admin/revenue", icon: BarChart3 },
    { label: "Payments", href: "/admin/payments", icon: Receipt },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ],
  production: [
    { label: "Studio Desk", href: "/studio", icon: Clapperboard, matchExact: true },
    { label: "All Orders", href: "/studio/orders", icon: Video },
    { label: "Revisions", href: "/studio/revisions", icon: RefreshCw },
    { label: "Completed", href: "/studio/completed", icon: CheckCircle2 },
  ],
};

const ROLE_META: Record<
  DemoRole,
  { badge: string; userTitle: string; initials: string; darkCanvas: boolean }
> = {
  client: {
    badge: "Client Workspace",
    userTitle: "Alex Mercer",
    initials: "AM",
    darkCanvas: false,
  },
  owner: {
    badge: "Owner Admin",
    userTitle: "Studio Owner",
    initials: "SO",
    darkCanvas: false,
  },
  production: {
    badge: "Production Team",
    userTitle: "Lead Producer",
    initials: "PR",
    darkCanvas: true,
  },
};

export function WorkspaceShell({
  role,
  pageTitle,
  children,
}: {
  role: DemoRole;
  pageTitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { clientProfile } = useDemoStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = ROLE_META[role];
  const isDarkCanvas = meta.darkCanvas;
  const navItems = NAV_BY_ROLE[role];

  const initials =
    role === "client"
      ? clientProfile.fullName
          .split(" ")
          .map((p) => p[0])
          .join("")
          .slice(0, 2)
          .toUpperCase() || "AM"
      : meta.initials;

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
          className="rounded-lg p-1.5 text-[#A1A5AC] hover:bg-white/10 hover:text-white lg:hidden"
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
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#A1A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F7F7F5]"
        >
          <ExternalLink className="h-4 w-4" />
          <span>Public Website</span>
        </Link>
        <Link
          href="/login"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#A1A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F7F7F5]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex ${
        isDarkCanvas ? "bg-[#090A0C] text-[#F7F7F5]" : "bg-[#F7F7F5] text-[#111214]"
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/10 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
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

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Demo transparency bar */}
        <div
          className={`border-b px-4 py-1.5 text-[11px] sm:px-6 ${
            isDarkCanvas
              ? "border-white/10 bg-[#111317] text-[#A1A5AC]"
              : "border-black/10 bg-white text-zinc-600"
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>
              Interactive MVP Demo Environment — simulated client, studio, and owner state; demo roles do not provide real access control.
            </span>
          </div>
        </div>

        {/* Top Bar */}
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
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden ${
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

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden md:block">
              <DemoRoleSwitcher
                currentRole={role}
                theme={isDarkCanvas ? "dark" : "light"}
              />
            </div>
            <NotificationBell
              role={role}
              theme={isDarkCanvas ? "dark" : "light"}
            />
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                isDarkCanvas
                  ? "border border-white/15 bg-[#17191D] text-[#D6B98C]"
                  : "bg-[#111214] text-[#F7F7F5]"
              }`}
              title={role === "client" ? clientProfile.fullName : meta.userTitle}
            >
              {initials}
            </div>
          </div>
        </header>

        {/* Mobile Role Switcher */}
        <div
          className={`border-b px-4 py-2 md:hidden ${
            isDarkCanvas ? "border-white/10 bg-[#111317]" : "border-black/10 bg-white"
          }`}
        >
          <DemoRoleSwitcher
            currentRole={role}
            theme={isDarkCanvas ? "dark" : "light"}
          />
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
