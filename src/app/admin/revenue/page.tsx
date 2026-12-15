"use client";

import React, { useCallback, useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  PAYOUT_STATUS_LABELS,
  type OrderRow,
  type ProducerEarningRow,
  type ProducerPayoutRow,
  type ProfileRow,
} from "@/types/database";

export default function AdminRevenuePage() {
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [producers, setProducers] = useState<ProfileRow[]>([]);
  const [earnings, setEarnings] = useState<ProducerEarningRow[]>([]);
  const [payouts, setPayouts] = useState<ProducerPayoutRow[]>([]);
  const [selectedProducerId, setSelectedProducerId] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [referenceNote, setReferenceNote] = useState("");
  const [paidDate, setPaidDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingPayout, setSavingPayout] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [
      { data: ordData },
      { data: prodData },
      { data: earnData },
      { data: payData },
    ] = await Promise.all([
      supabase.from("orders").select("*"),
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "producer")
        .order("full_name", { ascending: true }),
      supabase.from("producer_earnings").select("*").order("earned_at", { ascending: false }),
      supabase.from("producer_payouts").select("*").order("paid_at", { ascending: false }),
    ]);

    const prodList = (prodData as ProfileRow[]) || [];
    setOrders((ordData as OrderRow[]) || []);
    setProducers(prodList);
    setEarnings((earnData as ProducerEarningRow[]) || []);
    setPayouts((payData as ProducerPayoutRow[]) || []);
    setSelectedProducerId((prev) => prev || prodList[0]?.id || "");
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(payoutAmount);
    if (!selectedProducerId || !Number.isFinite(amount) || amount <= 0) {
      pushToast({ title: "Enter a valid producer and payout amount.", variant: "warning" });
      return;
    }

    setSavingPayout(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("producer_payouts").insert({
        producer_id: selectedProducerId,
        recorded_by: profile.id,
        amount_usd: Number(amount.toFixed(2)),
        payment_method: paymentMethod.trim() || "Bank Transfer",
        reference_note: referenceNote.trim(),
        paid_at: paidDate ? new Date(`${paidDate}T12:00:00Z`).toISOString() : new Date().toISOString(),
      });

      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }

      pushToast({ title: "Producer payout recorded", variant: "success" });
      setPayoutAmount("");
      setReferenceNote("");
      await loadData();
    } finally {
      setSavingPayout(false);
    }
  };

  const handleRemoveDisputedPayout = async (payoutId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("producer_payouts")
      .delete()
      .eq("id", payoutId);
    if (error) {
      pushToast({ title: error.message, variant: "warning" });
      return;
    }
    pushToast({ title: "Flagged payout removed", variant: "success" });
    await loadData();
  };

  const totalEarnedByProducer = earnings.reduce(
    (sum, item) => sum + Number(item.rate_snapshot_usd || 0),
    0
  );
  const totalPaidToProducer = payouts
    .filter((p) => p.status !== "disputed")
    .reduce((sum, item) => sum + Number(item.amount_usd || 0), 0);
  const outstandingToProducer = Math.max(0, totalEarnedByProducer - totalPaidToProducer);

  const paidOrders = orders.filter(
    (o) => o.payment_status === "paid" || o.payment_status === "monthly_plan"
  );
  const pendingOrders = orders.filter(
    (o) => o.payment_status === "unpaid" || o.payment_status === "pending"
  );
  const refundedOrders = orders.filter((o) => o.payment_status === "refunded");

  const paidTotal = paidOrders.reduce((s, o) => s + o.price_usd, 0);
  const pendingTotal = pendingOrders.reduce((s, o) => s + o.price_usd, 0);
  const refundedTotal = refundedOrders.reduce((s, o) => s + o.price_usd, 0);

  return (
    <WorkspaceShell role="admin" profile={profile} pageTitle="Revenue">
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Confirmed Paid Revenue
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                ${paidTotal} USD
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Unpaid / Pending Orders
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                ${pendingTotal} USD
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Refunded
              </p>
              <p className="mt-2 text-3xl font-semibold text-red-700">
                ${refundedTotal} USD
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {refundedOrders.length} refunded order{refundedOrders.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Paid Order Count
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#111214]">
                {paidOrders.length}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="text-base font-semibold text-[#111214]">
              Package Revenue Breakdown
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {DEFAULT_PRICING_PACKAGES.map((pkg) => {
                const matched = paidOrders.filter((o) => o.package_id === pkg.id);
                const rev = matched.reduce((s, o) => s + o.price_usd, 0);
                return (
                  <div
                    key={pkg.id}
                    className="rounded-xl border border-black/10 bg-[#F7F7F5] p-5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      {pkg.tierName} · {pkg.durationLabel} (${pkg.priceUsd})
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-[#111214]">
                      ${rev} USD
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {matched.length} paid order{matched.length === 1 ? "" : "s"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleRecordPayout}
              className="rounded-2xl border border-black/10 bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#111214]">
                    Record Producer Payout
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Log full or partial payouts sent to your producer.
                  </p>
                </div>
                <span className="rounded-full bg-[#F7F7F5] px-3 py-1 text-xs font-semibold text-[#111214]">
                  Balance Owed: ${outstandingToProducer.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pay-producer" className="block text-xs font-medium text-zinc-600">
                    Producer
                  </label>
                  <select
                    id="pay-producer"
                    value={selectedProducerId}
                    onChange={(e) => setSelectedProducerId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                  >
                    {producers.length === 0 ? (
                      <option value="">No producer accounts</option>
                    ) : (
                      producers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name || p.email}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-amount" className="block text-xs font-medium text-zinc-600">
                    Amount (USD)
                  </label>
                  <input
                    id="pay-amount"
                    type="number"
                    min="1"
                    step="0.01"
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    placeholder="e.g. 150.00"
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                  />
                </div>

                <div>
                  <label htmlFor="pay-method" className="block text-xs font-medium text-zinc-600">
                    Method
                  </label>
                  <input
                    id="pay-method"
                    type="text"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                  />
                </div>

                <div>
                  <label htmlFor="pay-date" className="block text-xs font-medium text-zinc-600">
                    Payment Date
                  </label>
                  <input
                    id="pay-date"
                    type="date"
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pay-note" className="block text-xs font-medium text-zinc-600">
                  Reference / Note
                </label>
                <input
                  id="pay-note"
                  type="text"
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder="Optional transfer ID or batch note"
                  className="mt-1 w-full rounded-xl border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                />
              </div>

              <Button
                type="submit"
                variant="primary-dark"
                disabled={savingPayout || producers.length === 0}
              >
                {savingPayout ? "Recording..." : "Record Payout"}
              </Button>
            </form>

            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <h2 className="text-base font-semibold text-[#111214]">
                Recent Producer Payouts
              </h2>
              <div className="mt-4 space-y-2.5">
                {payouts.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No producer payouts logged yet.
                  </p>
                ) : (
                  payouts.slice(0, 8).map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/5 bg-[#F7F7F5] px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#111214]">
                          ${Number(p.amount_usd).toFixed(2)} USD · {p.payment_method}
                        </p>
                        <p className="mt-0.5 text-zinc-500">
                          {formatShortDate(p.paid_at)}
                          {p.reference_note ? ` · ${p.reference_note}` : ""}
                        </p>
                        {p.producer_note && (
                          <p className="mt-1 text-[11px] text-zinc-700">
                            Producer note: {p.producer_note}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            p.status === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : p.status === "disputed"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-amber-500/15 text-amber-800"
                          }`}
                        >
                          {PAYOUT_STATUS_LABELS[p.status]}
                        </span>
                        {p.status === "disputed" && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveDisputedPayout(p.id)}
                            className="text-[11px] font-medium text-red-700 hover:underline cursor-pointer"
                          >
                            Remove Disputed
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
