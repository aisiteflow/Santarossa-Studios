"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  ORDER_SOURCE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderRow,
  type OrderSource,
  type OrderStatus,
  type PaymentStatus,
  type ProfileRow,
  type WorkerOptionRow,
} from "@/types/database";

export default function AdminOrdersPage() {
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [producers, setProducers] = useState<ProfileRow[]>([]);
  const [workers, setWorkers] = useState<WorkerOptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null);

  const loadOrders = useCallback(async () => {
    const supabase = createClient();
    const [{ data: ordData }, { data: prodData }, workerRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("*")
        .in("role", ["producer", "admin"])
        .order("full_name", { ascending: true }),
      supabase.rpc("list_workers"),
    ]);
    setOrders((ordData as OrderRow[]) || []);
    setProducers((prodData as ProfileRow[]) || []);
    setWorkers((workerRes.data as WorkerOptionRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadOrders());
  }, [loadOrders]);

  const filtered = useMemo(() => {
    return orders
      .filter((o) => (statusFilter === "all" ? true : o.status === statusFilter))
      .filter((o) =>
        query.trim()
          ? o.order_number.toLowerCase().includes(query.toLowerCase()) ||
            o.project_name.toLowerCase().includes(query.toLowerCase()) ||
            o.business_name.toLowerCase().includes(query.toLowerCase())
          : true
      );
  }, [orders, statusFilter, query]);

  const updateOrderField = async (
    order: OrderRow,
    patch: Partial<
      Pick<OrderRow, "status" | "payment_status" | "assigned_producer_id" | "order_source">
    >
  ) => {
    const supabase = createClient();
    const { error } = await supabase.from("orders").update(patch).eq("id", order.id);
    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }

    // Automatically upgrade client customer_tier when payment is confirmed
    if (patch.payment_status === "paid") {
      await supabase
        .from("profiles")
        .update({ customer_tier: "paid" })
        .eq("id", order.client_id)
        .eq("customer_tier", "registered");
    } else if (patch.payment_status === "monthly_plan") {
      await supabase
        .from("profiles")
        .update({ customer_tier: "monthly" })
        .eq("id", order.client_id);
    }

    if (patch.assigned_producer_id) {
      await supabase.from("notifications").insert({
        recipient_id: patch.assigned_producer_id,
        order_id: order.id,
        title: "New order assigned",
        body: `${order.order_number} (${order.project_name}) was assigned to you.`,
      });
    }

    pushToast({ title: "Order updated", variant: "success" });
    await loadOrders();
  };

  const activeOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Orders">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order ID, business, project..."
              className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111214]"
            />
          </div>

          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | OrderStatus)}
            className="h-10 rounded-full border border-black/10 bg-white px-4 text-xs font-medium text-[#111214]"
          >
            <option value="all">All Statuses</option>
            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-white p-10 text-center text-sm text-zinc-500">
            No orders match your filter.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/10 bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Business</th>
                    <th className="px-4 py-3.5">Producer</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filtered.map((ord) => {
                    const assigned = producers.find(
                      (p) => p.id === ord.assigned_producer_id
                    );
                    return (
                      <tr key={ord.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3.5 font-medium text-[#111214]">
                          {ord.project_name}
                          <span className="block text-[11px] font-normal text-zinc-500">
                            {ord.order_number} · {formatShortDate(ord.created_at)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-700">
                          {ord.business_name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-600">
                          {assigned
                            ? assigned.full_name || assigned.email
                            : "Unassigned"}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#111214]">
                          ${ord.price_usd}
                        </td>
                        <td className="px-4 py-3.5">
                          <PaymentStatusBadge status={ord.payment_status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <OrderStatusBadge status={ord.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="text-xs font-semibold text-[#111214] hover:underline cursor-pointer"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(activeOrder)}
        onClose={() => setSelectedOrder(null)}
        title={activeOrder?.project_name}
        subtitle={
          activeOrder
            ? `${activeOrder.order_number} · ${activeOrder.business_name}`
            : undefined
        }
      >
        {activeOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F7F7F5] p-4 text-xs sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-500">
                  Assign Producer
                </label>
                <select
                  aria-label="Assign producer"
                  value={activeOrder.assigned_producer_id || ""}
                  onChange={(e) =>
                    updateOrderField(activeOrder, {
                      assigned_producer_id: e.target.value || null,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#111214]"
                >
                  <option value="">Unassigned</option>
                  {producers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name || p.email} ({p.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-500">
                  Assign Worker
                </label>
                <select
                  aria-label="Assign worker"
                  value={activeOrder.assigned_worker_id || ""}
                  onChange={async (e) => {
                    const workerId = e.target.value || null;
                    const supabase = createClient();
                    const { error } = await supabase.rpc("assign_order_worker", {
                      p_order_id: activeOrder.id,
                      p_worker_id: workerId,
                    });
                    if (error) {
                      pushToast({ title: error.message, variant: "warning" });
                      return;
                    }
                    pushToast({
                      title: workerId ? "Worker assigned" : "Worker unassigned",
                      variant: "success",
                    });
                    await loadOrders();
                  }}
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#111214]"
                >
                  <option value="">Unassigned</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.full_name || w.email}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-500">
                  Payment Status
                </label>
                <select
                  aria-label="Payment status"
                  value={activeOrder.payment_status}
                  onChange={(e) =>
                    updateOrderField(activeOrder, {
                      payment_status: e.target.value as PaymentStatus,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#111214]"
                >
                  {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map(
                    (ps) => (
                      <option key={ps} value={ps}>
                        {PAYMENT_STATUS_LABELS[ps]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-500">
                  Order Status
                </label>
                <select
                  aria-label="Order status"
                  value={activeOrder.status}
                  onChange={(e) =>
                    updateOrderField(activeOrder, {
                      status: e.target.value as OrderStatus,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#111214]"
                >
                  {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                    (os) => (
                      <option key={os} value={os}>
                        {ORDER_STATUS_LABELS[os]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-500">
                  Order Source
                </label>
                <select
                  aria-label="Order source"
                  value={activeOrder.order_source || "client"}
                  onChange={(e) =>
                    updateOrderField(activeOrder, {
                      order_source: e.target.value as OrderSource,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#111214]"
                >
                  {(Object.keys(ORDER_SOURCE_LABELS) as OrderSource[]).map(
                    (src) => (
                      <option key={src} value={src}>
                        {ORDER_SOURCE_LABELS[src]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <p className="font-medium text-zinc-500">Package & Revisions</p>
                <p className="mt-2 font-semibold text-[#111214]">
                  {activeOrder.duration_seconds}s (${activeOrder.price_usd}) ·{" "}
                  {activeOrder.revisions_used}/1 Revision Used
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Creative Idea
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                {activeOrder.idea_description}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-black/10 pt-3">
              <Link
                href={`/producer/orders/${activeOrder.id}`}
                className="rounded-full bg-[#111214] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Open Production Desk
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
