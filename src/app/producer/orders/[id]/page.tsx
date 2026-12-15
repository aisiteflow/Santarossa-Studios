"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Download,
  ExternalLink,
  Film,
  Link2,
  Upload,
} from "lucide-react";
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
  type OrderRevisionRow,
  type OrderRow,
  type OrderStatus,
  type WorkerOptionRow,
} from "@/types/database";

export default function ProducerOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [order, setOrder] = useState<OrderRow | null>(null);
  const [assets, setAssets] = useState<OrderAssetRow[]>([]);
  const [deliverables, setDeliverables] = useState<OrderDeliverableRow[]>([]);
  const [revision, setRevision] = useState<OrderRevisionRow | null>(null);
  const [workers, setWorkers] = useState<WorkerOptionRow[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [deliveryMode, setDeliveryMode] = useState<"upload" | "drive_link">("upload");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [notifyTitle, setNotifyTitle] = useState("Your video cut is ready.");
  const [notifyBody, setNotifyBody] = useState("");
  const [notifying, setNotifying] = useState(false);

  const loadBundle = useCallback(async () => {
    const supabase = createClient();
    const [{ data: ord }, { data: ast }, { data: deliv }, { data: rev }, workerRes] =
      await Promise.all([
        supabase.from("orders").select("*").eq("id", params.id).maybeSingle(),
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
        supabase
          .from("order_revisions")
          .select("*")
          .eq("order_id", params.id)
          .maybeSingle(),
        supabase.rpc("list_workers"),
      ]);

    const delivRows = (deliv as OrderDeliverableRow[]) || [];
    setOrder((ord as OrderRow) || null);
    setAssets((ast as OrderAssetRow[]) || []);
    setDeliverables(delivRows);
    setRevision((rev as OrderRevisionRow) || null);
    setWorkers((workerRes.data as WorkerOptionRow[]) || []);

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

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!order) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", order.id);

    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }

    await supabase.rpc("notify_client_order_update", {
      p_order_id: order.id,
      p_title: `Order status: ${ORDER_STATUS_LABELS[nextStatus]}`,
      p_body: `${order.order_number} (${order.project_name}) was updated to ${ORDER_STATUS_LABELS[nextStatus]}.`,
    });

    pushToast({ title: `Status updated to ${ORDER_STATUS_LABELS[nextStatus]}`, variant: "success" });
    await loadBundle();
  };

  const handleAssignWorker = async (workerId: string) => {
    if (!order) return;
    const nextWorkerId = workerId || null;
    const supabase = createClient();
    const { error } = await supabase.rpc("assign_order_worker", {
      p_order_id: order.id,
      p_worker_id: nextWorkerId,
    });
    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }
    pushToast({
      title: nextWorkerId ? "Worker assigned to order" : "Worker unassigned",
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

  const handleDeliver = async (markCompleted: boolean) => {
    if (!order) return;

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
      const nextVer = deliverables.length + 1;
      let storagePath: string | null = null;
      let fileName = "Google Drive Video";

      if (deliveryMode === "upload" && videoFile) {
        const cleanName = sanitizeStorageFileName(videoFile.name);
        storagePath = `${order.client_id}/${order.id}/v${nextVer}-${Date.now()}-${cleanName}`;
        fileName = videoFile.name;

        const { error: upErr } = await supabase.storage
          .from("order-deliverables")
          .upload(storagePath, videoFile, { upsert: false });

        if (upErr) {
          pushToast({ title: `Upload failed: ${upErr.message}`, variant: "warning" });
          return;
        }
      }

      const { error: delivErr } = await supabase.from("order_deliverables").insert({
        order_id: order.id,
        uploaded_by: profile.id,
        version_number: nextVer,
        delivery_type: deliveryMode,
        storage_path: storagePath,
        external_url: deliveryMode === "drive_link" ? driveUrl.trim() : null,
        file_name: fileName,
        notes: deliveryNotes.trim(),
        is_final: markCompleted,
      });

      if (delivErr) {
        pushToast({ title: delivErr.message, variant: "warning" });
        return;
      }

      const nextStatus: OrderStatus =
        markCompleted && profile.role === "admin" ? "completed" : "ready_for_review";

      const { error: ordUpdateErr } = await supabase
        .from("orders")
        .update({ status: nextStatus })
        .eq("id", order.id);

      if (ordUpdateErr) {
        pushToast({ title: ordUpdateErr.message, variant: "warning" });
        return;
      }

      if (revision && revision.status !== "resolved") {
        await supabase
          .from("order_revisions")
          .update({ status: "resolved", resolved_at: new Date().toISOString() })
          .eq("id", revision.id);
      }

      await supabase.rpc("notify_client_order_update", {
        p_order_id: order.id,
        p_title: markCompleted ? "Final video ready" : "Preview ready for review",
        p_body: `${order.order_number} (${order.project_name}) Version ${nextVer} is available in your dashboard.`,
      });

      setVideoFile(null);
      setDriveUrl("");
      setDeliveryNotes("");
      pushToast({
        title: markCompleted ? "Final delivery published" : "Preview submitted for client review",
        variant: "success",
      });
      await loadBundle();
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !notifyTitle.trim()) return;
    setNotifying(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("notify_client_order_update", {
        p_order_id: order.id,
        p_title: notifyTitle.trim(),
        p_body: notifyBody.trim(),
      });
      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }
      setNotifyBody("");
      pushToast({ title: "Client in-app notification sent", variant: "success" });
    } finally {
      setNotifying(false);
    }
  };

  if (loading) {
    return (
      <WorkspaceShell role="producer" profile={profile} pageTitle="Loading Order">
        <Skeleton dark className="h-64 rounded-2xl" />
      </WorkspaceShell>
    );
  }

  if (!order) {
    return (
      <WorkspaceShell role="producer" profile={profile} pageTitle="Order Not Found">
        <div className="rounded-2xl border border-white/10 bg-[#111317] p-8 text-center">
          <p className="text-sm text-[#A1A5AC]">
            Order not found or not assigned to your account.
          </p>
          <div className="mt-4">
            <Button href="/producer/orders" variant="primary-light">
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
      role="producer"
      profile={profile}
      pageTitle={`${order.order_number} — ${order.project_name}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/producer/orders"
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A5AC] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Assigned Orders
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <OrderStatusBadge status={order.status} theme="dark" />
            <select
              aria-label="Assign worker"
              value={order.assigned_worker_id || ""}
              onChange={(e) => void handleAssignWorker(e.target.value)}
              className="h-9 rounded-full border border-white/15 bg-[#111317] px-3.5 text-xs font-medium text-[#F7F7F5]"
            >
              <option value="">No Worker Assigned</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  Worker: {w.full_name || w.email}
                </option>
              ))}
            </select>
            <select
              aria-label="Update order status"
              value={order.status}
              disabled={order.status === "completed" && profile.role !== "admin"}
              onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
              className="h-9 rounded-full border border-white/15 bg-[#111317] px-3.5 text-xs font-medium text-[#F7F7F5] disabled:opacity-60"
            >
              {(
                (profile.role === "admin" || order.status === "completed"
                  ? [
                      "submitted",
                      "in_production",
                      "ready_for_review",
                      "revision_requested",
                      "completed",
                    ]
                  : [
                      "submitted",
                      "in_production",
                      "ready_for_review",
                      "revision_requested",
                    ]) as OrderStatus[]
              ).map((st) => {
                const blockedWithoutNewVideo =
                  (st === "ready_for_review" || st === "completed") &&
                  !canMarkReadyForReview &&
                  order.status !== st;
                return (
                  <option key={st} value={st} disabled={blockedWithoutNewVideo}>
                    {ORDER_STATUS_LABELS[st]}
                    {blockedWithoutNewVideo ? " (upload new version first)" : ""}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {revision && (
          <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">
              Client Revision Request ({revision.status})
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
          {/* Brief & Assets */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <h2 className="text-sm font-semibold text-[#F7F7F5]">Creative Brief</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#A1A5AC]">Business</dt>
                  <dd className="mt-0.5 font-medium text-[#F7F7F5]">
                    {order.business_name}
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
                    {order.format} · {order.language}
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
                  <p className="text-[#D6B98C]">Client asked studio to write script.</p>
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
                      className="text-[#D6B98C] underline"
                    >
                      {order.reference_link}
                    </a>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111317] p-6">
              <h2 className="text-sm font-semibold text-[#F7F7F5]">
                Client Assets ({assets.length})
              </h2>
              {assets.length === 0 ? (
                <p className="mt-3 text-xs text-[#A1A5AC]">No files uploaded.</p>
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
                        <p className="text-[11px] text-[#A1A5AC]">
                          {asset.category} · {formatFileSize(asset.size_bytes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadAsset(asset)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] text-[#D6B98C] hover:bg-white/10 cursor-pointer"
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

          {/* Delivery & Notifications */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#D6B98C]/35 bg-[#111317] p-6">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[#D6B98C]" />
                <h2 className="text-base font-semibold text-[#F7F7F5]">
                  Deliver Video to Client
                </h2>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMode("upload")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                    deliveryMode === "upload"
                      ? "border-[#F7F7F5] bg-[#F7F7F5] text-[#090A0C]"
                      : "border-white/12 text-[#A1A5AC]"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload MP4 / MOV
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMode("drive_link")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                    deliveryMode === "drive_link"
                      ? "border-[#F7F7F5] bg-[#F7F7F5] text-[#090A0C]"
                      : "border-white/12 text-[#A1A5AC]"
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Google Drive Link
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {deliveryMode === "upload" ? (
                  <div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#090A0C] px-4 py-3 text-xs font-medium text-[#F7F7F5] hover:border-[#D6B98C]">
                      <Upload className="h-3.5 w-3.5 text-[#D6B98C]" />
                      <span>
                        {videoFile ? videoFile.name : "Choose finished video (max 250 MB)"}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        className="sr-only"
                        onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="drive-url" className="block text-xs font-medium text-[#A1A5AC]">
                      Shared Google Drive URL (https://)
                    </label>
                    <input
                      id="drive-url"
                      type="url"
                      value={driveUrl}
                      onChange={(e) => setDriveUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/..."
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="deliv-notes" className="block text-xs font-medium text-[#A1A5AC]">
                    Notes for client (optional)
                  </label>
                  <textarea
                    id="deliv-notes"
                    rows={2}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Summary of cut or revision changes..."
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="primary-light"
                    disabled={submitting}
                    onClick={() => handleDeliver(false)}
                  >
                    {submitting ? "Uploading..." : "Submit for Review"}
                  </Button>
                  {profile.role === "admin" && (
                    <Button
                      type="button"
                      variant="champagne"
                      disabled={submitting}
                      onClick={() => handleDeliver(true)}
                    >
                      Deliver as Final
                    </Button>
                  )}
                </div>
              </div>

              {latestDeliverable && (
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#A1A5AC]">
                    Latest Delivery (Version {latestDeliverable.version_number})
                  </p>
                  {latestDeliverable.delivery_type === "upload" ? (
                    <ReviewVideoPlayer
                      src={latestVideoSrc}
                      title={`Version ${latestDeliverable.version_number}`}
                    />
                  ) : (
                    latestVideoSrc && (
                      <a
                        href={latestVideoSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#D6B98C] underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {latestVideoSrc}
                      </a>
                    )
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={handleManualNotify}
              className="space-y-3 rounded-2xl border border-white/10 bg-[#111317] p-6"
            >
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#D6B98C]" />
                <h2 className="text-sm font-semibold text-[#F7F7F5]">
                  Send In-App Client Notification
                </h2>
              </div>
              <input
                type="text"
                required
                value={notifyTitle}
                onChange={(e) => setNotifyTitle(e.target.value)}
                placeholder="Notification headline"
                className="w-full rounded-xl border border-white/12 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
              />
              <textarea
                rows={2}
                value={notifyBody}
                onChange={(e) => setNotifyBody(e.target.value)}
                placeholder="Optional message shown in client's notification bell"
                className="w-full rounded-xl border border-white/12 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
              />
              <Button
                type="submit"
                variant="secondary-dark"
                size="sm"
                disabled={notifying}
              >
                {notifying ? "Sending..." : "Notify Client"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
