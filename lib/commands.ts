"use client";

import { useEffect, useRef } from "react";

/**
 * A tiny app-wide command bus. The command palette, keyboard shortcuts, the
 * share target and app-icon shortcuts all emit commands; the pane that owns
 * the behaviour listens. A command with no listener yet (its pane is not
 * mounted, e.g. the other tab on a phone) waits briefly for one.
 */
export type CommandMap = {
  "nav:clipboard": void;
  "nav:todo": void;
  "view:clipboard": void;
  "view:todo": void;
  "view:both": void;
  "clipboard:copy": void;
  "clipboard:paste": void;
  "clipboard:clear": void;
  "clipboard:history": void;
  "clipboard:set": { text: string };
  "todo:new": { text?: string } | void;
  "todo:add": { text: string };
  "todo:reminders": void;
  "open:palette": void;
  "open:settings": void;
  "open:profile": void;
  "open:share": void;
  "open:info": void;
  "mascot:toggle": void;
};

export type CommandName = keyof CommandMap;
type Handler = (payload: any) => void;

const PENDING_TTL_MS = 5000;
const handlers = new Map<string, Set<Handler>>();
const pending = new Map<string, { payload: unknown; at: number }[]>();

export function emitCommand<K extends CommandName>(
  name: K,
  ...payload: CommandMap[K] extends void ? [] : [CommandMap[K]]
): void {
  const listeners = handlers.get(name);
  if (listeners?.size) {
    listeners.forEach((h) => h(payload[0]));
    return;
  }
  pending.set(name, [...(pending.get(name) ?? []), { payload: payload[0], at: Date.now() }]);
}

export function useCommand<K extends CommandName>(
  name: K,
  handler: (payload: CommandMap[K]) => void,
): void {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const h: Handler = (payload) => ref.current(payload);
    const set = handlers.get(name) ?? new Set<Handler>();
    set.add(h);
    handlers.set(name, set);

    const queued = pending.get(name);
    if (queued) {
      pending.delete(name);
      const now = Date.now();
      queued.filter((q) => now - q.at < PENDING_TTL_MS).forEach((q) => h(q.payload));
    }
    return () => {
      set.delete(h);
    };
  }, [name]);
}
