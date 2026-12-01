"use client";

import { supabase } from "@/utils/supabase/client";
import type { TodoItem } from "@/types/todo";

/**
 * Web Push reminders that arrive while the app is closed.
 *
 * The browser's push subscription is saved to Supabase, and the list of
 * "remind me about this task at this time" is mirrored there for signed-in
 * users. A scheduled Edge Function (supabase/functions/send-reminders) sends
 * the notifications; public/sw.js shows them.
 */

// Public by design: it only identifies this app to the push service.
export const VAPID_PUBLIC_KEY =
  "BM6vUqqX8uF2mHdp-34m-mMmPy3n4XuvX0_YqWHhdA6LYscC0XOpnmkFCGd85Se60660vwGbBLkJv7hlgKohnAs";

/** Remind this long before the deadline (same lead as the in-app reminder). */
export const REMINDER_LEAD_MS = 15 * 60 * 1000;
const MAX_REMINDERS = 200;

export const isPushSupported = (): boolean =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  typeof Notification !== "undefined";

const keyBytes = (base64url: string): Uint8Array => {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
};

const registration = async (): Promise<ServiceWorkerRegistration | null> => {
  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) return null;
  // wait until it can receive pushes, but never hang
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<ServiceWorkerRegistration>((resolve) => setTimeout(() => resolve(existing), 4000)),
  ]);
};

export type PushResult = "enabled" | "unsupported" | "denied" | "failed";

/** Subscribe this device and save the subscription for the signed-in user. */
export async function enablePush(): Promise<PushResult> {
  if (!isPushSupported()) return "unsupported";
  try {
    if (Notification.permission === "default") await Notification.requestPermission();
    if (Notification.permission !== "granted") return "denied";

    const reg = await registration();
    if (!reg) return "unsupported";

    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) as BufferSource,
      }));
    const data = sub.toJSON();
    if (!data.endpoint || !data.keys?.p256dh || !data.keys?.auth) return "failed";

    const { error } = await supabase.rpc("save_push_subscription", {
      p_endpoint: data.endpoint,
      p_p256dh: data.keys.p256dh,
      p_auth: data.keys.auth,
      p_user_agent: navigator.userAgent,
    });
    return error ? "failed" : "enabled";
  } catch (error) {
    console.warn("Push could not be enabled:", error);
    return "failed";
  }
}

/** Stop pushes on this device and clear this account's server-side reminders. */
export async function disablePush(): Promise<void> {
  try {
    await supabase.rpc("sync_reminders", { items: [] });
    if (!isPushSupported()) return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  } catch (error) {
    console.warn("Push could not be disabled:", error);
  }
}

export interface ReminderRow {
  todo_id: string;
  title: string;
  body: string;
  remind_at: string;
}

/** Which reminders the server should hold for this list of tasks. */
export function buildReminders(todos: TodoItem[], title: string, now: number = Date.now()): ReminderRow[] {
  return todos
    .filter((t) => !t.completed && !t.archived && t.deadline > now)
    .sort((a, b) => a.deadline - b.deadline)
    .slice(0, MAX_REMINDERS)
    .map((t) => ({
      todo_id: t.id,
      title,
      body: t.text.slice(0, 300),
      // a task that is already inside the lead window is reminded right away
      remind_at: new Date(Math.max(t.deadline - REMINDER_LEAD_MS, now)).toISOString(),
    }));
}

/** Mirror the reminders to the server. Returns false when it could not be saved. */
export async function syncReminders(rows: ReminderRow[]): Promise<boolean> {
  try {
    const { error } = await supabase.rpc("sync_reminders", { items: rows });
    return !error;
  } catch {
    return false;
  }
}
