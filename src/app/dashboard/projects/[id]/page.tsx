"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Film,
  Lock,
  RefreshCw,
} from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { ProgressTimeline } from "@/components/dashboard/ProgressTimeline";
import { ReviewVideoPlayer } from "@/components/media/ReviewVideoPlayer";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge, PaymentStatusBadge, RevisionStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatFileSize, formatShortDate } from "@/lib/format";
import type {
  OrderAssetRow,
  OrderDeliverableRow,
  OrderRevisionRow,
  OrderRow,
} from "@/types/database";

export default function ClientOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [order, setOrder] = useState<OrderRow | null>(null);
  const [assets, setAssets] = useState<OrderAssetRow[]>([]);
  const [deliverables, setDeliverables] = useState<OrderDeliverableRow[]>([]);
  const [revision, setRevision] = useState<OrderRevisionRow | null>(null);
  const [signedDeliverableUrls, setSignedDeliverableUrls] = useState<Record<string, string>>({});
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [revisionOpen, setRevisionOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [timestampCode, setTimestampCode] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrderBundle = useCallback(async () => {
    const supabase = createClient();
    const [{ data: ord }, { data: ast }, { data: deliv }, { data: rev }] =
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
      ]);

    const delivRows = (deliv as OrderDeliverableRow[]) || [];
    setOrder((ord as OrderRow) || null);
    setAssets((ast as OrderAssetRow[]) || []);
    setDeliverables(delivRows);
    setRevision((rev as OrderRevisionRow) || null);

    // Create time-limited signed URLs for uploaded deliverables
    const urlMap: Record<string, string> = {};
    for (const d of delivRows) {
      if (d.delivery_type === "upload" && d.storage_path) {
        const { data: signed } = await supabase.storage
          .from("order-deliverables")
          .createSignedUrl(d.storage_path, 3600);
        if (signed?.signedUrl) urlMap[d.id] = signed.signedUrl;
      }
    }
    setSignedDeliverableUrls(urlMap);
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    Promise.resolve().then(() => loadOrderBundle());
  }, [loadOrderBundle]);

  const handleDownloadAsset = async (asset: OrderAssetRow) => {
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("client-assets")
      .createSignedUrl(asset.storage_path, 300, { download: asset.file_name });
    if (error || !data?.signedUrl) {
      pushToast({ title: "Could not generate asset download link", variant: "warning" });
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const handleApprove = async () => {
    if (!order) return;
    setActionBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("approve_order_delivery", {
        p_order_id: order.id,
      });
      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }
      pushToast({ title: "Order approved and completed", variant: "success" });
      await loadOrderBundle();
    } finally {
      setActionBusy(false);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !feedback.trim()) return;
    setActionBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("request_single_revision", {
        p_order_id: order.id,
        p_feedback: feedback.trim(),
        p_timestamp_code: timestampCode.trim(),
      });
      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }
      pushToast({
        title: "Revision submitted",
        description: "Your producer has been notified.",
        variant: "success",
      });
      setRevisionOpen(false);
      setFeedback("");
      setTimestampCode("");
      await loadOrderBundle();
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <WorkspaceShell role="client" profile={profile} pageTitle="Loading Order">
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </WorkspaceShell>
    );
  }

  if (!order) {
    return (
      <WorkspaceShell role="client" profile={profile} pageTitle="Order Not Found">
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
          <p className="text-base font-semibold text-[#111214]">
            This order could not be found or you do not have access to it.
          </p>
          <div className="mt-4">
            <Button href="/dashboard/projects" variant="primary-dark">
              Back to My Orders
            </Button>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const activeDeliverable =
    deliverables.find((d) => d.id === selectedDeliverableId) ||
    deliverables[deliverables.length - 1];

  const activeVideoUrl = activeDeliverable
    ? activeDeliverable.delivery_type === "upload"
      ? signedDeliverableUrls[activeDeliverable.id]
      : activeDeliverable.external_url || undefined
    : undefined;

  const canRequestRevision =
    order.status === "ready_for_review" && order.revisions_used === 0;

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle={order.project_name}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-[#111214]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Orders
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-mono text-zinc-500">
              {order.order_number}
            </span>
            <PaymentStatusBadge status={order.payment_status} />
            <OrderStatusBadge status={order.status} />
          </div>
        </div>

        <ProgressTimeline status={order.status} />

        {/* Deliverables / Video Review & Download */}
        {deliverables.length > 0 && (
          <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-[#111214]">
                  {order.status === "completed" ? "Final Video Delivery" : "Video Preview"}
                </h2>
                {activeDeliverable?.notes && (
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {activeDeliverable.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {deliverables.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDeliverableId(d.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                      d.id === activeDeliverable?.id
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-zinc-700"
                    }`}
                  >
                    {d.is_final ? "Final Version" : `Version ${d.version_number}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                {activeDeliverable?.delivery_type === "upload" ? (
                  <ReviewVideoPlayer
                    src={activeVideoUrl}
                    title={`${order.project_name} v${activeDeliverable.version_number}`}
                    onCaptureTimestamp={
                      canRequestRevision
                        ? (ts) => {
                            setTimestampCode(ts);
                            setRevisionOpen(true);
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="flex flex-col items-start justify-between rounded-2xl border border-black/10 bg-[#111317] p-6 text-[#F7F7F5]">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-[#D6B98C]">
                        External Delivery Link
                      </p>
                      <p className="mt-2 text-base font-semibold">
                        {activeDeliverable?.file_name || "Google Drive Delivery"}
                      </p>
                      <p className="mt-1 text-xs text-[#A1A5AC]">
                        Open the shared Drive link below to preview and download.
                      </p>
                    </div>
                    {activeVideoUrl && (
                      <a
                        href={activeVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#F7F7F5] px-5 text-sm font-medium text-[#090A0C]"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open Drive Video
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-6">
                <div className="space-y-4">
                  {order.status === "ready_for_review" && (
                    <div className="space-y-3 rounded-xl border border-[#D6B98C]/60 bg-[#FBF6EC] p-5">
                      <p className="text-sm font-semibold text-[#111214]">
                        Ready for your review
                      </p>
                      <p className="text-xs leading-relaxed text-zinc-700">
                        {canRequestRevision
                          ? "Approve your video to complete the order, or request your 1 included revision."
                          : "Your 1 included revision has been completed. Approve to finalize your delivery."}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <Button
                          type="button"
                          variant="primary-dark"
                          disabled={actionBusy}
                          onClick={handleApprove}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve & Complete
                        </Button>
                        {canRequestRevision ? (
                          <Button
                            type="button"
                            variant="secondary-light"
                            disabled={actionBusy}
                            onClick={() => setRevisionOpen((v) => !v)}
                          >
                            <RefreshCw className="h-4 w-4" />
                            Request Revision (1 Included)
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-2 text-xs text-zinc-500">
                            <Lock className="h-3.5 w-3.5" />
                            1/1 Revision Used
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {order.status === "completed" && activeVideoUrl && (
                    <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
                      <p className="text-sm font-semibold text-emerald-950">
                        Completed & Ready
                      </p>
                      {activeDeliverable?.delivery_type === "upload" ? (
                        <a
                          href={activeVideoUrl}
                          download={
                            activeDeliverable.file_name ||
                            `${order.project_name.replace(/\s+/g, "-")}.mp4`
                          }
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#111214] px-6 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          <Download className="h-4 w-4" />
                          Download Final Video
                        </a>
                      ) : (
                        <a
                          href={activeVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#111214] px-6 text-sm font-medium text-white hover:bg-zinc-800"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Open Final Drive Link
                        </a>
                      )}
                    </div>
                  )}

                  {revisionOpen && canRequestRevision && (
                    <form
                      onSubmit={handleRevisionSubmit}
                      className="space-y-3 rounded-xl border border-black/15 bg-white p-4 shadow-sm"
                    >
                      <h3 className="text-sm font-semibold text-[#111214]">
                        Request Your Included Revision (1 of 1)
                      </h3>
                      <div>
                        <label htmlFor="rev-ts" className="block text-xs font-medium text-zinc-600">
                          Timestamp (optional)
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
                        <label htmlFor="rev-fb" className="block text-xs font-medium text-zinc-600">
                          Requested changes *
                        </label>
                        <textarea
                          id="rev-fb"
                          rows={3}
                          required
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          placeholder="Describe all changes needed in this revision..."
                          className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="primary-dark"
                        size="sm"
                        disabled={actionBusy}
                      >
                        {actionBusy ? "Submitting..." : "Submit Revision Request"}
                      </Button>
                    </form>
                  )}

                  {revision && (
                    <div className="rounded-xl border border-black/10 bg-[#F7F7F5] p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111214]">
                          Revision Request {revision.timestamp_code ? `(${revision.timestamp_code})` : ""}
                        </span>
                        <RevisionStatusBadge status={revision.status} />
                      </div>
                      <p className="mt-1.5 text-zinc-700">{revision.feedback}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Creative Brief & Uploaded Assets */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-zinc-500" />
              <h2 className="text-sm font-semibold text-[#111214]">Creative Brief</h2>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-zinc-500">Category</dt>
                <dd className="mt-0.5 font-medium text-[#111214]">{order.category}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Package & Price</dt>
                <dd className="mt-0.5 font-medium text-[#111214]">
                  {order.duration_seconds}s · ${order.price_usd} USD
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Format & Language</dt>
                <dd className="mt-0.5 font-medium text-[#111214]">
                  {order.format} · {order.language}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Style / Audio</dt>
                <dd className="mt-0.5 font-medium text-[#111214]">
                  {order.creative_style} · {order.music_option}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-black/10 pt-4 text-xs">
              <p className="font-medium text-zinc-500">Idea Description</p>
              <p className="mt-1 leading-relaxed text-[#111214]">
                {order.idea_description}
              </p>
              {order.storyline_or_script && (
                <>
                  <p className="mt-3 font-medium text-zinc-500">Script</p>
                  <p className="mt-1 leading-relaxed text-[#111214]">
                    {order.storyline_or_script}
                  </p>
                </>
              )}
              <p className="mt-3 text-zinc-500">
                Created {formatShortDate(order.created_at)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-zinc-500" />
              <h2 className="text-sm font-semibold text-[#111214]">
                Uploaded Files ({assets.length})
              </h2>
            </div>

            {assets.length === 0 && !order.reference_link ? (
              <p className="mt-4 text-xs text-zinc-500">No files attached.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#111214]">
                        {asset.file_name}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {asset.category} · {formatFileSize(asset.size_bytes)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadAsset(asset)}
                      className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-medium text-[#111214] hover:bg-zinc-100 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </button>
                  </div>
                ))}
                {order.reference_link && (
                  <p className="pt-2 text-xs text-zinc-600">
                    Reference link:{" "}
                    <a
                      href={order.reference_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#111214] underline break-all"
                    >
                      {order.reference_link}
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
