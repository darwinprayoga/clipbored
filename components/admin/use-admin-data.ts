"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminListRequests,
  adminListUsers,
} from "@/utils/subscription-utils";
import type { AdminUserRow, SubscriptionRequest } from "@/types/subscription";
import { errMessage } from "./format";

const REFRESH_MS = 30_000;

/** Loads admin data only while `enabled`; auto-refreshes while the tab is visible. */
export function useAdminData(enabled: boolean) {
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled || inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const [r, u] = await Promise.all([adminListRequests(), adminListUsers()]);
      setRequests(r);
      setUsers(u);
      setError(null);
      setLoaded(true);
    } catch (e) {
      setError(errMessage(e));
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [enabled, refresh]);

  return { requests, users, loading, loaded, error, refresh };
}
