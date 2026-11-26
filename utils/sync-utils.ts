import { v4 as uuidv4 } from "uuid";
import { localUtils } from "./storage-utils";

/** Legacy demo items used ids "1".."4", which collide across users in the cloud. */
export const isLegacySeedId = (id: string) => /^\d{1,3}$/.test(id);

/** Give legacy numeric ids a real uuid so they can be uploaded safely. */
export function ensureUuids<T extends { id: string }>(items: T[]): T[] {
  return items.map((i) => (isLegacySeedId(i.id) ? { ...i, id: uuidv4() } : i));
}

/**
 * Merge this device's list with the server's list.
 * - rows on the server win (they are the shared truth)
 * - rows only on this device that were synced before were deleted elsewhere: drop
 * - rows only on this device that were never synced are new: keep and upload
 */
export function reconcile<T extends { id: string }>(
  local: T[],
  remote: T[],
  syncedIds: string[],
): { merged: T[]; toUpload: T[] } {
  const remoteIds = new Set(remote.map((r) => r.id));
  const synced = new Set(syncedIds);
  const toUpload: T[] = [];
  const keptLocal: T[] = [];

  for (const item of local) {
    if (remoteIds.has(item.id)) continue;
    if (synced.has(item.id)) continue; // deleted on another device
    keptLocal.push(item);
    toUpload.push(item);
  }
  return { merged: [...remote, ...keptLocal], toUpload };
}

type SyncedMap = { uid?: string; [table: string]: string[] | string | undefined };

/** Ids this device has confirmed to exist on the server, per table and user. */
export function getSyncedIds(table: string, uid: string): string[] {
  const map: SyncedMap | null = localUtils.get("cloudSynced");
  if (!map || map.uid !== uid) return [];
  const ids = map[table];
  return Array.isArray(ids) ? ids : [];
}

export function setSyncedIds(table: string, uid: string, ids: string[]) {
  const current: SyncedMap | null = localUtils.get("cloudSynced");
  const base: SyncedMap = current && current.uid === uid ? current : { uid };
  localUtils.set("cloudSynced", { ...base, [table]: ids });
}

export function addSyncedId(table: string, uid: string, id: string) {
  const ids = getSyncedIds(table, uid);
  if (!ids.includes(id)) setSyncedIds(table, uid, [...ids, id]);
}

export function removeSyncedId(table: string, uid: string, id: string) {
  setSyncedIds(
    table,
    uid,
    getSyncedIds(table, uid).filter((x) => x !== id),
  );
}

/** Seed (demo) data is created once per list, never again after the user deletes it. */
export function isSeeded(list: "todos" | "clipboard"): boolean {
  return !!localUtils.get("hasSeeded")?.[list];
}

export function markSeeded(list: "todos" | "clipboard") {
  localUtils.set("hasSeeded", { ...(localUtils.get("hasSeeded") ?? {}), [list]: true });
}
