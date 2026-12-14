"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";
import type { ProjectStatus } from "@/types/platform";

const STATUS_FILTERS: ("All" | ProjectStatus)[] = [
  "All",
  "Draft",
  "Submitted",
  "Awaiting Payment",
  "In Production",
  "Ready for Review",
  "Revision Requested",
  "Completed",
];

export default function ClientProjectsPage() {
  const { projects, clientProfile, updateDraftAndSubmit } = useDemoStore();
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [query, setQuery] = useState("");

  const clientProjects = useMemo(() => {
    return projects
      .filter((p) => p.clientId === clientProfile.id)
      .filter((p) => (statusFilter === "All" ? true : p.status === statusFilter))
      .filter((p) =>
        query.trim()
          ? p.projectName.toLowerCase().includes(query.toLowerCase()) ||
            p.orderNumber.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [projects, clientProfile.id, statusFilter, query]);

  return (
    <WorkspaceShell role="client" pageTitle="My Projects">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or order IDs..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214] focus:border-[#111214] focus:outline-none"
            />
          </div>
          <Button href="/dashboard/new-project" variant="primary-dark">
            <Plus className="h-4 w-4" />
            New Video Project
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? "border-[#111214] bg-[#111214] text-white"
                  : "border-black/10 bg-white text-zinc-600 hover:border-black/25"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {clientProjects.length === 0 ? (
          <EmptyState
            title="No matching projects"
            description="Adjust your status filter or start a new video brief."
            actionLabel="New Video Project"
            actionHref="/dashboard/new-project"
          />
        ) : (
          <div className="space-y-3">
            {clientProjects.map((proj) => (
              <div
                key={proj.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[#111317]">
                    {proj.thumbnailUrl && (
                      <img
                        src={proj.thumbnailUrl}
                        alt={proj.projectName}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#111214]">
                        {proj.projectName}
                      </h2>
                      {proj.isDemoSample && (
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                          Demo Sample
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {proj.orderNumber} · {proj.category} · {proj.durationSeconds}s · $
                      {proj.priceUsd} USD
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={proj.status} theme="light" />
                  {proj.status === "Draft" && (
                    <Button
                      type="button"
                      variant="champagne"
                      size="sm"
                      onClick={() => updateDraftAndSubmit(proj.id)}
                    >
                      Submit Demo Draft
                    </Button>
                  )}
                  <Button
                    href={`/dashboard/projects/${proj.id}`}
                    variant="secondary-light"
                    size="sm"
                  >
                    View Project
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
