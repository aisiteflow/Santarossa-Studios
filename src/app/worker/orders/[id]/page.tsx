"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Film, Link2, Upload } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ReviewVideoPlayer } from "@/components/media/ReviewVideoPlayer";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatFileSize, sanitizeStorageFileName } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  type OrderAssetRow,
  type OrderDeliverableRow,
  type WorkerOrderRow,
  type WorkerRevisionRow,
} from "@/types/database";

export default function WorkerOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [order, setOrder] = useState<WorkerOrderRow | null>(null);
  const [assets, setAssets] = useState<OrderAssetRow[]>([]);
  const [deliverables, setDeliverables] = useState<OrderDeliverableRow[]>([]);
  const [revision, setRevision] = useState<WorkerRevisionRow | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [deliveryMode, setDeliveryMode] = useState<"upload" | "drive_link">("upload");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadBundle = useCallback(async () => {
    const supabase = createClient();
    const [ordRes, astRes, delivRes, revRes] = await Promise.all([
      supabase.rpc("get_worker_order", { p_order_id: params.id }),
      supabase
        .from("order_assets")
        .select("*")
        .eq("order_id", params.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("order_deliverables")
        .select("*")
        .eq("order_id", params.id)
        .order("version_number", { ascending: true }),
      supabase.rpc("get_worker_order_revision", { p_order_id: params.id }),
    ]);

    const ordList = (ordRes.data as WorkerOrderRow[]) || [];
    const revList = (revRes.data as WorkerRevisionRow[]) || [];
    const delivRows = (delivRes.data as OrderDeliverableRow[]) || [];

    setOrder(ordList[0] || null);
    setAssets((astRes.data as OrderAssetRow[]) || []);
    setDeliverables(delivRows);
    setRevision(revList[0] || null);

    const urlMap: Record<string, string> = {};
    for (const d of delivRows) {
      if (d.delivery_type === "upload" && d.storage_path) {
        const { data: signed } = await supabase.storage
          .from("order-deliverables")
          .createSignedUrl(d.storage_path, 3600);
        if (signed?.signedUrl) urlMap[d.id] = signed.signedUrl;
      }
    }
    setSignedUrls(urlMap);
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    Promise.resolve().then(() => loadBundle());
  }, [loadBundle]);

  const handleStatusChange = async (nextStatus: "in_production" | "ready_for_review") => {
    if (!order || order.status === "completed") return;
    const supabase = createClient();
    const { error } = await supabase.rpc("worker_update_order_status", {
      p_order_id: order.id,
      p_status: nextStatus,
    });

    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }

    pushToast({
      title: `Status updated to ${ORDER_STATUS_LABELS[nextStatus]}`,
      variant: "success",
    });
    await loadBundle();
  };

  const handleDownloadAsset = async (asset: OrderAssetRow) => {
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("client-assets")
      .createSignedUrl(asset.storage_path, 300, { download: asset.file_name });
    if (error || !data?.signedUrl) {
      pushToast({ title: "Could not create download link", variant: "warning" });
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const handleDeliver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || order.status === "completed") return;

    if (deliveryMode === "upload" && !videoFile) {
      pushToast({ title: "Choose a finished MP4/MOV video file first", variant: "warning" });
      return;
    }
    if (deliveryMode === "upload" && videoFile && videoFile.size > 250 * 1024 * 1024) {
      pushToast({ title: "Video exceeds the 250 MB upload limit", variant: "warning" });
      return;
    }
    const cleanDriveUrl = driveUrl.trim();
    if (
      deliveryMode === "drive_link" &&
      (!/^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s]*)?$/i.test(cleanDriveUrl) ||
        /^https:\/\/(localhost|127\.0\.0\.1)([/:]|$)/i.test(cleanDriveUrl))
    ) {
      pushToast({ title: "Enter a valid public https:// Google Drive link", variant: "warning" });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      let storagePath: string | null = null;
      let fileName = "Delivered Cut";

      if (deliveryMode === "upload" && videoFile) {
        const cleanName = sanitizeStorageFileName(videoFile.name);
        storagePath = `worker/${order.id}/${Date.now()}-${cleanName}`;
        const { error: uploadError } = await supabase.storage
          .from("order-deliverables")
          .upload(storagePath, videoFile, {
            contentType: videoFile.type || "video/mp4",
            upsert: false,
          });
        if (uploadError) {
          pushToast({ title: uploadError.message, variant: "warning" });
          return;
        }
        fileName = videoFile.name;
      } else {
        fileName = "Google Drive Link";
      }

      const { error: submitError } = await supabase.rpc("worker_submit_deliverable", {
        p_order_id: order.id,
        p_delivery_type: deliveryMode,
        p_storage_path: storagePath,
        p_external_url: deliveryMode === "drive_link" ? driveUrl.trim() : null,
        p_file_name: fileName,
        p_notes: deliveryNotes.trim(),
      });

      if (submitError) {
        pushToast({ title: submitError.message, variant: "warning" });
        return;
      }

      setVideoFile(null);
      setDriveUrl("");
      setDeliveryNotes("");
      pushToast({ title: "Finished video submitted for review", variant: "success" });
      await loadBundle();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <WorkspaceShell role="worker" profile={profile} pageTitle="Loading Order">
        <Skeleton dark className="h-64 rounded-2xl" />
      </WorkspaceShell>
    );
  }

  if (!order) {
    return (
      <WorkspaceShell role="worker" profile={profile} pageTitle="Order Not Found">
        <div className="rounded-2xl border border-white/10 bg-[#111317] p-8 text-center">
          <p className="text-sm text-[#A1A5AC]">
            Order not found or not assigned to your worker account.
          </p>
          <div className="mt-4">
            <Button href="/worker" variant="primary-light">
              Back to Assigned Orders
            </Button>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const latestDeliverable = deliverables[deliverables.length - 1];
  const latestVideoSrc = latestDeliverable
    ? latestDeliverable.delivery_type === "upload"
      ? signedUrls[latestDeliverable.id]
      : latestDeliverable.external_url || undefined
    : undefined;

  const isLockedCompleted = order.status === "completed";
  const canMarkReadyForReview =
    deliverables.length > 0 &&
    (!revision ||
      deliverables.some(
        (d) =>
          new Date(d.created_at).getTime() >
          new Date(revision.created_at).getTime()
      ));

  return (
    <WorkspaceShell
      role="worker"
      profile={profile}
      pageTitle={`${order.order_number} — ${order.project_name}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/worker"
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A5AC] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Assigned Orders
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <OrderStatusBadge status={order.status} theme="dark" />
            <select
              aria-label="Update production status"
              value={order.status}
              disabled={isLockedCompleted}
              onChange={(e) => {
                const next = e.target.value;
                if (next === "in_production" || next === "ready_for_review") {
                  void handleStatusChange(next);
                }
              }}
              className="h-9 rounded-full border border-white/15 bg-[#111317] px-3.5 text-xs font-medium text-[#F7F7F5] disabled:opacity-60"
            >
              {(order.status === "submitted" ||
                order.status === "revision_requested" ||
                order.status === "completed") && (
                <option value={order.status} disabled>
                  {ORDER_STATUS_LABELS[order.status]}
                </option>
              )}
              <option value="in_production">In Production</option>
              <option
                value="ready_for_review"
                disabled={!canMarkReadyForReview && order.status !== "ready_for_review"}
              >
                {canMarkReadyForReview || order.status === "ready_for_review"
                  ? "Ready for Review"
                  : "Ready for Review (upload new version first)"}
              </option>
            </select>
          </div>
        </div>

        {revision && (
          <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">
              Revision Request ({revision.status})
            </p>
            {revision.timestamp_code && (
              <p className="mt-1 text-xs text-[#D6B98C]">
                Timestamp: {revision.timestamp_code}
              </p>
            )}
            <p className="mt-1.5 text-sm text-[#F7F7F5]">{revision.feedback}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Creative Brief & Assets */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <h2 className="text-sm font-semibold text-[#F7F7F5]">Creative Brief</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#A1A5AC]">Brand</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {order.business_name || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Category & Duration</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {order.category} · {order.duration_seconds}s
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Format & Language</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {order.format}
                    {order.request_additional_formats ? " (+ extra formats requested)" : ""} ·{" "}
                    {order.language}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A1A5AC]">Style / Music / Voice</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {order.creative_style} · {order.music_option} · {order.voiceover_option}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
                <div>
                  <p className="text-[#A1A5AC]">Creative Idea</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#F7F7F5]">
                    {order.idea_description}
                  </p>
                </div>
                {order.storyline_or_script && (
                  <div>
                    <p className="text-[#A1A5AC]">Script</p>
                    <p className="mt-1 leading-relaxed text-[#F7F7F5]">
                      {order.storyline_or_script}
                    </p>
                  </div>
                )}
                {order.no_script_need_creation && (
                  <p className="text-[#D6B98C]">Studio needs to write the script.</p>
                )}
                {order.call_to_action && (
                  <p className="text-[#F7F7F5]">
                    <span className="text-[#A1A5AC]">CTA: </span>
                    {order.call_to_action}
                  </p>
                )}
                {order.special_instructions && (
                  <p className="text-[#F7F7F5]">
                    <span className="text-[#A1A5AC]">Notes: </span>
                    {order.special_instructions}
                  </p>
                )}
                {order.reference_link && (
                  <p className="break-all">
                    <span className="text-[#A1A5AC]">Reference: </span>
                    <a
                      href={order.reference_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D6B98C] hover:underline"
                    >
                      {order.reference_link}
                    </a>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <h2 className="text-sm font-semibold text-[#F7F7F5]">
                Project Assets ({assets.length})
              </h2>
              {assets.length === 0 ? (
                <p className="mt-2 text-xs text-[#A1A5AC]">
                  No files uploaded for this project yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {assets.map((asset) => (
                    <div
                      key={asset.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#F7F7F5]">
                          {asset.file_name}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-[#A1A5AC]">
                          {asset.category} · {formatFileSize(asset.size_bytes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDownloadAsset(asset)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-medium text-[#F7F7F5] hover:bg-white/10 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Upload Delivery & Preview */}
          <div className="space-y-6 lg:col-span-6">
            <form
              onSubmit={handleDeliver}
              className="rounded-2xl border border-white/10 bg-[#111317] p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F7F7F5]">
                  Upload Finished Video
                </h2>
                <span className="text-[11px] text-[#A1A5AC]">
                  Next: Version {deliverables.length + 1}
                </span>
              </div>

              {isLockedCompleted ? (
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                  This order has been marked Completed. Deliverables are read-only.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode("upload")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                        deliveryMode === "upload"
                          ? "border-[#D6B98C] bg-[#D6B98C]/10 text-[#F7F7F5]"
                          : "border-white/10 bg-[#090A0C] text-[#A1A5AC]"
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Video File
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMode("drive_link")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                        deliveryMode === "drive_link"
                          ? "border-[#D6B98C] bg-[#D6B98C]/10 text-[#F7F7F5]"
                          : "border-white/10 bg-[#090A0C] text-[#A1A5AC]"
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Google Drive Link
                    </button>
                  </div>

                  {deliveryMode === "upload" ? (
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#090A0C] px-4 py-7 text-center hover:border-[#D6B98C]/60">
                      <Film className="h-5 w-5 text-[#D6B98C]" />
                      <span className="mt-2 text-xs font-medium text-[#F7F7F5]">
                        {videoFile ? videoFile.name : "Select finished MP4 / MOV video"}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-[#A1A5AC]">
                        Shared Google Drive URL (https://)
                      </label>
                      <input
                        type="url"
                        value={driveUrl}
                        onChange={(e) => setDriveUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/d/..."
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#A1A5AC]">
                      Delivery Notes (optional)
                    </label>
                    <input
                      type="text"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Notes for review..."
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary-light"
                    size="sm"
                    disabled={submitting}
                  >
                    {submitting ? "Uploading..." : "Submit Finished Video"}
                  </Button>
                </>
              )}
            </form>

            {latestDeliverable && (
              <div className="rounded-2xl border border-white/10 bg-[#111317] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#F7F7F5]">
                  Submitted Deliverable (Version {latestDeliverable.version_number})
                </h2>
                {latestDeliverable.delivery_type === "upload" && latestVideoSrc ? (
                  <ReviewVideoPlayer
                    src={latestVideoSrc}
                    title={order.project_name}
                  />
                ) : latestDeliverable.external_url ? (
                  <a
                    href={latestDeliverable.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-medium text-[#D6B98C] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Google Drive Delivery
                  </a>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
