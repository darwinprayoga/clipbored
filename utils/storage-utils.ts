// Storage helpers: localStorage (the source of truth on this device) and
// Supabase (optional mirror for cloud users, with an offline outbox).
import { CloudKey, CloudTables } from "@/lib/relations";
import { supabase } from "./supabase/client";

/**
 * Every key the app itself writes. Used by reset / sign-out so we never touch
 * foreign keys such as the Supabase session token.
 */
export const APP_KEYS = [
  "activeTab",
  "appFont",
  "appFontSize",
  "appLanguage",
  "clipboardEditMode",
  "clipboardHistory",
  "clipboardImage",
  "clipboardShowHistory",
  "clipboardText",
  "cloudOutbox",
  "cloudSynced",
  "currentTheme",
  "customThemes",
  "desktopView",
  "favoriteFonts",
  "hasSeeded",
  "historyRetention",
  "historySkipSecrets",
  "infoDrawerOpen",
  "mascotEnabled",
  "profileDrawerOpen",
  "remindedIds",
  "remindersEnabled",
  "pwaDrawerOpen",
  "settingsDrawerOpen",
  "shareDrawerOpen",
  "themeMode",
  "themeStyle",
  "themeVars",
  "todoActiveTab",
  "todoIsAdding",
  "todos",
  "userActivities",
  "userProfile",
] as const;

// Keys that describe the device/account relation and survive a data reset.
export const META_KEYS = ["dataOwner", "cloudEnabledFor", "premiumFor"] as const;

/**
 * Tolerant JSON codec. New values are written as plain JSON; values written by
 * older versions (URI-encoded JSON) are still readable.
 */
export const storageJSON = {
  encode: (value: unknown): string => JSON.stringify(value),

  decode: (str: string): any => {
    try {
      return JSON.parse(str);
    } catch {
      try {
        return JSON.parse(decodeURIComponent(str));
      } catch {
        return null;
      }
    }
  },
};

export const STORAGE_ERROR_EVENT = "clipbored:storage-error";

const reportStorageError = (error: unknown) => {
  console.error("Storage write failed:", error);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(STORAGE_ERROR_EVENT, { detail: error }));
  }
};

/**
 * Legacy cookie access. Cookies are no longer used to store data; this only
 * exists to migrate old data into localStorage once and then delete it.
 */
