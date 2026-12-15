"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, ShieldAlert, Users } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { CustomerTierBadge, OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/StatusBadge";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { createClient } from "@/lib/supabase/client";
import { formatShortDate } from "@/lib/format";
import type { OrderRow, ProfileRow, VerifiedPaymentRow } from "@/types/database";

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

type ActivityFilter = "all" | "online_now" | "active_24h" | "active_7d" | "inactive";
type SpendingFilter = "all" | "zero" | "under_200" | "200_500" | "over_500";
type CustomerTypeFilter = "all" | "never_purchased" | "paying" | "monthly" | "repeat";

function formatRelativeActivity(
  iso: string | null | undefined,
  nowMs: number
): {
  online: boolean;
  label: string;
} {
  if (!iso || nowMs === 0) {
    return { online: false, label: iso ? formatShortDate(iso) : "No recent activity" };
  }
  const diffMs = Math.max(0, nowMs - new Date(iso).getTime());
  if (diffMs <= ONLINE_WINDOW_MS) {
    return { online: true, label: "Online now" };
  }
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) {
    return { online: false, label: `${mins}m ago` };
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return { online: false, label: `${hours}h ago` };
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return { online: false, label: `${days}d ago` };
  }
  return { online: false, label: formatShortDate(iso) };
}

interface EnrichedCustomer {
  profile: ProfileRow;
  orders: OrderRow[];
  verifiedPayments: VerifiedPaymentRow[];
  verifiedSpend: number;
  verifiedCount: number;
  isOnline: boolean;
  activityLabel: string;
  isPaying: boolean;
  isMonthly: boolean;
  isRepeat: boolean;
  neverPurchased: boolean;
}

