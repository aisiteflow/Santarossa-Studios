"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Film,
  Paperclip,
  RefreshCw,
} from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ProgressTimeline } from "@/components/dashboard/ProgressTimeline";
import { ProjectMessages } from "@/components/dashboard/ProjectMessages";
import { ReviewVideoPlayer } from "@/components/media/ReviewVideoPlayer";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDemoStore } from "@/context/DemoStoreContext";
import { ordersService } from "@/services/orders.service";
import {
  formatFileSize,
  getSessionFileUrl,
  registerSessionFile,
} from "@/services/storage.service";

export default function ClientProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    projects,
    approveProjectVideo,
    submitRevisionRequest,
    pushToast,
  } = useDemoStore();

  const project = useMemo(
    () => projects.find((p) => p.id === params.id),
    [projects, params.id]
  );

  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [timestampCode, setTimestampCode] = useState("");
  const [refFileName, setRefFileName] = useState<string | undefined>();
  const [refFileKey, setRefFileKey] = useState<string | undefined>();

  if (!project) {
    return (
      <WorkspaceShell role="client" pageTitle="Project Not Found">
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
          <p className="text-base font-semibold text-[#111214]">
            Project not found in current demo state.
          </p>
          <div className="mt-4">
            <Button href="/dashboard/projects" variant="primary-dark">
              Back to My Projects
            </Button>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const activeVersion =
    project.versions.find((v) => v.id === selectedVersionId) ||
    project.versions[project.versions.length - 1];

  const activeVideoSrc = activeVersion
    ? activeVersion.staticVideoUrl || getSessionFileUrl(activeVersion.sessionKey)
    : undefined;

  const canDownload = ordersService.canDownloadFinal(project) && Boolean(activeVideoSrc);

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    submitRevisionRequest({
      projectId: project.id,
      feedback: feedback.trim(),
      timestampCode: timestampCode.trim() || undefined,
      attachmentName: refFileName,
      attachmentSessionKey: refFileKey,
    });
    setFeedback("");
    setTimestampCode("");
    setRefFileName(undefined);
    setRefFileKey(undefined);
    setRevisionOpen(false);
  };

  return (
    <WorkspaceShell role="client" pageTitle={project.projectName}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-[#111214]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Projects
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-zinc-500">
              {project.orderNumber}
            </span>
            <StatusBadge status={project.status} theme="light" />
          </div>
        </div>

        {/* 5-Stage Progress Timeline */}
        <ProgressTimeline status={project.status} />

        {/* Video Review & Delivery Panel */}
        {project.versions.length > 0 && (
          <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-[#111214]">
                  {project.status === "Completed"
                    ? "Final Delivery & Versions"
                    : "Video Review"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {activeVersion?.notes}
                </p>
              </div>

              {/* Version switcher */}
              <div className="flex flex-wrap gap-2">
                {project.versions.map((ver) => {
                  const active = ver.id === activeVersion?.id;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedVersionId(ver.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#111214] bg-[#111214] text-white"
                          : "border-black/10 bg-[#F7F7F5] text-zinc-700 hover:border-black/30"
                      }`}
                    >
                      {ver.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <ReviewVideoPlayer
                  src={activeVideoSrc}
                  poster={activeVersion?.posterUrl || project.thumbnailUrl}
                  title={`${project.projectName} — ${activeVersion?.label}`}
                  onCaptureTimestamp={(ts) => {
                    setTimestampCode(ts);
                    setRevisionOpen(true);
                  }}
                />
              </div>

              <div className="flex flex-col justify-between gap-6 lg:col-span-6">
                <div className="space-y-4">
                  <div className="rounded-xl border border-black/10 bg-[#F7F7F5] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Current Cut Details
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-[#111214]">
                      {activeVersion?.label} · {activeVersion?.fileName || "Preview MP4"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Uploaded{" "}
                      {activeVersion
                        ? new Date(activeVersion.createdAt).toLocaleString()
                        : ""}
                    </p>
                  </div>

                  {/* Actions for Ready for Review */}
                  {project.status === "Ready for Review" && (
                    <div className="space-y-3 rounded-xl border border-[#D6B98C]/60 bg-[#FBF6EC] p-5">
                      <p className="text-sm font-semibold text-[#111214]">
                        Ready for your feedback
                      </p>
                      <p className="text-xs leading-relaxed text-zinc-700">
                        Watch the preview cut. Approve to unlock your final download, or request changes with specific notes.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <Button
                          type="button"
                          variant="primary-dark"
                          onClick={() => approveProjectVideo(project.id)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve Video
                        </Button>
                        <Button
                          type="button"
                          variant="secondary-light"
                          onClick={() => setRevisionOpen((v) => !v)}
                        >
                          <RefreshCw className="h-4 w-4" />
                          Request Changes
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Approved Final Download */}
                  {project.status === "Completed" && (
                    <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
                      <p className="text-sm font-semibold text-emerald-950">
                        Approved & Finalized
                      </p>
                      {canDownload && activeVideoSrc ? (
                        <a
                          href={activeVideoSrc}
                          download={
                            activeVersion?.fileName ||
                            `${project.projectName.replace(/\s+/g, "-")}.mp4`
                          }
                          onClick={() =>
                            pushToast({
                              title: "Downloading final video",
                              variant: "success",
                            })
                          }
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#111214] px-6 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          <Download className="h-4 w-4" />
                          Download Final Video
                        </a>
                      ) : (
                        <p className="text-xs text-emerald-900">
                          No local or static final file is attached to this session after refresh. Re-select a video in Studio Demo to download.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Revision Request Form */}
                  {revisionOpen && (
                    <form
                      onSubmit={handleRevisionSubmit}
                      className="space-y-3 rounded-xl border border-black/15 bg-white p-4 shadow-sm"
                    >
                      <h3 className="text-sm font-semibold text-[#111214]">
                        Request Changes
                      </h3>
                      <div>
                        <label
                          htmlFor="rev-ts"
                          className="block text-xs font-medium text-zinc-600"
                        >
                          Video timestamp (optional)
                        </label>
                        <input
                          id="rev-ts"
                          type="text"
                          value={timestampCode}
                          onChange={(e) => setTimestampCode(e.target.value)}
                          placeholder="e.g., 00:12"
                          className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="rev-feedback"
                          className="block text-xs font-medium text-zinc-600"
                        >
                          What would you like adjusted?
                        </label>
                        <textarea
                          id="rev-feedback"
                          rows={3}
                          required
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          placeholder="At 00:12, please change the text and make the music softer."
                          className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-600 hover:text-[#111214]">
                          <Paperclip className="h-3.5 w-3.5" />
                          <span>
                            {refFileName ? refFileName : "Attach reference (optional)"}
                          </span>
                          <input
                            type="file"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              setRefFileName(f.name);
                              setRefFileKey(registerSessionFile(f));
                            }}
                          />
                        </label>
                        <Button type="submit" variant="primary-dark" size="sm">
                          Submit Revision Request
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Revision History */}
                  {project.revisions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Revision History
                      </p>
                      {project.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-xl border border-black/10 bg-[#F7F7F5] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#111214]">
                              {rev.timestampCode
                                ? `At ${rev.timestampCode}`
                                : "General feedback"}
                            </span>
                            <span className="text-[11px] text-zinc-500">{rev.status}</span>
                          </div>
                          <p className="mt-1 text-zinc-700">{rev.feedback}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Two-column Brief + Assets & Messaging */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            {/* Project Overview & Creative Brief */}
            <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-[#111214]">
                  Creative Brief & Overview
                </h2>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-zinc-500">Category</dt>
                  <dd className="mt-0.5 font-medium text-[#111214]">
                    {project.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Duration & Price</dt>
                  <dd className="mt-0.5 font-medium text-[#111214]">
                    {project.durationSeconds}s · ${project.priceUsd} USD
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Format</dt>
                  <dd className="mt-0.5 font-medium text-[#111214]">
                    {project.format}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Style / Audio</dt>
                  <dd className="mt-0.5 font-medium text-[#111214]">
                    {project.creativeStyle} · {project.musicOption}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-black/10 pt-4 text-xs">
                <p className="font-medium text-zinc-500">Creative Idea</p>
                <p className="mt-1 leading-relaxed text-[#111214]">
                  {project.ideaDescription}
                </p>
                {project.storylineOrScript && (
                  <>
                    <p className="mt-3 font-medium text-zinc-500">Storyline / Script</p>
                    <p className="mt-1 leading-relaxed text-[#111214]">
                      {project.storylineOrScript}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Uploaded Assets */}
            <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-[#111214]">
                  Selected Materials ({project.assets.length})
                </h2>
              </div>

              {project.assets.length === 0 && !project.referenceLink ? (
                <p className="mt-3 text-xs text-zinc-500">
                  No local files attached — submitted with creative direction.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {project.assets.map((asset) => {
                    const url =
                      getSessionFileUrl(asset.sessionKey) || asset.staticPreviewUrl;
                    return (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {url && asset.mimeType.startsWith("image/") && (
                            <img
                              src={url}
                              alt={asset.name}
                              className="h-9 w-9 shrink-0 rounded object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#111214]">
                              {asset.name}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {asset.category} · {formatFileSize(asset.sizeBytes)}
                              {!url ? " · Local session preview unavailable after refresh" : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {project.referenceLink && (
                    <p className="text-xs text-zinc-600">
                      Reference link:{" "}
                      <span className="font-medium text-[#111214]">
                        {project.referenceLink}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <ProjectMessages
              projectId={project.id}
              messages={project.messages}
              role="client"
              theme="light"
            />
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
