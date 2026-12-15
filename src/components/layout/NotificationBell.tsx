"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { NotificationRow, UserRole } from "@/types/database";

export function NotificationBell({
  userId,
  role,
  theme = "light",
}: {
  userId: string;
  role: UserRole;
  theme?: "light" | "dark";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);

  const loadNotifications = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (data) setItems(data as NotificationRow[]);
  }, [userId]);

  useEffect(() => {
    Promise.resolve().then(() => loadNotifications());
  }, [loadNotifications]);

  const unreadCount = items.filter((i) => !i.read).length;
  const isDark = theme === "dark";

  const markAllRead = async () => {
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("recipient_id", userId)
      .eq("read", false);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleOpenItem = async (item: NotificationRow) => {
    if (!item.read) {
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", item.id);
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
    }
    setOpen(false);
    if (item.order_id) {
      const dest =
        role === "producer"
          ? `/producer/orders/${item.order_id}`
          : role === "worker"
          ? `/worker/orders/${item.order_id}`
          : role === "admin"
          ? `/admin/orders`
          : `/dashboard/projects/${item.order_id}`;
      router.push(dest);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          loadNotifications();
        }}
        aria-label="Open notifications"
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
          isDark
            ? "border-white/12 bg-white/[0.04] text-[#F7F7F5] hover:bg-white/10"
            : "border-black/10 bg-white text-[#111214] hover:bg-zinc-50"
        }`}
      >
        <Bell className="h-4 w-4" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D6B98C] px-1 text-[10px] font-bold text-[#090A0C]">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            className={`absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border shadow-2xl ${
              isDark
                ? "border-white/12 bg-[#111317] text-[#F7F7F5]"
                : "border-black/10 bg-white text-[#111214]"
            }`}
          >
            <div
              className={`flex items-center justify-between border-b px-4 py-3 ${
                isDark ? "border-white/10" : "border-black/10"
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-wider">
                Notifications
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs text-[#D6B98C] hover:underline cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-black/5">
              {items.length === 0 ? (
                <p
                  className={`px-4 py-6 text-center text-xs ${
                    isDark ? "text-[#A1A5AC]" : "text-zinc-500"
                  }`}
                >
                  No notifications yet.
                </p>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                      isDark
                        ? "hover:bg-white/[0.04] border-white/5"
                        : "hover:bg-zinc-50 border-zinc-100"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        item.read ? "bg-transparent" : "bg-[#D6B98C]"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-snug">{item.title}</p>
                      {item.body && (
                        <p
                          className={`mt-0.5 text-xs leading-relaxed ${
                            isDark ? "text-[#A1A5AC]" : "text-zinc-600"
                          }`}
                        >
                          {item.body}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
