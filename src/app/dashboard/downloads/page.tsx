"use client";

import React, { useEffect, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type { OrderDeliverableRow, OrderRow } from "@/types/database";

interface CompletedWithDeliverable {
  order: OrderRow;
  deliverable?: OrderDeliverableRow;
  signedUrl?: string;
}

export default function ClientDownloadsPage() {
  const profile = useWorkspaceProfile();
  const [items, setItems] = useState<CompletedWithDeliverable[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data: orders } = await supabase
        .from("orders")
        .select("*")
        .eq("client_id", profile.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false });

      const orderList = (orders as OrderRow[]) || [];
      if (orderList.length === 0) {
        if (active) {
          setItems([]);
          setLoading(false);
        }
        return;
      }

      const { data: deliverables } = await supabase
        .from("order_deliverables")
        .select("*")
        .in(
          "order_id",
          orderList.map((o) => o.id)
        )
        .order("version_number", { ascending: false });

      const delivList = (deliverables as OrderDeliverableRow[]) || [];
      const built: CompletedWithDeliverable[] = [];

      for (const ord of orderList) {
        const match =
          delivList.find((d) => d.order_id === ord.id && d.is_final) ||
          delivList.find((d) => d.order_id === ord.id);
        let signedUrl: string | undefined;
        if (match?.delivery_type === "upload" && match.storage_path) {
          const { data: signed } = await supabase.storage
            .from("order-deliverables")
            .createSignedUrl(match.storage_path, 3600, {
              download: match.file_name || `${ord.project_name}.mp4`,
            });
          signedUrl = signed?.signedUrl;
        } else if (match?.delivery_type === "drive_link" && match.external_url) {
          signedUrl = match.external_url;
        }
        built.push({ order: ord, deliverable: match, signedUrl });
      }

      if (active) {
        setItems(built);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [profile.id]);

  return (
    <WorkspaceShell role="client" profile={profile} pageTitle="Downloads">
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No completed videos yet"
          description="Approved and completed video deliveries appear here for instant download."
          actionLabel="View My Orders"
          actionHref="/dashboard/projects"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ order, deliverable, signedUrl }) => (
            <div
              key={order.id}
              className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-5"
            >
              <div>
                <p className="text-xs font-mono text-zinc-500">
                  {order.order_number}
                </p>
                <h2 className="mt-1.5 text-base font-semibold text-[#111214]">
                  {order.project_name}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {order.duration_seconds}s · {order.format} ·{" "}
                  {formatShortDate(order.completed_at)}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-black/5">
                {signedUrl ? (
                  deliverable?.delivery_type === "drive_link" ? (
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#111214] px-4 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Drive Video
                    </a>
                  ) : (
                    <a
                      href={signedUrl}
                      download={deliverable?.file_name || `${order.project_name}.mp4`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#111214] px-4 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Video
                    </a>
                  )
                ) : (
                  <p className="text-center text-xs text-zinc-500">
                    No deliverable file attached yet
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkspaceShell>
  );
}
