"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Plus, Eye, EyeOff } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";

export default function ClientDashboardOverviewPage() {
  const {
    projects,
    clientProfile,
    emptyClientPreview,
    setEmptyClientPreview,
  } = useDemoStore();

  const clientProjects = useMemo(() => {
    if (emptyClientPreview) return [];
    return projects.filter((p) => p.clientId === clientProfile.id);
  }, [projects, clientProfile.id, emptyClientPreview]);

  const activeCount = clientProjects.filter(
    (p) => !["Completed", "Draft"].includes(p.status)
  ).length;
  const reviewCount = clientProjects.filter(
    (p) => p.status === "Ready for Review"
  ).length;
  const completedCount = clientProjects.filter(
    (p) => p.status === "Completed"
  ).length;

  const firstName = clientProfile.fullName.split(" ")[0] || "Alex";

  return (
    <WorkspaceShell role="client" pageTitle="Overview">
      <div className="space-y-8">
        {/* Header row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
              Welcome back, {firstName}.
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Manage your video projects, review cuts, and download finished ads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEmptyClientPreview(!emptyClientPreview)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              {emptyClientPreview ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Restore Sample Projects
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Preview Empty State
                </>
              )}
            </button>
            <Button href="/dashboard/new-project" variant="primary-dark">
              <Plus className="h-4 w-4" />
              New Video Project
            </Button>
          </div>
        </div>

        {/* Summary indicators */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Active Projects", value: activeCount },
            { label: "Awaiting Review", value: reviewCount, highlight: reviewCount > 0 },
            { label: "Completed Videos", value: completedCount },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-5 ${
                stat.highlight
                  ? "border-[#D6B98C]/60 bg-[#FBF6EC]"
                  : "border-black/10 bg-white"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {stat.label}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#111214]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Projects list or Empty State */}
        {clientProjects.length === 0 ? (
          <EmptyState
            title="Your first video starts here."
            description="Share your photos, products, or creative idea in a quick four-step brief. Our studio team handles everything from pacing to final export."
            actionLabel="Create Your First Project"
            actionHref="/dashboard/new-project"
          />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111214]">
                Recent Projects
              </h3>
              <Link
                href="/dashboard/projects"
                className="text-xs font-medium text-zinc-600 hover:text-[#111214]"
              >
                View all projects →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {clientProjects.slice(0, 6).map((proj) => (
                <div
                  key={proj.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-md"
                >
                  <div className="relative h-44 w-full bg-[#111317]">
                    {proj.thumbnailUrl && (
                      <img
                        src={proj.thumbnailUrl}
                        alt={proj.projectName}
                        className="h-full w-full object-cover opacity-90"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                    <div className="absolute left-3 top-3 flex items-center gap-2">
                      <span className="rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                        {proj.durationSeconds}s
                      </span>
                      {proj.isDemoSample && (
                        <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#111214]">
                          Demo Sample
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-semibold text-[#111214]">
                          {proj.projectName}
                        </h4>
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        {proj.orderNumber} ·{" "}
                        {new Date(proj.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                      <div className="mt-3">
                        <StatusBadge status={proj.status} theme="light" />
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-black/5">
                      <Button
                        href={`/dashboard/projects/${proj.id}`}
                        variant="secondary-light"
                        size="sm"
                        fullWidth
                      >
                        View Project
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
