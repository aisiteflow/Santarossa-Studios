"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, Clapperboard, Users } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type {
  OrderRow,
  ProducerEarningRow,
  ProducerPayoutRow,
} from "@/types/database";

export default function ProducerOverviewPage() {
  const profile = useWorkspaceProfile();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [earnings, setEarnings] = useState<ProducerEarningRow[]>([]);
  const [payouts, setPayouts] = useState<ProducerPayoutRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadOverview() {
      let ordQuery = supabase
        .from("orders")
        .select(
          "id, order_number, client_id, assigned_producer_id, project_name, business_name, category, package_id, duration_seconds, format, request_additional_formats, language, idea_description, no_script_need_creation, storyline_or_script, creative_style, music_option, voiceover_option, call_to_action, special_instructions, reference_link, status, payment_status, order_source, revisions_used, created_at, updated_at, completed_at"
        )
        .neq("status", "cancelled")
        .order("updated_at", { ascending: false });

      let earnQuery = supabase.from("producer_earnings").select("*");
      let payQuery = supabase.from("producer_payouts").select("*");

      if (profile.role === "producer") {
        ordQuery = ordQuery.eq("assigned_producer_id", profile.id);
        earnQuery = earnQuery.eq("producer_id", profile.id);
        payQuery = payQuery.eq("producer_id", profile.id);
      }

      const [ordRes, earnRes, payRes] = await Promise.all([
        ordQuery,
        earnQuery,
        payQuery,
      ]);

      if (!active) return;
      setOrders((ordRes.data as OrderRow[]) || []);
      setEarnings((earnRes.data as ProducerEarningRow[]) || []);
      setPayouts((payRes.data as ProducerPayoutRow[]) || []);
      setLoading(false);
    }

    void loadOverview();

    return () => {
      active = false;
    };
  }, [profile.id, profile.role]);

  const metrics = useMemo(() => {
    const activeCount = orders.filter(
      (o) =>
        o.status === "submitted" ||
        o.status === "in_production" ||
        o.status === "ready_for_review"
    ).length;
    const revisionsCount = orders.filter(
      (o) => o.status === "revision_requested"
    ).length;
    const completedCount = orders.filter((o) => o.status === "completed").length;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const thisMonthEarnings = earnings
      .filter((e) => new Date(e.earned_at).getTime() >= monthStart)
      .reduce((sum, e) => sum + Number(e.rate_snapshot_usd || 0), 0);

    const totalEarned = earnings.reduce(
      (sum, e) => sum + Number(e.rate_snapshot_usd || 0),
      0
    );
    const totalReceived = payouts
      .filter((p) => p.status !== "disputed")
      .reduce((sum, p) => sum + Number(p.amount_usd || 0), 0);
    const outstanding = Math.max(0, totalEarned - totalReceived);

    return {
      activeCount,
      revisionsCount,
      completedCount,
      thisMonthEarnings,
      outstanding,
    };
  }, [orders, earnings, payouts]);

  const recentActiveOrders = useMemo(
    () => orders.filter((o) => o.status !== "completed").slice(0, 5),
    [orders]
  );

  const canViewAnalytics =
    profile.role === "admin" || Boolean(profile.analytics_access_approved);

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="Producer Overview">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Production Workspace
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5] sm:text-3xl">
              Welcome back, {profile.full_name || "Waqas"}
            </h1>
          </div>

          <Button href="/producer/orders" variant="primary-light" size="sm">
            Open Assigned Orders
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: "Active Queue", value: String(metrics.activeCount) },
            { label: "Revisions Open", value: String(metrics.revisionsCount) },
            { label: "Completed Videos", value: String(metrics.completedCount) },
            {
              label: "This Month Earnings",
              value: `$${metrics.thisMonthEarnings.toFixed(0)}`,
              accent: true,
            },
            {
              label: "Outstanding Balance",
              value: `$${metrics.outstanding.toFixed(0)}`,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-[#111317] p-4 sm:p-5"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#A1A5AC]">
                {stat.label}
              </p>
              <p
                className={`mt-2 text-2xl font-semibold ${
                  stat.accent ? "text-[#D6B98C]" : "text-[#F7F7F5]"
                }`}
              >
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            href="/producer/orders"
            className="group rounded-2xl border border-white/10 bg-[#111317] p-5 transition hover:border-white/25"
          >
            <div className="flex items-center justify-between">
              <Clapperboard className="h-5 w-5 text-[#D6B98C]" />
              <ArrowRight className="h-4 w-4 text-[#A1A5AC] transition group-hover:translate-x-0.5 group-hover:text-[#F7F7F5]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-[#F7F7F5]">
              Assigned Orders
            </h2>
            <p className="mt-1 text-xs text-[#A1A5AC]">
              Review briefs, download assets, update status, and upload deliveries.
            </p>
          </Link>

          <Link
            href="/producer/earnings"
            className="group rounded-2xl border border-white/10 bg-[#111317] p-5 transition hover:border-white/25"
          >
            <div className="flex items-center justify-between">
              <BarChart3 className="h-5 w-5 text-[#D6B98C]" />
              <ArrowRight className="h-4 w-4 text-[#A1A5AC] transition group-hover:translate-x-0.5 group-hover:text-[#F7F7F5]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-[#F7F7F5]">
              My Earnings
            </h2>
            <p className="mt-1 text-xs text-[#A1A5AC]">
              Track completed payouts, historical rates, and confirm transfers from Gino.
            </p>
          </Link>

          <Link
            href={canViewAnalytics ? "/producer/analytics" : "/producer/completed"}
            className="group rounded-2xl border border-white/10 bg-[#111317] p-5 transition hover:border-white/25"
          >
            <div className="flex items-center justify-between">
              {canViewAnalytics ? (
                <Users className="h-5 w-5 text-[#D6B98C]" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-[#D6B98C]" />
              )}
              <ArrowRight className="h-4 w-4 text-[#A1A5AC] transition group-hover:translate-x-0.5 group-hover:text-[#F7F7F5]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-[#F7F7F5]">
              {canViewAnalytics ? "Client Analytics" : "Completed Deliveries"}
            </h2>
            <p className="mt-1 text-xs text-[#A1A5AC]">
              {canViewAnalytics
                ? "Monitor registered clients, active sessions, and verified spend."
                : "Inspect completed productions and final video deliverables."}
            </p>
          </Link>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F7F7F5]">
              Recent Active Productions
            </h2>
            <Link
              href="/producer/orders"
              className="text-xs font-medium text-[#D6B98C] hover:underline"
            >
              View full queue →
            </Link>
          </div>

          {loading ? (
            <Skeleton dark className="h-44 rounded-2xl" />
          ) : recentActiveOrders.length === 0 ? (
            <EmptyState
              theme="dark"
              icon={<Clapperboard className="h-5 w-5" />}
              title="Queue is clear"
              description="New client or Gino personal orders assigned to you will appear here automatically."
              actionLabel="Check Completed"
              actionHref="/producer/completed"
            />
          ) : (
            <div className="space-y-3">
              {recentActiveOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111317] p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#D6B98C]">
                        {ord.order_number}
                      </span>
                      <OrderStatusBadge status={ord.status} theme="dark" />
                    </div>
                    <h3 className="text-base font-semibold text-[#F7F7F5]">
                      {ord.project_name}
                    </h3>
                    <p className="text-xs text-[#A1A5AC]">
                      {ord.business_name} · {ord.duration_seconds}s · {ord.format} · Updated{" "}
                      {formatShortDate(ord.updated_at)}
                    </p>
                  </div>

                  <Button
                    href={`/producer/orders/${ord.id}`}
                    variant="secondary-dark"
                    size="sm"
                  >
                    Open Desk
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