export const legacyCookies = {
  read: (name: string): any => {
    if (typeof document === "undefined") return null;
    const raw = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${name}=`))
      ?.split("=")[1];
    return raw ? storageJSON.decode(raw) : null;
  },
  remove: (name: string): void => {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
  },
};

/**
 * LocalStorage utilities. Writes are synchronous so nothing is lost when the
 * tab closes. Writing null/undefined removes the key.
 */
export const localUtils = {
  set: (key: string, value: any): boolean => {
    try {
      if (value === null || value === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, storageJSON.encode(value));
      }
      return true;
    } catch (error) {
      reportStorageError(error);
      return false;
    }
  },

  get: (key: string): any => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : storageJSON.decode(raw);
    } catch {
      return null;
    }
  },

  remove: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

/** Remove every app-owned key (never foreign keys such as the auth session). */
export const clearAppData = (opts: { keepMeta?: boolean } = {}): void => {
  APP_KEYS.forEach((k) => localUtils.remove(k));
  if (!opts.keepMeta) META_KEYS.forEach((k) => localUtils.remove(k));
  APP_KEYS.forEach((k) => legacyCookies.remove(k));
  legacyCookies.remove("dataStorageExpires");
};

/**
 * Cloud storage utilities using Supabase as backend.
 */

const camelToSnake = (str: string): string =>
  str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const snakeToCamel = (str: string): string =>
  str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());

const convertKeysToSnakeCase = (obj: any): any => {
  if (Array.isArray(obj)) return obj.map(convertKeysToSnakeCase);
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [
        camelToSnake(key),
        convertKeysToSnakeCase(value),
      ]),
    );
  }
  return obj;
};

export const convertKeysToCamelCase = (obj: any): any => {
  if (Array.isArray(obj)) return obj.map(convertKeysToCamelCase);
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [
        snakeToCamel(key),
        convertKeysToCamelCase(value),
      ]),
    );
  }
  return obj;
};

// ---------------------------------------------------------------------------
// Outbox: every cloud write is queued per row, merged, persisted to
// localStorage and retried until it succeeds (offline, flaky network, reload).
// ---------------------------------------------------------------------------

type OutboxOp = {
  kind: "upsert" | "delete" | "deleteAll";
  key: CloudKey;
  uid: string;
  id?: string;
  payload?: Record<string, any>;
};

export type CloudSyncStatus = {
  pending: number;
  failing: boolean;
};

const SINGLETON = "_";
const outbox = new Map<string, OutboxOp>();
const statusListeners = new Set<(s: CloudSyncStatus) => void>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> | null = null;
let flushAgain = false;
let failing = false;
let retryDelay = 2000;
let outboxLoaded = false;

const rowKey = (key: CloudKey, uid: string, id?: string) =>
  `${key}:${uid}:${id ?? SINGLETON}`;

const emitStatus = () => {
  const status = { pending: outbox.size, failing };
  statusListeners.forEach((l) => l(status));
};

const persistOutbox = () => {
  localUtils.set("cloudOutbox", outbox.size ? [...outbox.values()] : null);
};

const loadOutbox = () => {
  if (outboxLoaded || typeof window === "undefined") return;
  outboxLoaded = true;
  const saved = localUtils.get("cloudOutbox");
  if (Array.isArray(saved)) {
    for (const op of saved as OutboxOp[]) {
      if (op?.key && op?.uid) outbox.set(rowKey(op.key, op.uid, op.id), op);
    }
    if (outbox.size) scheduleFlush(1000);
  }
};

const scheduleFlush = (delay = 400) => {
  if (typeof window === "undefined") return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void cloudUtils.flush();
  }, delay);
};

const enqueue = (op: OutboxOp) => {
  loadOutbox();
  const k = rowKey(op.key, op.uid, op.id);
  const existing = outbox.get(k);
  if (op.kind === "upsert" && existing?.kind === "upsert") {
    outbox.set(k, { ...op, payload: { ...existing.payload, ...op.payload } });
  } else {
    outbox.set(k, op);
  }
  persistOutbox();
  emitStatus();
  scheduleFlush();
};

/**
 * Remember which row ids the server is known to have. The next sync uses this
 * to tell "deleted on another device" apart from "never uploaded".
 */
const trackSynced = (key: CloudKey, uid: string, id: string, present: boolean) => {
  if (key !== "todos" && key !== "clipboardHistory") return;
  const current = localUtils.get("cloudSynced");
  const map = current && current.uid === uid ? current : { uid };
  const ids: string[] = Array.isArray(map[key]) ? map[key] : [];
  const next = present ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((x) => x !== id);
  localUtils.set("cloudSynced", { ...map, [key]: next });
};

/** A stalled connection must fail (and retry) instead of blocking the queue forever. */
const NETWORK_TIMEOUT_MS = 15000;
const withTimeout = <T>(work: PromiseLike<T>, ms = NETWORK_TIMEOUT_MS): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("network timeout")), ms);
    Promise.resolve(work).then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });

const runOp = async (op: OutboxOp): Promise<void> => {
  const table = CloudTables[op.key];
  if (op.kind === "upsert") {
    const { error } = await supabase
      .from(table)
      .upsert(convertKeysToSnakeCase({ ...op.payload, uid: op.uid }));
    if (error) throw error;
    if (op.id) trackSynced(op.key, op.uid, op.id, true);
  } else if (op.kind === "delete") {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("uid", op.uid)
      .eq("id", op.id!);
    if (error) throw error;
    trackSynced(op.key, op.uid, op.id!, false);
  } else {
    const { error } = await supabase.from(table).delete().eq("uid", op.uid);
    if (error) throw error;
  }
};

export const cloudUtils = {
  /** Fetch rows and report failures instead of pretending the table is empty. */
  tryGet: async (
    key: CloudKey,
    uid: string,
  ): Promise<{ data: any[] | null; error: unknown }> => {
    try {
      const { data, error } = await withTimeout(
        supabase.from(CloudTables[key]).select("*").eq("uid", uid),
      );
      if (error) return { data: null, error };
      return { data: convertKeysToCamelCase(data ?? []), error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  /** Convenience for non-critical reads: returns [] on failure. */
  get: async (key: CloudKey, uid: string): Promise<any[]> => {
    const { data, error } = await cloudUtils.tryGet(key, uid);
    if (error) console.error("Cloud get error:", error);
    return data ?? [];
  },

  /**
   * Queue an upsert. Writes to the same row are merged, so quick successive
   * edits never overwrite each other. Resolves once queued, not once sent.
   */
  set: async (key: CloudKey, payload: any, uid: string): Promise<void> => {
    if (payload === null || payload === undefined) return;
    enqueue({ kind: "upsert", key, uid, id: payload.id, payload });
  },

  /** Queue the deletion of one row. An id is required. */
  remove: async (key: CloudKey, uid: string, id: string): Promise<void> => {
    if (!id) {
      console.warn(`[Cloud] remove(${key}) ignored: missing id`);
      return;
    }
    enqueue({ kind: "delete", key, uid, id });
  },

  /** Explicitly delete all of a user's rows in one table. */
  removeAll: async (key: CloudKey, uid: string): Promise<void> => {
    // Pending per-row ops for this table are now pointless.
    for (const k of [...outbox.keys()]) {
      if (k.startsWith(`${key}:${uid}:`)) outbox.delete(k);
    }
    enqueue({ kind: "deleteAll", key, uid });
  },

  /** True while a local change for this row has not reached the server. */
  hasPending: (key: CloudKey, uid: string, id?: string): boolean => {
    loadOutbox();
    return outbox.has(rowKey(key, uid, id));
  },

  /** Send everything that is queued now. Failed ops stay queued and retry. */
  flush: async (): Promise<void> => {
    loadOutbox();
    if (flushing) {
      // a flush is already in flight (maybe stalled): run once more right after it
      flushAgain = true;
      return flushing;
    }
    if (!outbox.size) return;

    flushing = (async () => {
      let sessionUid: string | null = null;
      try {
        const { data } = await withTimeout(supabase.auth.getSession());
        sessionUid = data.session?.user.id ?? null;
      } catch {
        /* offline: handled below */
      }

      let anyFailed = false;
      for (const [k, op] of [...outbox.entries()]) {
        // Only send rows that belong to the signed-in user.
        if (!sessionUid || op.uid !== sessionUid) {
          anyFailed = anyFailed || !sessionUid;
          continue;
        }
        try {
          await withTimeout(runOp(op));
          // Keep the op if a newer edit replaced it while we were sending.
          if (outbox.get(k) === op) outbox.delete(k);
        } catch (error) {
          console.error("Cloud sync failed:", error);
          anyFailed = true;
        }
      }

      failing = anyFailed;
      persistOutbox();
      emitStatus();

      if (anyFailed && outbox.size) {
        retryDelay = Math.min(retryDelay * 2, 60000);
        scheduleFlush(retryDelay);
      } else {
        retryDelay = 2000;
      }
    })().finally(() => {
      flushing = null;
      if (flushAgain) {
        flushAgain = false;
        if (outbox.size) void cloudUtils.flush();
      }
    });

    return flushing;
  },

  getSyncStatus: (): CloudSyncStatus => {
    loadOutbox();
    return { pending: outbox.size, failing };
  },

  subscribeStatus: (listener: (s: CloudSyncStatus) => void) => {
    statusListeners.add(listener);
    return () => {
      statusListeners.delete(listener);
    };
  },

  getAll: async (uid: string): Promise<Record<string, any>> => {
    const results: Record<string, any> = {};
    for (const key of Object.keys(CloudTables) as CloudKey[]) {
      const { data } = await cloudUtils.tryGet(key, uid);
      if (data) results[key] = data;
    }
    return results;
  },

  query: async (
    key: CloudKey,
    conditions: Record<string, string | number | boolean>,
  ): Promise<any[]> => {
    const table = CloudTables[key];
    let query = supabase.from(table).select("*");

    Object.entries(conditions).forEach(([field, value]) => {
      query = query.eq(field, value);
    });

    const { data, error } = await query;

    if (error) console.error(`[Cloud] Query failed from ${table}:`, error);
    return data ? convertKeysToCamelCase(data) : [];
  },

  subscribe: (key: CloudKey, uid: string, onChange: (payload: any) => void) => {
    const table = CloudTables[key];

    return supabase
      .channel(`${table}-changes-${uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `uid=eq.${uid}` },
        onChange,
      )
      .subscribe();
  },

  removeChannel: (subscription: any) => {
    return supabase.removeChannel(subscription);
  },
};

// Flush when the page is hidden/closed or the network returns, and replay any
// outbox left over from a previous session.
if (typeof window !== "undefined") {
  const flushNow = () => {
    if (outbox.size) void cloudUtils.flush();
  };
  window.addEventListener("online", () => {
    retryDelay = 2000;
    flushNow();
  });
  window.addEventListener("pagehide", flushNow);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushNow();
  });
  loadOutbox();
}
