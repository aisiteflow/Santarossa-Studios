import React from "react";
import {
  CUSTOMER_TIER_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  REVISION_STATUS_LABELS,
  type CustomerTier,
  type OrderStatus,
  type PaymentStatus,
  type RevisionStatus,
} from "@/types/database";

const ORDER_STYLES: Record<
  OrderStatus,
  { light: string; dark: string; dot: string }
> = {
  submitted: {
    light: "bg-sky-50 text-sky-800 border-sky-200",
    dark: "bg-sky-500/10 text-sky-300 border-sky-500/20",
    dot: "bg-sky-500",
  },
  in_production: {
    light: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dark: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
    dot: "bg-indigo-500",
  },
  ready_for_review: {
    light: "bg-[#FBF6EC] text-[#7B5D2E] border-[#D6B98C]/50",
    dark: "bg-[#D6B98C]/15 text-[#D6B98C] border-[#D6B98C]/35",
    dot: "bg-[#D6B98C]",
  },
  revision_requested: {
    light: "bg-orange-50 text-orange-800 border-orange-200",
    dark: "bg-orange-500/10 text-orange-300 border-orange-500/20",
    dot: "bg-orange-500",
  },
  completed: {
    light: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dark: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    dot: "bg-emerald-500",
  },
  cancelled: {
    light: "bg-zinc-100 text-zinc-700 border-zinc-200",
    dark: "bg-white/[0.06] text-[#A1A5AC] border-white/10",
    dot: "bg-zinc-400",
  },
};

export function OrderStatusBadge({
  status,
  theme = "light",
}: {
  status: OrderStatus;
  theme?: "light" | "dark";
}) {
  const s = ORDER_STYLES[status] || ORDER_STYLES.submitted;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
        theme === "dark" ? s.dark : s.light
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {ORDER_STATUS_LABELS[status]}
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
  const paid = status === "paid" || status === "monthly_plan";
  const pending = status === "pending";
  const refunded = status === "refunded";
  const style = paid
    ? theme === "dark"
      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
      : "bg-emerald-50 text-emerald-800 border-emerald-200"
    : pending
    ? theme === "dark"
      ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
      : "bg-amber-50 text-amber-800 border-amber-200"
    : refunded
    ? theme === "dark"
      ? "bg-red-500/10 text-red-300 border-red-500/20"
      : "bg-red-50 text-red-800 border-red-200"
    : theme === "dark"
    ? "bg-white/[0.06] text-[#A1A5AC] border-white/10"
    : "bg-zinc-100 text-zinc-700 border-zinc-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}

export function CustomerTierBadge({
  tier,
  theme = "light",
}: {
  tier: CustomerTier;
  theme?: "light" | "dark";
}) {
  const style =
    tier === "monthly"
      ? theme === "dark"
        ? "bg-[#D6B98C]/15 text-[#D6B98C] border-[#D6B98C]/35"
        : "bg-[#FBF6EC] text-[#7B5D2E] border-[#D6B98C]/50"
      : tier === "paid"
      ? theme === "dark"
        ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
        : "bg-emerald-50 text-emerald-800 border-emerald-200"
      : theme === "dark"
      ? "bg-white/[0.06] text-[#A1A5AC] border-white/10"
      : "bg-zinc-100 text-zinc-700 border-zinc-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {CUSTOMER_TIER_LABELS[tier]}
    </span>
  );
}

export function RevisionStatusBadge({ status }: { status: RevisionStatus }) {
  const style =
    status === "resolved"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : status === "in_progress"
      ? "bg-indigo-50 text-indigo-800 border-indigo-200"
      : "bg-orange-50 text-orange-800 border-orange-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {REVISION_STATUS_LABELS[status]}
    </span>
  );
}