export default function ProducerClientAnalyticsPage() {
  const profile = useWorkspaceProfile();
  const isAuthorized =
    profile.role === "admin" || Boolean(profile.analytics_access_approved);

  const [clients, setClients] = useState<ProfileRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [verifiedPayments, setVerifiedPayments] = useState<VerifiedPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [nowMs, setNowMs] = useState<number>(0);

  const [query, setQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [spendingFilter, setSpendingFilter] = useState<SpendingFilter>("all");
  const [typeFilter, setTypeFilter] = useState<CustomerTypeFilter>("all");

  const [historyClientId, setHistoryClientId] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const [clientRes, ordRes, payRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "client")
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("verified_payments")
        .select("*")
        .order("verified_at", { ascending: false }),
    ]);

    setClients((clientRes.data as ProfileRow[]) || []);
    setOrders((ordRes.data as OrderRow[]) || []);
    setVerifiedPayments((payRes.data as VerifiedPaymentRow[]) || []);
    setNowMs(Date.now());
    setLastSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    setLoading(false);
  }, [isAuthorized]);

  useEffect(() => {
    Promise.resolve().then(() => loadAnalytics());
    if (!isAuthorized) return;

    const supabase = createClient();
    const channel = supabase
      .channel("producer-client-analytics-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          void loadAnalytics();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void loadAnalytics();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "verified_payments" },
        () => {
          void loadAnalytics();
        }
      )
      .subscribe();

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);

    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [isAuthorized, loadAnalytics]);

  const enrichedCustomers = useMemo<EnrichedCustomer[]>(() => {
    const ordersByClient = new Map<string, OrderRow[]>();
    for (const ord of orders) {
      const list = ordersByClient.get(ord.client_id) || [];
      list.push(ord);
      ordersByClient.set(ord.client_id, list);
    }

    const paymentsByClient = new Map<string, VerifiedPaymentRow[]>();
    for (const pay of verifiedPayments) {
      if (pay.status !== "verified") continue;
      const list = paymentsByClient.get(pay.client_id) || [];
      list.push(pay);
      paymentsByClient.set(pay.client_id, list);
    }

    return clients.map((client) => {
      const clientOrders = ordersByClient.get(client.id) || [];
      const clientPayments = paymentsByClient.get(client.id) || [];
      const verifiedSpend = clientPayments.reduce(
        (sum, p) => sum + Number(p.amount_usd || 0),
        0
      );
      const activity = formatRelativeActivity(client.last_active_at, nowMs);
      const isMonthly = client.customer_tier === "monthly";
      const isPaying =
        clientPayments.length > 0 ||
        client.customer_tier === "paid" ||
        client.customer_tier === "monthly";
      const isRepeat = clientPayments.length >= 2 || clientOrders.length >= 2;
      const neverPurchased = clientPayments.length === 0 && clientOrders.length === 0;

      return {
        profile: client,
        orders: clientOrders,
        verifiedPayments: clientPayments,
        verifiedSpend,
        verifiedCount: clientPayments.length,
        isOnline: activity.online,
        activityLabel: activity.label,
        isPaying,
        isMonthly,
        isRepeat,
        neverPurchased,
      };
    });
  }, [clients, orders, verifiedPayments, nowMs]);

  const kpis = useMemo(() => {
    const todayStart = new Date(nowMs || 0);
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = nowMs === 0 ? Number.MAX_SAFE_INTEGER : todayStart.getTime();

    const totalRegistered = enrichedCustomers.length;
    const onlineNow = enrichedCustomers.filter((c) => c.isOnline).length;
    const newToday = enrichedCustomers.filter(
      (c) => new Date(c.profile.created_at).getTime() >= todayMs
    ).length;
    const neverPurchased = enrichedCustomers.filter((c) => c.neverPurchased).length;
    const payingCustomers = enrichedCustomers.filter((c) => c.isPaying).length;
    const monthlySubscribers = enrichedCustomers.filter((c) => c.isMonthly).length;
    const repeatCustomers = enrichedCustomers.filter((c) => c.isRepeat).length;
    const totalSpending = enrichedCustomers.reduce(
      (sum, c) => sum + c.verifiedSpend,
      0
    );

    return {
      totalRegistered,
      onlineNow,
      newToday,
      neverPurchased,
      payingCustomers,
      monthlySubscribers,
      repeatCustomers,
      totalSpending,
    };
  }, [enrichedCustomers, nowMs]);

  const countryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of clients) {
      const val = (c.country || "").trim();
      if (val) set.add(val);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [clients]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();

    return enrichedCustomers.filter((item) => {
      const cCountry = (item.profile.country || "").trim();

      if (countryFilter === "__unspecified") {
        if (cCountry !== "") return false;
      } else if (countryFilter !== "all" && cCountry !== countryFilter) {
        return false;
      }

      if (activityFilter !== "all") {
        const activeMs = item.profile.last_active_at
          ? new Date(item.profile.last_active_at).getTime()
          : 0;
        if (activityFilter === "online_now" && !item.isOnline) return false;
        if (activityFilter === "active_24h" && nowMs - activeMs > 86_400_000) return false;
        if (activityFilter === "active_7d" && nowMs - activeMs > 7 * 86_400_000) return false;
        if (activityFilter === "inactive" && activeMs > 0 && nowMs - activeMs <= 7 * 86_400_000) {
          return false;
        }
      }

      if (spendingFilter === "zero" && item.verifiedSpend > 0) return false;
      if (
        spendingFilter === "under_200" &&
        (item.verifiedSpend <= 0 || item.verifiedSpend >= 200)
      ) {
        return false;
      }
      if (
        spendingFilter === "200_500" &&
        (item.verifiedSpend < 200 || item.verifiedSpend > 500)
      ) {
        return false;
      }
      if (spendingFilter === "over_500" && item.verifiedSpend <= 500) return false;

      if (typeFilter === "never_purchased" && !item.neverPurchased) return false;
      if (typeFilter === "paying" && !item.isPaying) return false;
      if (typeFilter === "monthly" && !item.isMonthly) return false;
      if (typeFilter === "repeat" && !item.isRepeat) return false;

      if (q) {
        const hay = `${item.profile.full_name} ${item.profile.email} ${item.profile.business_name} ${cCountry}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    enrichedCustomers,
    query,
    countryFilter,
    activityFilter,
    spendingFilter,
    typeFilter,
    nowMs,
  ]);

  const activeCustomer = useMemo(
    () =>
      historyClientId
        ? enrichedCustomers.find((c) => c.profile.id === historyClientId) || null
        : null,
    [enrichedCustomers, historyClientId]
  );

  if (!isAuthorized) {
    return (
      <WorkspaceShell role="producer" profile={profile} pageTitle="Client Analytics">
        <EmptyState
          theme="dark"
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Analytics access requires admin approval"
          description="Personal customer records are restricted to authorized staff accounts approved by Gino."
          actionLabel="Back to Overview"
          actionHref="/producer"
        />
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell role="producer" profile={profile} pageTitle="Client Analytics">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
                Staff Analytics
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live{lastSyncedAt ? ` · ${lastSyncedAt}` : ""}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F7F7F5] sm:text-3xl">
              Client Analytics
            </h1>
          </div>

          <Button
            variant="secondary-dark"
            size="sm"
            onClick={() => void loadAnalytics()}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        {/* 8 Real-Data KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total Registered", value: String(kpis.totalRegistered) },
            { label: "Online Now", value: String(kpis.onlineNow), highlight: "emerald" },
            { label: "New Today", value: String(kpis.newToday) },
            { label: "Never Purchased", value: String(kpis.neverPurchased) },
            { label: "Paying Customers", value: String(kpis.payingCustomers) },
            { label: "Monthly Subscribers", value: String(kpis.monthlySubscribers) },
            { label: "Repeat Customers", value: String(kpis.repeatCustomers) },
            {
              label: "Verified Spending",
              value: `$${kpis.totalSpending.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`,
              highlight: "gold",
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
                  stat.highlight === "gold"
                    ? "text-[#D6B98C]"
                    : stat.highlight === "emerald"
                    ? "text-emerald-400"
                    : "text-[#F7F7F5]"
                }`}
              >
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <section className="rounded-2xl border border-white/10 bg-[#111317] p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5AC]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search customer name, email, business, country..."
                className="h-10 w-full rounded-full border border-white/10 bg-[#090A0C] pl-10 pr-4 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/60 focus:border-[#D6B98C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <select
                aria-label="Filter by country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3.5 text-xs font-medium text-[#F7F7F5]"
              >
                <option value="all">All Countries</option>
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__unspecified">Unspecified</option>
              </select>

              <select
                aria-label="Filter by activity"
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
                className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3.5 text-xs font-medium text-[#F7F7F5]"
              >
                <option value="all">Any Activity</option>
                <option value="online_now">Online Now (5m)</option>
                <option value="active_24h">Active Last 24h</option>
                <option value="active_7d">Active Last 7d</option>
                <option value="inactive">Inactive 7d+</option>
              </select>

              <select
                aria-label="Filter by spending"
                value={spendingFilter}
                onChange={(e) => setSpendingFilter(e.target.value as SpendingFilter)}
                className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3.5 text-xs font-medium text-[#F7F7F5]"
              >
                <option value="all">All Spending</option>
                <option value="zero">$0 Spend</option>
                <option value="under_200">$1 – $199</option>
                <option value="200_500">$200 – $500</option>
                <option value="over_500">$500+</option>
              </select>

              <select
                aria-label="Filter by customer type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as CustomerTypeFilter)}
                className="h-10 rounded-full border border-white/10 bg-[#090A0C] px-3.5 text-xs font-medium text-[#F7F7F5]"
              >
                <option value="all">All Types</option>
                <option value="never_purchased">Never Purchased</option>
                <option value="paying">Paying Customers</option>
                <option value="monthly">Monthly Subscribers</option>
                <option value="repeat">Repeat Customers</option>
              </select>
            </div>
          </div>
        </section>

        {/* Customer Directory */}
        {loading ? (
          <Skeleton dark className="h-64 rounded-2xl" />
        ) : filteredCustomers.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={<Users className="h-5 w-5" />}
            title="No matching customers"
            description="Registered client profiles matching your active filters will appear here in real time."
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#111317] lg:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-[#A1A5AC]">
                    <tr>
                      <th className="px-4 py-3.5">Customer</th>
                      <th className="px-4 py-3.5">Business & Country</th>
                      <th className="px-4 py-3.5">Type & Consent</th>
                      <th className="px-4 py-3.5">Activity</th>
                      <th className="px-4 py-3.5">Registered</th>
                      <th className="px-4 py-3.5 text-right">Verified Spend</th>
                      <th className="px-4 py-3.5 text-right">History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredCustomers.map((item) => (
                      <tr key={item.profile.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[#F7F7F5]">
                            {item.profile.full_name || "Unnamed Client"}
                          </p>
                          <p className="text-xs text-[#A1A5AC]">
                            {item.profile.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-sm text-[#F7F7F5]">
                            {item.profile.business_name || "—"}
                          </p>
                          <p className="text-xs text-[#A1A5AC]">
                            {item.profile.country || "Country unspecified"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <CustomerTierBadge
                              tier={item.profile.customer_tier}
                              theme="dark"
                            />
                            {item.isRepeat && (
                              <span className="rounded-full bg-[#D6B98C]/15 px-2 py-0.5 text-[10px] font-semibold text-[#D6B98C]">
                                Repeat
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#A1A5AC]">
                            Marketing:{" "}
                            {item.profile.marketing_consent ? "Opted In" : "No"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              item.isOnline ? "font-semibold text-emerald-400" : "text-[#A1A5AC]"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.isOnline ? "bg-emerald-400" : "bg-white/20"
                              }`}
                            />
                            {item.activityLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#A1A5AC]">
                          {formatShortDate(item.profile.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <p className="font-semibold text-[#F7F7F5]">
                            ${item.verifiedSpend.toFixed(2)}
                          </p>
                          <p className="text-[11px] text-[#A1A5AC]">
                            {item.orders.length} order{item.orders.length === 1 ? "" : "s"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setHistoryClientId(item.profile.id)}
                            className="text-xs font-semibold text-[#D6B98C] hover:underline cursor-pointer"
                          >
                            View ({item.orders.length})
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="space-y-3 lg:hidden">
              {filteredCustomers.map((item) => (
                <div
                  key={item.profile.id}
                  className="rounded-2xl border border-white/10 bg-[#111317] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#F7F7F5]">
                        {item.profile.full_name || "Unnamed Client"}
                      </p>
                      <p className="truncate text-xs text-[#A1A5AC]">
                        {item.profile.email}
                      </p>
                      <p className="mt-1 text-xs text-[#A1A5AC]">
                        {item.profile.business_name || "—"} ·{" "}
                        {item.profile.country || "Country unspecified"}
                      </p>
                    </div>
                    <CustomerTierBadge tier={item.profile.customer_tier} theme="dark" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] p-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase text-[#A1A5AC]">Status</p>
                      <p
                        className={`mt-0.5 font-medium ${
                          item.isOnline ? "text-emerald-400" : "text-[#F7F7F5]"
                        }`}
                      >
                        {item.activityLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#A1A5AC]">Spend</p>
                      <p className="mt-0.5 font-semibold text-[#F7F7F5]">
                        ${item.verifiedSpend.toFixed(0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#A1A5AC]">Marketing</p>
                      <p className="mt-0.5 text-[#F7F7F5]">
                        {item.profile.marketing_consent ? "Opted In" : "No"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A1A5AC]">
                      Joined {formatShortDate(item.profile.created_at)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHistoryClientId(item.profile.id)}
                      className="font-semibold text-[#D6B98C] hover:underline cursor-pointer"
                    >
                      Order History ({item.orders.length}) →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(activeCustomer)}
        onClose={() => setHistoryClientId(null)}
        title={activeCustomer?.profile.full_name || activeCustomer?.profile.email}
        subtitle={
          activeCustomer
            ? `${activeCustomer.profile.business_name || "Independent"} · ${activeCustomer.profile.country || "Country unspecified"}`
            : undefined
        }
        theme="dark"
      >
        {activeCustomer && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#090A0C] p-3.5 text-xs">
              <div>
                <p className="text-[#A1A5AC]">Verified Spend</p>
                <p className="mt-1 font-semibold text-[#D6B98C]">
                  ${activeCustomer.verifiedSpend.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[#A1A5AC]">Total Orders</p>
                <p className="mt-1 font-semibold text-[#F7F7F5]">
                  {activeCustomer.orders.length}
                </p>
              </div>
              <div>
                <p className="text-[#A1A5AC]">Marketing</p>
                <p className="mt-1 font-semibold text-[#F7F7F5]">
                  {activeCustomer.profile.marketing_consent ? "Opted In" : "Opted Out"}
                </p>
              </div>
            </div>

            {activeCustomer.orders.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#A1A5AC]">
                This customer has registered but has not placed any orders yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeCustomer.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#090A0C] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#F7F7F5]">
                        {ord.project_name}
                      </p>
                      <p className="text-[#A1A5AC]">
                        {ord.order_number} · {ord.duration_seconds}s · {formatShortDate(ord.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PaymentStatusBadge status={ord.payment_status} theme="dark" />
                      <OrderStatusBadge status={ord.status} theme="dark" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </WorkspaceShell>
  );
}
