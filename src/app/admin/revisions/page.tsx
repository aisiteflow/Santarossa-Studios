"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { RevisionStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  REVISION_STATUS_LABELS,
  type OrderRevisionRow,
  type OrderRow,
  type RevisionStatus,
} from "@/types/database";

export default function AdminRevisionsPage() {
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [revisions, setRevisions] = useState<OrderRevisionRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadRevisions = useCallback(async () => {
    const supabase = createClient();
    const [{ data: revData }, { data: ordData }] = await Promise.all([
      supabase
        .from("order_revisions")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("orders").select("*"),
    ]);
    const revRows = (revData as OrderRevisionRow[]) || [];
    setRevisions(revRows);
    setOrders((ordData as OrderRow[]) || []);
    const initialNotes: Record<string, string> = {};
    revRows.forEach((r) => {
      initialNotes[r.id] = r.admin_notes || "";
    });
    setNotesDraft(initialNotes);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadRevisions());
  }, [loadRevisions]);

  const updateRevision = async (
    rev: OrderRevisionRow,
    patch: { status?: RevisionStatus; admin_notes?: string }
  ) => {
    const supabase = createClient();
    const payload = {
      ...patch,
      resolved_at:
        patch.status === "resolved" ? new Date().toISOString() : rev.resolved_at,
    };
    const { error } = await supabase
      .from("order_revisions")
      .update(payload)
      .eq("id", rev.id);
    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }
    pushToast({ title: "Revision updated", variant: "success" });
    await loadRevisions();
  };

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Revisions">
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : revisions.length === 0 ? (
        <div className="rounded-2xl border border-black/10 bg-white p-10 text-center text-sm text-zinc-500">
          No revision requests submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {revisions.map((rev) => {
            const ord = orders.find((o) => o.id === rev.order_id);
            return (
              <div
                key={rev.id}
                className="rounded-2xl border border-black/10 bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-zinc-500">
                        {ord?.order_number || rev.order_id}
                      </span>
                      <RevisionStatusBadge status={rev.status} />
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-[#111214]">
                      {ord?.project_name || "Order"} — {ord?.business_name || ""}
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Requested {formatShortDate(rev.created_at)}
                      {rev.timestamp_code ? ` · Timestamp ${rev.timestamp_code}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Revision status"
                      value={rev.status}
                      onChange={(e) =>
                        updateRevision(rev, {
                          status: e.target.value as RevisionStatus,
                        })
                      }
                      className="rounded-lg border border-black/15 bg-[#F7F7F5] px-3 py-1.5 text-xs font-medium text-[#111214]"
                    >
                      {(Object.keys(REVISION_STATUS_LABELS) as RevisionStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {REVISION_STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                    {ord && (
                      <Link
                        href={`/producer/orders/${ord.id}`}
                        className="rounded-full bg-[#111214] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                      >
                        Open Desk
                      </Link>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-[#F7F7F5] p-4 text-sm text-[#111214]">
                  {rev.feedback}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={notesDraft[rev.id] ?? ""}
                    onChange={(e) =>
                      setNotesDraft({ ...notesDraft, [rev.id]: e.target.value })
                    }
                    placeholder="Internal admin note..."
                    className="h-9 flex-1 rounded-lg border border-black/10 bg-[#F7F7F5] px-3 text-xs text-[#111214]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateRevision(rev, {
                        admin_notes: notesDraft[rev.id] ?? "",
                      })
                    }
                    className="rounded-lg border border-black/15 bg-white px-3.5 py-1.5 text-xs font-medium text-[#111214] hover:bg-zinc-100 cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </WorkspaceShell>
  );
}
