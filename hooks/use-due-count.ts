"use client";

import { useEffect, useState } from "react";
import { localUtils } from "@/utils/storage-utils";

export const TODOS_CHANGED_EVENT = "clipbored:todos-changed";

/** Open tasks that are overdue or due before the end of today. */
export const countDue = (todos: unknown, now: Date = new Date()): number => {
  if (!Array.isArray(todos)) return 0;
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  return todos.filter(
    (t) =>
      t &&
      typeof t === "object" &&
      !t.completed &&
      !t.archived &&
      Number(t.deadline) > 0 &&
      Number(t.deadline) <= endOfToday.getTime(),
  ).length;
};

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/**
 * Number of tasks due today or overdue, mirrored onto the installed app's
 * icon badge where the platform supports it. Reads local storage so it works
 * whichever pane is on screen.
 */
export function useDueCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const refresh = () => setCount(countDue(localUtils.get("todos")));
    refresh();
    const timer = setInterval(refresh, 60_000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    window.addEventListener(TODOS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener(TODOS_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const nav = navigator as BadgeNavigator;
    try {
      if (count > 0) void nav.setAppBadge?.(count)?.catch(() => {});
      else void nav.clearAppBadge?.()?.catch(() => {});
    } catch {
      /* badges are a nicety */
    }
  }, [count]);

  return count;
}
