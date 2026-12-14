"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import type { ProjectStatus } from "@/types/platform";

const FILTERS: ("All" | ProjectStatus)[] = [
  "All",
  "Submitted",
  "Awaiting Payment",
  "In Production",
  "Ready for Review",
  "Revision Requested",
  "Completed",
];

export function StudioOrdersList() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { projects, updateProjectStatus } = useDemoStore();
  const statusParam = (searchParams.get("status") as "All" | ProjectStatus) || "All";
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return projects
      .filter((p) => p.status !== "Draft")
      .filter((p) => (statusParam === "All" ? true : p.status === statusParam))
      .filter((p) =>
        query.trim()
          ? p.projectName.toLowerCase().includes(query.toLowerCase()) ||
            p.businessName.toLowerCase().includes(query.toLowerCase()) ||
            p.orderNumber.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [projects, statusParam, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5AC]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, client, project..."
            className="h-10 w-full rounded-full border border-white/12 bg-[#111317] pl-10 pr-4 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              router.push(
                st === "All"
                  ? "/studio/orders"
                  : `/studio/orders?status=${encodeURIComponent(st)}`,
                { scroll: false }
              );
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              statusParam === st
                ? "border-[#F7F7F5] bg-[#F7F7F5] text-[#090A0C]"
                : "border-white/12 bg-[#111317] text-[#A1A5AC] hover:text-white"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111317] p-10 text-center text-sm text-[#A1A5AC]">
            No orders match this status filter.
          </div>
        ) : (
          filtered.map((ord) => (
            <div
              key={ord.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono text-[#D6B98C]">
                    {ord.orderNumber}
                  </span>
                  <StatusBadge status={ord.status} theme="dark" />
                  {ord.revisions.length > 0 && (
                    <span className="text-xs text-orange-300">
                      · {ord.revisions.length} revision note
                      {ord.revisions.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-semibold text-[#F7F7F5]">
                  {ord.projectName}
                </h2>
                <p className="text-xs text-[#A1A5AC]">
                  {ord.businessName} · {ord.category} · {ord.durationSeconds}s ·{" "}
                  {ord.assets.length} asset{ord.assets.length === 1 ? "" : "s"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {ord.status === "Submitted" && (
                  <Button
                    type="button"
                    variant="champagne"
                    size="sm"
                    onClick={() => updateProjectStatus(ord.id, "In Production")}
                  >
                    Start Production
                  </Button>
                )}
                <Button
                  href={`/studio/orders/${ord.id}`}
                  variant="primary-light"
                  size="sm"
                >
                  View Project
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
