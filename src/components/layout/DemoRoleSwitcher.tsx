"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { DemoRole } from "@/types/platform";

interface DemoRoleSwitcherProps {
  currentRole: DemoRole;
  theme?: "light" | "dark";
}

const ROLE_TARGETS: { role: DemoRole; label: string; href: string }[] = [
  { role: "client", label: "Client", href: "/dashboard" },
  { role: "production", label: "Studio", href: "/studio" },
  { role: "owner", label: "Owner", href: "/admin" },
];

export function DemoRoleSwitcher({
  currentRole,
  theme = "light",
}: DemoRoleSwitcherProps) {
  const router = useRouter();
  const { setActiveRole, resetDemo } = useDemoStore();
  const isDark = theme === "dark";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className={`inline-flex items-center rounded-full border p-0.5 text-xs ${
          isDark
            ? "border-white/12 bg-white/[0.04]"
            : "border-black/10 bg-zinc-100"
        }`}
        title="Demo role switcher — simulated workspace switching without real access control"
      >
        <span
          className={`hidden px-2.5 text-[10px] font-medium uppercase tracking-wider sm:inline ${
            isDark ? "text-[#A1A5AC]" : "text-zinc-500"
          }`}
        >
          Demo Role
        </span>
        {ROLE_TARGETS.map((item) => {
          const active = currentRole === item.role;
          return (
            <button
              key={item.role}
              type="button"
              onClick={() => {
                setActiveRole(item.role);
                router.push(item.href);
              }}
              className={`rounded-full px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                active
                  ? isDark
                    ? "bg-[#F7F7F5] text-[#090A0C]"
                    : "bg-[#111214] text-white"
                  : isDark
                  ? "text-[#A1A5AC] hover:text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={resetDemo}
        title="Reset Demo Data"
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
          isDark
            ? "border-white/12 text-[#A1A5AC] hover:border-white/25 hover:text-white"
            : "border-black/10 text-zinc-600 hover:border-black/25 hover:text-zinc-900"
        }`}
      >
        <RotateCcw className="h-3 w-3" />
        <span className="hidden lg:inline">Reset Demo</span>
      </button>
    </div>
  );
}
