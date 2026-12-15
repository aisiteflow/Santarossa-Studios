"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const HEARTBEAT_INTERVAL_MS = 120_000;

export function ActivityTracker() {
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const pingActivity = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        await supabase.rpc("touch_user_activity", { p_country: null });
      } catch {
        // Ignore silently if optional migration has not been applied yet.
      }
    };

    void pingActivity();

    const intervalId = window.setInterval(() => {
      void pingActivity();
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void pingActivity();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
}
