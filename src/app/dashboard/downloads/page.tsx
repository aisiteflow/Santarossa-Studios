"use client";

import React, { useMemo, useState } from "react";
import { Download, Play, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ReviewVideoPlayer } from "@/components/media/ReviewVideoPlayer";
import { useDemoStore } from "@/context/DemoStoreContext";
import { getSessionFileUrl } from "@/services/storage.service";
import type { Project } from "@/types/platform";

export default function ClientDownloadsPage() {
  const { projects, clientProfile, pushToast } = useDemoStore();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [previewProject, setPreviewProject] = useState<Project | null>(null);

  const completed = useMemo(() => {
    return projects
      .filter((p) => p.clientId === clientProfile.id && p.status === "Completed")
      .filter((p) => (categoryFilter === "All" ? true : p.category === categoryFilter))
      .filter((p) =>
        query.trim()
          ? p.projectName.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [projects, clientProfile.id, categoryFilter, query]);

  const categories = [
    "All",
    ...Array.from(
      new Set(
        projects
          .filter((p) => p.clientId === clientProfile.id && p.status === "Completed")
          .map((p) => p.category)
      )
    ),
  ];

  const getFinalUrl = (proj: Project) => {
    const finalVer =
      [...proj.versions].reverse().find((v) => v.isFinal) ||
      proj.versions[proj.versions.length - 1];
    if (!finalVer) return undefined;
    return finalVer.staticVideoUrl || getSessionFileUrl(finalVer.sessionKey);
  };

  return (
    <WorkspaceShell role="client" pageTitle="Downloads">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search completed videos..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  categoryFilter === cat
                    ? "border-[#111214] bg-[#111214] text-white"
                    : "border-black/10 bg-white text-zinc-600"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {completed.length === 0 ? (
          <EmptyState
            title="No completed downloads yet"
            description="Once you approve a video preview, your final export will appear here ready to download."
            actionLabel="View My Projects"
            actionHref="/dashboard/projects"
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {completed.map((proj) => {
              const videoUrl = getFinalUrl(proj);
              const poster =
                proj.versions[proj.versions.length - 1]?.posterUrl ||
                proj.thumbnailUrl;
              return (
                <div
                  key={proj.id}
                  className="overflow-hidden rounded-2xl border border-black/10 bg-white"
                >
                  <div className="relative aspect-[9/16] max-h-72 w-full bg-[#111317]">
                    {poster && (
                      <img
                        src={poster}
                        alt={proj.projectName}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewProject(proj)}
                      aria-label={`Preview ${proj.projectName}`}
                      className="absolute inset-0 flex items-center justify-center bg-black/35 text-white transition-colors hover:bg-black/45 cursor-pointer"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#111214]">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </button>
                  </div>

                  <div className="p-5">
                    <h2 className="text-base font-semibold text-[#111214]">
                      {proj.projectName}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      {proj.durationSeconds}s · {proj.format} · Completed{" "}
                      {proj.completedAt
                        ? new Date(proj.completedAt).toLocaleDateString()
                        : ""}
                    </p>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewProject(proj)}
                        className="flex-1 rounded-full border border-black/15 px-3 py-2 text-xs font-medium text-[#111214] hover:bg-zinc-100 cursor-pointer"
                      >
                        Preview
                      </button>
                      {videoUrl ? (
                        <a
                          href={videoUrl}
                          download={`${proj.projectName.replace(/\s+/g, "-")}-Final.mp4`}
                          onClick={() =>
                            pushToast({ title: "Downloading final video", variant: "success" })
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111214] px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      ) : (
                        <span className="flex-1 text-center text-[11px] text-zinc-400">
                          File unavailable
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(previewProject)}
        onClose={() => setPreviewProject(null)}
        title={previewProject?.projectName}
        subtitle={
          previewProject
            ? `${previewProject.durationSeconds}s · ${previewProject.format}`
            : undefined
        }
        theme="dark"
      >
        {previewProject && (
          <ReviewVideoPlayer
            src={getFinalUrl(previewProject)}
            poster={previewProject.thumbnailUrl}
            title={previewProject.projectName}
          />
        )}
      </Modal>
    </WorkspaceShell>
  );
}
