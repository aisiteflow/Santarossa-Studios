"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Search, Wallet } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import {
  ORDER_SOURCE_LABELS,
  PAYOUT_STATUS_LABELS,
  type OrderSource,
  type ProducerEarningRow,
  type ProducerPayoutRow,
  type ProducerRateCardRow,
} from "@/types/database";

function formatUsd(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ProducerEarningsPage() {
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const [earnings, setEarnings] = useState<ProducerEarningRow[]>([]);
  const [payouts, setPayouts] = useState<ProducerPayoutRow[]>([]);
  const [rateCards, setRateCards] = useState<ProducerRateCardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableNotice, setTableNotice] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | OrderSource>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [confirmTarget, setConfirmTarget] = useState<ProducerPayoutRow | null>(null);
  const [confirmNote, setConfirmNote] = useState("");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();

    let earnQuery = supabase
      .from("producer_earnings")
      .select("*")
      .order("earned_at", { ascending: false });
    let payQuery = supabase
      .from("producer_payouts")
      .select("*")
      .order("paid_at", { ascending: false });

    if (profile.role === "producer") {
      earnQuery = earnQuery.eq("producer_id", profile.id);
      payQuery = payQuery.eq("producer_id", profile.id);
    }

    const [earnRes, payRes, rateRes] = await Promise.all([
      earnQuery,
      payQuery,
      supabase
        .from("producer_rate_cards")
        .select("*")
        .eq("is_active", true)
        .order("order_source", { ascending: true })
        .order("duration_seconds", { ascending: true }),
    ]);

    if (earnRes.error || payRes.error) {
      setTableNotice(
        "Earnings tables are awaiting the latest Supabase SQL migration."
      );
    } else {
      setTableNotice(null);
    }

    setEarnings((earnRes.data as ProducerEarningRow[]) || []);
    setPayouts((payRes.data as ProducerPayoutRow[]) || []);
    setRateCards((rateRes.data as ProducerRateCardRow[]) || []);
    setLoading(false);
  }, [profile.id, profile.role]);

  useEffect(() => {
    Promise.resolve().then(() => loadData());

    const supabase = createClient();
    const channel = supabase
      .channel(`producer-earnings-${profile.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "producer_earnings" },
        () => {
          void loadData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "producer_payouts" },
        () => {
          void loadData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadData, profile.id]);

  const summary = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const utcMonthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);

    const totalEarnings = earnings.reduce(
      (sum, row) => sum + Number(row.rate_snapshot_usd || 0),
      0
    );
    const thisMonthEarnings = earnings
      .filter((row) => new Date(row.earned_at).getTime() >= monthStart)
      .reduce((sum, row) => sum + Number(row.rate_snapshot_usd || 0), 0);

    const personalDiscountsUsedThisMonth = earnings.filter(
      (row) =>
        new Date(row.earned_at).getTime() >= utcMonthStart &&
        (row.applied_rate_tier || row.order_source) === "gino_personal"
    ).length;

    const paymentsReceived = payouts
      .filter((p) => p.status !== "disputed")
      .reduce((sum, p) => sum + Number(p.amount_usd || 0), 0);

    const confirmedReceived = payouts
      .filter((p) => p.status === "confirmed")
      .reduce((sum, p) => sum + Number(p.amount_usd || 0), 0);

    const disputedPayouts = payouts.filter((p) => p.status === "disputed");
    const disputedTotal = disputedPayouts.reduce(
      (sum, p) => sum + Number(p.amount_usd || 0),
      0
    );

    const outstandingPayments = Math.max(0, totalEarnings - paymentsReceived);

    return {
      totalEarnings,
      thisMonthEarnings,
      personalDiscountsUsedThisMonth,
      paymentsReceived,
      confirmedReceived,
      disputedTotal,
      disputedCount: disputedPayouts.length,
      outstandingPayments,
      completedCount: earnings.length,
    };
  }, [earnings, payouts]);

  const monthlySeries = useMemo(() => {
    const now = new Date();
    const buckets: {
      key: string;
      label: string;
      clientTotal: number;
      personalTotal: number;
      total: number;
      count: number;
    }[] = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const label = dt.toLocaleDateString("en-US", { month: "short" });
      buckets.push({
        key,
        label,
        clientTotal: 0,
        personalTotal: 0,
        total: 0,
        count: 0,
      });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const item of earnings) {
      const dt = new Date(item.earned_at);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const target = bucketMap.get(key);
      if (!target) continue;
      const amt = Number(item.rate_snapshot_usd || 0);
      if ((item.applied_rate_tier || item.order_source) === "gino_personal") {
        target.personalTotal += amt;
      } else {
        target.clientTotal += amt;
      }
      target.total += amt;
      target.count += 1;
    }

    const maxTotal = Math.max(...buckets.map((b) => b.total), 1);
    return { buckets, maxTotal };
  }, [earnings]);

  const filteredEarnings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return earnings.filter((row) => {
      if (sourceFilter !== "all" && row.order_source !== sourceFilter) {
        return false;
      }
      const earnedMs = new Date(row.earned_at).getTime();
      if (fromMs !== null && earnedMs < fromMs) return false;
      if (toMs !== null && earnedMs > toMs) return false;
      if (q) {
        const hay = `${row.order_number} ${row.project_name} ${row.duration_seconds}s`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [earnings, sourceFilter, dateFrom, dateTo, query]);

  const filteredPayouts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return payouts.filter((p) => {
      const paidMs = new Date(p.paid_at).getTime();
      if (fromMs !== null && paidMs < fromMs) return false;
      if (toMs !== null && paidMs > toMs) return false;
      if (q) {
        const hay = `${p.payment_method} ${p.reference_note} ${p.producer_note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payouts, dateFrom, dateTo, query]);

  const handleConfirmPayout = async (
    payout: ProducerPayoutRow,
    status: "confirmed" | "disputed",
    note: string
  ) => {
    setConfirmingId(payout.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("confirm_producer_payout", {
        p_payout_id: payout.id,
        p_status: status,
        p_note: note.trim(),
      });

      if (error) {
        pushToast({ title: error.message, variant: "warning" });
        return;
      }

      pushToast({
        title:
          status === "confirmed"
            ? "Payment receipt confirmed"
            : "Payment flagged for review",
        variant: status === "confirmed" ? "success" : "warning",
      });
      setConfirmTarget(null);
      setConfirmNote("");
      await loadData();
    } finally {
      setConfirmingId(null);
    }
  };

  const clientRates = rateCards.filter((r) => r.order_source === "client");
  const ginoRates = rateCards.filter((r) => r.order_source === "gino_personal");

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="My Earnings">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Producer Ledger
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5] sm:text-3xl">
              My Earnings & Payouts
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-[#A1A5AC]">
            <span className="rounded-full border border-white/10 bg-[#111317] px-3 py-1.5">
              Client:{" "}
              <strong className="text-[#F7F7F5]">
                {clientRates.length > 0
                  ? clientRates
                      .map((r) => `${r.duration_seconds}s $${Number(r.producer_rate_usd)}`)
                      .join(" · ")
                  : "30s $43 · 45s $57 · 60s $69"}
              </strong>
            </span>
            <span className="rounded-full border border-[#D6B98C]/30 bg-[#111317] px-3 py-1.5">
              Gino Personal (8/mo):{" "}
              <strong className="text-[#D6B98C]">
                {ginoRates.length > 0
                  ? ginoRates
                      .map((r) => `${r.duration_seconds}s $${Number(r.producer_rate_usd)}`)
                      .join(" · ")
                  : "30s $33 · 45s $42 · 60s $59"}
              </strong>{" "}
              <span className="text-[#A1A5AC]">
                · {Math.min(8, summary.personalDiscountsUsedThisMonth)}/8 used this month
              </span>
            </span>
          </div>
        </div>

        {tableNotice && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
            {tableNotice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: "Total Earnings", value: formatUsd(summary.totalEarnings), accent: true },
            { label: "This Month", value: formatUsd(summary.thisMonthEarnings) },
            {
              label: "Received from Gino",
              value: formatUsd(summary.paymentsReceived),
              sub:
                summary.disputedCount > 0
                  ? `${formatUsd(summary.confirmedReceived)} confirmed · ${summary.disputedCount} flagged (${formatUsd(summary.disputedTotal)})`
                  : `${formatUsd(summary.confirmedReceived)} confirmed`,
            },
            { label: "Outstanding Balance", value: formatUsd(summary.outstandingPayments) },
            { label: "Completed Videos", value: String(summary.completedCount) },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111317] p-4 sm:p-5"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#A1A5AC]">
                {card.label}
              </p>
              <p
                className={`mt-2 text-2xl font-semibold ${
                  card.accent ? "text-[#D6B98C]" : "text-[#F7F7F5]"
                }`}
              >
                {loading ? "—" : card.value}
              </p>
              {card.sub && !loading && (
                <p className="mt-1 text-[11px] text-[#A1A5AC]">{card.sub}</p>
              )}
            </div>
          ))}
        </div>

        {/* Monthly Earnings Chart */}
        <section className="rounded-2xl border border-white/10 bg-[#111317] p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-[#F7F7F5]">
                Monthly Earnings (Last 6 Months)
              </h2>
              <p className="text-xs text-[#A1A5AC]">
                Historical snapshots locked at order completion date.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#A1A5AC]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F7F7F5]" />
                Client Orders
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D6B98C]" />
                Gino Personal
              </span>
            </div>
          </div>

          {loading ? (
            <Skeleton dark className="mt-6 h-44 rounded-xl" />
          ) : earnings.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-xs text-[#A1A5AC]">
              Monthly earnings chart will populate automatically once assigned orders are marked completed.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-6 items-end gap-3 pt-4 sm:gap-5">
              {monthlySeries.buckets.map((bucket) => {
                const clientPct = (bucket.clientTotal / monthlySeries.maxTotal) * 100;
                const personalPct = (bucket.personalTotal / monthlySeries.maxTotal) * 100;
                return (
                  <div key={bucket.key} className="flex flex-col items-center gap-2">
                    <span className="text-[11px] font-medium text-[#F7F7F5]">
                      ${bucket.total.toFixed(0)}
                    </span>
                    <div className="flex h-36 w-full max-w-12 flex-col justify-end overflow-hidden rounded-lg bg-white/5 p-1">
                      {bucket.personalTotal > 0 && (
                        <div
                          style={{ height: `${Math.max(4, personalPct)}%` }}
                          className="w-full rounded-sm bg-[#D6B98C] transition-all duration-300"
                          title={`Gino Personal: $${bucket.personalTotal.toFixed(2)}`}
                        />
                      )}
                      {bucket.clientTotal > 0 && (
                        <div
                          style={{ height: `${Math.max(4, clientPct)}%` }}
                          className="mt-0.5 w-full rounded-sm bg-[#F7F7F5] transition-all duration-300"
                          title={`Client Orders: $${bucket.clientTotal.toFixed(2)}`}
                        />
                      )}
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-medium text-[#A1A5AC]">
                        {bucket.label}
                      </p>
                      <p className="text-[10px] text-[#A1A5AC]/70">
                        {bucket.count} vid{bucket.count === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Search & Date Filters */}
        <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111317] p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5AC]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order number, project, transfer note..."
              className="h-10 w-full rounded-full border border-white/10 bg-[#090A0C] pl-10 pr-4 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/60 focus:border-[#D6B98C] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter earnings by order source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as "all" | OrderSource)}
            className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-4 text-xs font-medium text-[#F7F7F5]"
          >
            <option value="all">All Order Sources</option>
            <option value="client">Client Orders ($43 / $57 / $69)</option>
            <option value="gino_personal">Gino Personal ($33 / $42 / $59)</option>
          </select>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A5AC]">
            <input
              aria-label="Filter from date"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3 text-xs text-[#F7F7F5]"
            />
            <span>to</span>
            <input
              aria-label="Filter to date"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3 text-xs text-[#F7F7F5]"
            />
            {(query || sourceFilter !== "all" || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSourceFilter("all");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-2 text-xs font-medium text-[#D6B98C] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          {/* Completed Video Earnings Ledger */}
          <section className="space-y-3 xl:col-span-3">
            <h2 className="text-lg font-semibold text-[#F7F7F5]">
              Completed Order Earnings ({filteredEarnings.length})
            </h2>

            {loading ? (
              <Skeleton dark className="h-48 rounded-2xl" />
            ) : filteredEarnings.length === 0 ? (
              <EmptyState
                theme="dark"
                icon={<Wallet className="h-5 w-5" />}
                title="No completed earnings match"
                description="Completed orders assigned to you calculate your rate automatically and appear here."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111317]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-[#A1A5AC]">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Length</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Earned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredEarnings.map((row) => (
                        <tr key={row.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-[#F7F7F5]">
                              {row.project_name}
                            </p>
                            <p className="font-mono text-[11px] text-[#D6B98C]">
                              {row.order_number}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#A1A5AC]">
                            <span>{ORDER_SOURCE_LABELS[row.order_source]}</span>
                            {row.order_source === "gino_personal" &&
                              row.applied_rate_tier === "client" && (
                                <span className="mt-0.5 block text-[10px] text-[#D6B98C]">
                                  Standard rate (8/mo limit reached)
                                </span>
                              )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#F7F7F5]">
                            {row.duration_seconds}s
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#A1A5AC]">
                            {formatShortDate(row.earned_at)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-[#F7F7F5]">
                            {formatUsd(Number(row.rate_snapshot_usd))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Payment History from Gino */}
          <section className="space-y-3 xl:col-span-2">
            <h2 className="text-lg font-semibold text-[#F7F7F5]">
              Payments from Gino ({filteredPayouts.length})
            </h2>

            {loading ? (
              <Skeleton dark className="h-48 rounded-2xl" />
            ) : filteredPayouts.length === 0 ? (
              <EmptyState
                theme="dark"
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No payments recorded yet"
                description="Partial or full transfers logged by Gino will appear here for confirmation."
              />
            ) : (
              <div className="space-y-3">
                {filteredPayouts.map((payout) => (
                  <div
                    key={payout.id}
                    className="rounded-2xl border border-white/10 bg-[#111317] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-semibold text-[#F7F7F5]">
                          {formatUsd(Number(payout.amount_usd))}
                        </p>
                        <p className="text-xs text-[#A1A5AC]">
                          {formatShortDate(payout.paid_at)} · {payout.payment_method}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          payout.status === "confirmed"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : payout.status === "disputed"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-[#D6B98C]/15 text-[#D6B98C]"
                        }`}
                      >
                        {PAYOUT_STATUS_LABELS[payout.status]}
                      </span>
                    </div>

                    {payout.reference_note && (
                      <p className="text-xs text-[#A1A5AC]">
                        Ref: {payout.reference_note}
                      </p>
                    )}

                    {payout.producer_note && (
                      <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-[#F7F7F5]">
                        Note: {payout.producer_note}
                      </p>
                    )}

                    {payout.status === "sent" &&
                      profile.role === "producer" &&
                      payout.producer_id === profile.id && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="primary-light"
                          disabled={confirmingId === payout.id}
                          onClick={() => {
                            setConfirmTarget(payout);
                            setConfirmNote("");
                          }}
                        >
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                          Confirm Receipt
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Confirm Payment Receipt"
        subtitle={
          confirmTarget
            ? `${formatUsd(Number(confirmTarget.amount_usd))} · ${formatShortDate(confirmTarget.paid_at)}`
            : undefined
        }
        theme="dark"
      >
        {confirmTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#A1A5AC]">
              Confirm once funds from {confirmTarget.payment_method} are received, or flag an issue if the amount does not match.
            </p>
            <div>
              <label
                htmlFor="payout-confirm-note"
                className="block text-xs font-medium text-[#A1A5AC]"
              >
                Optional Note
              </label>
              <input
                id="payout-confirm-note"
                type="text"
                value={confirmNote}
                onChange={(e) => setConfirmNote(e.target.value)}
                placeholder="e.g. Received in Wise account"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F7F7F5]"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <Button
                variant="secondary-dark"
                size="sm"
                disabled={confirmingId === confirmTarget.id}
                onClick={() =>
                  handleConfirmPayout(confirmTarget, "disputed", confirmNote)
                }
              >
                Flag Discrepancy
              </Button>
              <Button
                variant="primary-light"
                size="sm"
                disabled={confirmingId === confirmTarget.id}
                onClick={() =>
                  handleConfirmPayout(confirmTarget, "confirmed", confirmNote)
                }
              >
                {confirmingId === confirmTarget.id
                  ? "Confirming..."
                  : "Confirm Received"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
