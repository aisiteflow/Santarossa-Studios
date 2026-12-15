"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clapperboard, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  ORDER_SOURCE_LABELS,
  ORDER_STATUS_LABELS,
  PRODUCER_FALLBACK_RATES,
  type OrderRow,
  type OrderSource,
  type OrderStatus,
} from "@/types/database";

type QueueFilter =
  | "active"
  | "submitted"
  | "in_production"
  | "ready_for_review"
  | "revision_requested";

export default function ProducerAssignedOrdersPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<QueueFilter>("active");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    let dbQuery = supabase
      .from("orders")
      .select(
        "id, order_number, client_id, assigned_producer_id, assigned_worker_id, project_name, business_name, category, package_id, duration_seconds, format, request_additional_formats, language, idea_description, no_script_need_creation, storyline_or_script, creative_style, music_option, voiceover_option, call_to_action, special_instructions, reference_link, status, payment_status, order_source, revisions_used, created_at, updated_at, completed_at"
      )
      .neq("status", "cancelled")
      .order("updated_at", { ascending: false });

    if (profile.role === "producer") {
      dbQuery = dbQuery.eq("assigned_producer_id", profile.id);
    }

    dbQuery.then(({ data }: { data: unknown }) => {
      if (active) {
        setOrders((data as OrderRow[]) || []);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [profile.id, profile.role]);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "completed"),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeOrders
      .filter((o) => (filter === "active" ? true : o.status === filter))
      .filter((o) =>
        q
          ? o.order_number.toLowerCase().includes(q) ||
            o.project_name.toLowerCase().includes(q) ||
            o.business_name.toLowerCase().includes(q) ||
            o.category.toLowerCase().includes(q)
          : true
      );
  }, [activeOrders, filter, query]);

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="Assigned Orders">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Production Desk
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5]">
              Assigned Production Queue
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5AC]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order, project, brand..."
              className="h-10 w-full rounded-full border border-white/10 bg-[#111317] pl-10 pr-4 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/70 focus:border-[#D6B98C] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["active", "All Active"],
              ["submitted", "Submitted"],
              ["in_production", "In Production"],
              ["ready_for_review", "Awaiting Client"],
              ["revision_requested", "Revisions"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === key
                  ? "bg-[#F7F7F5] text-[#090A0C]"
                  : "border border-white/10 bg-[#111317] text-[#A1A5AC] hover:text-[#F7F7F5]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <Skeleton dark className="h-56 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={<Clapperboard className="h-5 w-5" />}
            title="No matching orders in queue"
            description="Orders assigned by admin will appear here once queued for production."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => {
              const source: OrderSource = ord.order_source || "client";
              const producerPayout =
                PRODUCER_FALLBACK_RATES[source]?.[ord.duration_seconds] ?? 0;

              return (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#D6B98C]">
                        {ord.order_number}
                      </span>
                      <OrderStatusBadge status={ord.status as OrderStatus} theme="dark" />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          source === "gino_personal"
                            ? "border border-[#D6B98C]/40 bg-[#D6B98C]/10 text-[#D6B98C]"
                            : "border border-white/10 bg-white/5 text-[#A1A5AC]"
                        }`}
                      >
                        {ORDER_SOURCE_LABELS[source]}
                      </span>
                      {ord.assigned_worker_id && (
                        <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                          Delegated to Worker
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-[#F7F7F5]">
                      {ord.project_name}
                    </h2>
                    <p className="text-xs text-[#A1A5AC]">
                      {ord.business_name} · {ord.category} · {ord.duration_seconds}s · {ord.format} ·{" "}
                      <span className="text-[#F7F7F5]">
                        Rate ${producerPayout}
                      </span>{" "}
                      · Updated {formatShortDate(ord.updated_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="hidden text-xs text-[#A1A5AC] sm:inline">
                      {ORDER_STATUS_LABELS[ord.status]}
                    </span>
                    <Button
                      href={`/producer/orders/${ord.id}`}
                      variant="primary-light"
                      size="sm"
                    >
                      Open Order Desk
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
