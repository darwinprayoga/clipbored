import { useEffect, useRef } from "react";
import type { TodoItem } from "@/types/todo";
import { localUtils } from "@/utils/storage-utils";

const LEAD_MS = 15 * 60 * 1000; // remind this long before the deadline
const CHECK_EVERY_MS = 30 * 1000;
const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;

interface Options {
  enabled: boolean;
  onDue: (todo: TodoItem) => void;
}

/**
 * In-app deadline reminders: while the app is open (even in a background tab)
 * each open task is announced once when it is due within 15 minutes. A system
 * notification is added when the browser permission was granted.
 */
export function useDeadlineReminders(todos: TodoItem[], { enabled, onDue }: Options) {
  const todosRef = useRef(todos);
  todosRef.current = todos;
  const onDueRef = useRef(onDue);
  onDueRef.current = onDue;

  useEffect(() => {
    if (!enabled) return;

    const check = () => {
      const now = Date.now();
      const reminded: Record<string, number> = localUtils.get("remindedIds") ?? {};
      let changed = false;

      for (const todo of todosRef.current) {
        if (todo.completed || todo.archived || !todo.deadline) continue;
        const key = `${todo.id}:${todo.deadline}`;
        const untilDue = todo.deadline - now;
        if (reminded[key] || untilDue > LEAD_MS) continue;
        reminded[key] = now;
        changed = true;
        onDueRef.current(todo);
      }

      // forget old entries so the list cannot grow forever
      for (const [key, at] of Object.entries(reminded)) {
        if (now - at > FORGET_AFTER_MS) {
          delete reminded[key];
          changed = true;
        }
      }
      if (changed) localUtils.set("remindedIds", reminded);
    };

    check();
    const id = setInterval(check, CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, [enabled]);
}

/** Show a system notification when permitted. Never throws. */
export async function showSystemNotification(title: string, body: string, tag: string = title + body) {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg?.showNotification) {
      await reg.showNotification(title, { body, icon: "/icon-192x192.png", tag });
    } else {
      new Notification(title, { body, icon: "/icon-192x192.png", tag });
    }
  } catch {
    /* in-app toast is the fallback */
  }
}
