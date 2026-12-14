import React from "react";
import type { PaymentStatus, ProjectStatus } from "@/types/platform";

const PROJECT_STATUS_STYLES: Record<ProjectStatus, { light: string; dark: string; dot: string }> = {
  Draft: {
    light: "bg-zinc-100 text-zinc-700 border-zinc-200",
    dark: "bg-white/[0.06] text-[#A1A5AC] border-white/10",
    dot: "bg-zinc-400",
  },
  Submitted: {
    light: "bg-sky-50 text-sky-800 border-sky-200",
    dark: "bg-sky-500/10 text-sky-300 border-sky-500/20",
    dot: "bg-sky-500",
  },
  "Awaiting Payment": {
    light: "bg-amber-50 text-amber-800 border-amber-200",
    dark: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    dot: "bg-amber-500",
  },
  "In Production": {
    light: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dark: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
    dot: "bg-indigo-500",
  },
  "Ready for Review": {
    light: "bg-[#FBF6EC] text-[#7B5D2E] border-[#D6B98C]/50",
    dark: "bg-[#D6B98C]/15 text-[#D6B98C] border-[#D6B98C]/35",
    dot: "bg-[#D6B98C]",
  },
  "Revision Requested": {
    light: "bg-orange-50 text-orange-800 border-orange-200",
    dark: "bg-orange-500/10 text-orange-300 border-orange-500/20",
    dot: "bg-orange-500",
  },
  Completed: {
    light: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dark: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    dot: "bg-emerald-500",
  },
};

export function StatusBadge({
  status,
  theme = "light",
}: {
  status: ProjectStatus;
  theme?: "light" | "dark";
}) {
  const s = PROJECT_STATUS_STYLES[status] || PROJECT_STATUS_STYLES.Draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
        theme === "dark" ? s.dark : s.light
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  theme = "light",
}: {
  status: PaymentStatus;
  theme?: "light" | "dark";
}) {
  const isPaid = status === "Paid (Demo)";
  const isPending = status === "Pending (Demo)";
  const style = isPaid
    ? theme === "dark"
      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
      : "bg-emerald-50 text-emerald-800 border-emerald-200"
    : isPending
    ? theme === "dark"
      ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
      : "bg-amber-50 text-amber-800 border-amber-200"
    : theme === "dark"
    ? "bg-white/[0.06] text-[#A1A5AC] border-white/10"
    : "bg-zinc-100 text-zinc-700 border-zinc-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}
