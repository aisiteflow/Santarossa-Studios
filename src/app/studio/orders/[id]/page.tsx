"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  Film,
  Lock,
  Upload,
} from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ProjectMessages } from "@/components/dashboard/ProjectMessages";
import { ReviewVideoPlayer } from "@/components/media/ReviewVideoPlayer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PORTFOLIO_ITEMS } from "@/config/media";
import { useDemoStore } from "@/context/DemoStoreContext";
import {
  formatFileSize,
  getSessionFileUrl,
  registerSessionFile,
} from "@/services/storage.service";
import type { ProjectAsset, ProjectStatus } from "@/types/platform";

export default function StudioOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    projects,
    updateProjectStatus,
    submitVideoVersion,
    addInternalNote,
    pushToast,
  } = useDemoStore();

  const project = useMemo(
    () => projects.find((p) => p.id === params.id),
    [projects, params.id]
  );

  // Delivery picker state
  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    PORTFOLIO_ITEMS[1].id
  );
  const [localFileName, setLocalFileName] = useState<string | undefined>();
  const [localSessionKey, setLocalSessionKey] = useState<string | undefined>();
  const [versionNotes, setVersionNotes] = useState("");
  const [internalNoteText, setInternalNoteText] = useState("");
  const [previewAsset, setPreviewAsset] = useState<ProjectAsset | null>(null);

  if (!project) {
    return (
      <WorkspaceShell role="production" pageTitle="Order Not Found">
        <div className="rounded-2xl border border-white/10 bg-[#111317] p-8 text-center">
          <p className="text-sm text-[#A1A5AC]">Order not found in current demo state.</p>
          <div className="mt-4">
            <Button href="/studio/orders" variant="primary-light">
              Back to Production Orders
            </Button>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const chosenSample =
    PORTFOLIO_ITEMS.find((i) => i.id === selectedSampleId) || PORTFOLIO_ITEMS[1];

  const latestVersion = project.versions[project.versions.length - 1];
  const latestVideoSrc = latestVersion
    ? latestVersion.staticVideoUrl || getSessionFileUrl(latestVersion.sessionKey)
    : undefined;

  const handleDeliverCut = (markCompleted: boolean) => {
    submitVideoVersion({
      projectId: project.id,
      notes:
        versionNotes.trim() ||
        (markCompleted
          ? "Final master video delivered."
          : `Preview cut ${project.versions.length + 1} ready for client review.`),
      staticVideoUrl: localSessionKey ? undefined : chosenSample.videoSrc,
      sessionKey: localSessionKey,
      posterUrl: localSessionKey ? project.thumbnailUrl : chosenSample.posterSrc,
      fileName:
        localFileName ||
        `${project.projectName.replace(/\s+/g, "-")}-v${
          project.versions.length + 1
        }.mp4`,
      markCompleted,
    });
    setVersionNotes("");
    setLocalFileName(undefined);
    setLocalSessionKey(undefined);
  };

  return (
    <WorkspaceShell
      role="production"
      pageTitle={`${project.orderNumber} — ${project.projectName}`}
    >
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/studio/orders"
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A5AC] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Studio Queue
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={project.status} theme="dark" />
            {project.status !== "In Production" &&
              project.status !== "Completed" && (
                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  onClick={() => updateProjectStatus(project.id, "In Production")}
                >
                  Start Production
                </Button>
              )}

            <select
              aria-label="Update production status"
              value={project.status}
              onChange={(e) =>
                updateProjectStatus(project.id, e.target.value as ProjectStatus)
              }
              className="h-9 rounded-full border border-white/15 bg-[#111317] px-3.5 text-xs font-medium text-[#F7F7F5]"
            >
              {(
                [
                  "Submitted",
                  "Awaiting Payment",
                  "In Production",
                  "Ready for Review",
                  "Revision Requested",
                  "Completed",
                ] as ProjectStatus[]
              ).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Revision Requests Banner if active */}
        {project.revisions.length > 0 && (
          <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-5">
            <h2 className="text-sm font-semibold text-orange-200">
              Client Revision Feedback ({project.revisions.length})
            </h2>
            <div className="mt-3 space-y-2">
              {project.revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-white/10 bg-[#090A0C]/70 px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between text-[#D6B98C]">
                    <span>
                      {rev.timestampCode
                        ? `Timestamp ${rev.timestampCode}`
                        : "General Note"}
                    </span>
                    <span className="text-[#A1A5AC]">{rev.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#F7F7F5]">{rev.feedback}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Full Creative Brief & Assets */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <h2 className="text-sm font-semibold text-[#F7F7F5]">
                Production Brief
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#A1A5AC]">Client Business</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {project.businessName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Category & Duration</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {project.category} · {project.durationSeconds}s
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Format & Language</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {project.format} · {project.language}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Style / Music / Voice</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {project.creativeStyle} · {project.musicOption} ·{" "}
                    {project.voiceoverOption}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
                <div>
                  <p className="text-[#A1A5AC]">Creative Idea</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#F7F7F5]">
                    {project.ideaDescription}
                  </p>
                </div>
                {project.storylineOrScript && (
                  <div>
                    <p className="text-[#A1A5AC]">Storyline / Script</p>
                    <p className="mt-1 leading-relaxed text-[#F7F7F5]">
                      {project.storylineOrScript}
                    </p>
                  </div>
                )}
                {project.noScriptNeedCreation && (
                  <p className="text-[#D6B98C]">
                    Client requested studio script creation.
                  </p>
                )}
                {project.keySellingPoints && (
                  <div>
                    <p className="text-[#A1A5AC]">Key Selling Points</p>
                    <p className="mt-0.5 text-[#F7F7F5]">{project.keySellingPoints}</p>
                  </div>
                )}
                {project.targetAudience && (
                  <div>
                    <p className="text-[#A1A5AC]">Target Audience</p>
                    <p className="mt-0.5 text-[#F7F7F5]">{project.targetAudience}</p>
                  </div>
                )}
                {project.callToAction && (
                  <div>
                    <p className="text-[#A1A5AC]">Call to Action</p>
                    <p className="mt-0.5 text-[#F7F7F5]">{project.callToAction}</p>
                  </div>
                )}
                {project.specialInstructions && (
                  <div>
                    <p className="text-[#A1A5AC]">Special Instructions</p>
                    <p className="mt-0.5 text-[#F7F7F5]">
                      {project.specialInstructions}
                    </p>
                  </div>
                )}
                {project.referenceLink && (
                  <div>
                    <p className="text-[#A1A5AC]">Reference Link</p>
                    <p className="mt-0.5 text-[#D6B98C] break-all">
                      {project.referenceLink}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Client Assets Inspector */}
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F7F7F5]">
                  Client Assets ({project.assets.length})
                </h2>
              </div>

              {project.assets.length === 0 ? (
                <p className="mt-3 text-xs text-[#A1A5AC]">
                  No files uploaded with this order.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {project.assets.map((asset) => {
                    const url =
                      getSessionFileUrl(asset.sessionKey) ||
                      asset.staticPreviewUrl;
                    return (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#F7F7F5]">
                            {asset.name}
                          </p>
                          <p className="text-[11px] text-[#A1A5AC]">
                            {asset.category} · {formatFileSize(asset.sizeBytes)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {url ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewAsset(asset)}
                                className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-[#F7F7F5] hover:bg-white/10 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" />
                                Preview
                              </button>
                              <a
                                href={url}
                                download={asset.name}
                                onClick={() =>
                                  pushToast({ title: `Downloading ${asset.name}` })
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-[#D6B98C] hover:bg-white/10"
                              >
                                <Download className="h-3 w-3" />
                                Download
                              </a>
                            </>
                          ) : (
                            <span className="text-[11px] text-[#A1A5AC]">
                              Session preview expired
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Strictly Internal Production Notes */}
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-[#D6B98C]" />
                <h2 className="text-sm font-semibold text-[#F7F7F5]">
                  Internal Production Notes
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#A1A5AC]">
                Private to the production desk — never shown in the client dashboard.
              </p>

              <div className="mt-4 space-y-2">
                {project.internalNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-white/10 bg-[#090A0C] p-3 text-xs"
                  >
                    <p className="font-medium text-[#D6B98C]">{note.authorName}</p>
                    <p className="mt-1 text-[#F7F7F5]">{note.body}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!internalNoteText.trim()) return;
                  addInternalNote({
                    projectId: project.id,
                    authorName: "Lead Producer",
                    body: internalNoteText.trim(),
                  });
                  setInternalNoteText("");
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={internalNoteText}
                  onChange={(e) => setInternalNoteText(e.target.value)}
                  placeholder="Add internal production note..."
                  className="h-10 flex-1 rounded-xl border border-white/12 bg-[#090A0C] px-3.5 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50"
                />
                <Button type="submit" variant="secondary-dark" size="sm">
                  Save Note
                </Button>
              </form>
            </div>
          </div>

          {/* Right Column: Demo Delivery Picker + Client Messages */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#D6B98C]/35 bg-[#111317] p-6">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[#D6B98C]" />
                <h2 className="text-base font-semibold text-[#F7F7F5]">
                  Upload Preview or Final Video (Demo Picker)
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#A1A5AC]">
                Select a local `.mp4` from your computer or choose one of our studio sample videos to make it immediately reviewable in the client dashboard.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#A1A5AC]">
                    Option A — Pick a studio sample MP4
                  </label>
                  <select
                    aria-label="Select studio sample video"
                    value={selectedSampleId}
                    onChange={(e) => {
                      setSelectedSampleId(e.target.value);
                      setLocalFileName(undefined);
                      setLocalSessionKey(undefined);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                  >
                    {PORTFOLIO_ITEMS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({item.durationLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A1A5AC]">
                    Option B — Or pick a local video file (current session)
                  </label>
                  <label className="mt-1.5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#090A0C] px-4 py-2.5 text-xs font-medium text-[#F7F7F5] hover:border-[#D6B98C]">
                    <Upload className="h-3.5 w-3.5 text-[#D6B98C]" />
                    <span>
                      {localFileName ? localFileName : "Choose local .mp4 / .mov file"}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setLocalFileName(f.name);
                        setLocalSessionKey(registerSessionFile(f));
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="studio-ver-notes"
                    className="block text-xs font-medium text-[#A1A5AC]"
                  >
                    Release notes for client
                  </label>
                  <textarea
                    id="studio-ver-notes"
                    rows={2}
                    value={versionNotes}
                    onChange={(e) => setVersionNotes(e.target.value)}
                    placeholder="Version notes or revision changes addressed..."
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    type="button"
                    variant="primary-light"
                    onClick={() => handleDeliverCut(false)}
                  >
                    Submit for Review
                  </Button>
                  <Button
                    type="button"
                    variant="champagne"
                    onClick={() => handleDeliverCut(true)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Upload Final & Mark Completed
                  </Button>
                </div>
              </div>

              {latestVersion && (
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#A1A5AC]">
                    Latest Uploaded Cut ({latestVersion.label})
                  </p>
                  <ReviewVideoPlayer
                    src={latestVideoSrc}
                    poster={latestVersion.posterUrl}
                    title={latestVersion.label}
                  />
                </div>
              )}
            </div>

            <ProjectMessages
              projectId={project.id}
              messages={project.messages}
              role="production"
              theme="dark"
            />
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.name}
        theme="dark"
      >
        {previewAsset && (
          <div className="flex justify-center">
            {previewAsset.mimeType.startsWith("video/") ? (
              <video
                controls
                src={
                  getSessionFileUrl(previewAsset.sessionKey) ||
                  previewAsset.staticPreviewUrl
                }
                className="max-h-[65vh] rounded-xl"
              />
            ) : previewAsset.mimeType.startsWith("audio/") ? (
              <audio
                controls
                src={
                  getSessionFileUrl(previewAsset.sessionKey) ||
                  previewAsset.staticPreviewUrl
                }
                className="w-full"
              />
            ) : (
              <img
                src={
                  getSessionFileUrl(previewAsset.sessionKey) ||
                  previewAsset.staticPreviewUrl
                }
                alt={previewAsset.name}
                className="max-h-[65vh] rounded-xl object-contain"
              />
            )}
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
