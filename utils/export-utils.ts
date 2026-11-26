// Backup / restore of everything the app stores on this device.
import { APP_KEYS, localUtils } from "@/utils/storage-utils";

export const EXPORT_VERSION = 1;

// Never exported: sync internals and account/activity data.
const EXCLUDED = new Set<string>([
  "cloudOutbox",
  "cloudSynced",
  "userProfile",
  "userActivities",
]);

export const EXPORT_KEYS = APP_KEYS.filter((k) => !EXCLUDED.has(k));

export type ExportFile = {
  version: number;
  exportedAt: string;
  data: Record<string, any>;
};

export type ImportMode = "merge" | "replace";

export function buildExport(): ExportFile {
  const data: Record<string, any> = {};
  for (const key of EXPORT_KEYS) {
    const value = localUtils.get(key);
    if (value !== null && value !== undefined) data[key] = value;
  }
  return { version: EXPORT_VERSION, exportedAt: new Date().toISOString(), data };
}

/** Download clipbored-backup-YYYY-MM-DD.json. */
export function exportData(): void {
  const file = buildExport();
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `clipbored-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const stamp = (item: any): number =>
  Number(item?.timestamp ?? item?.createdAt ?? item?.created_at ?? 0) || 0;

function mergeById(current: any, incoming: any): any[] {
  const map = new Map<string, any>();
  for (const item of Array.isArray(current) ? current : []) {
    if (item?.id != null) map.set(String(item.id), item);
  }
  for (const item of incoming as any[]) {
    if (item?.id == null) continue;
    const id = String(item.id);
    const existing = map.get(id);
    if (!existing || stamp(item) >= stamp(existing)) map.set(id, item);
  }
  return [...map.values()];
}

function validate(parsed: any): ExportFile {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Not a Clipbored backup");
  }
  if (typeof parsed.version !== "number") throw new Error("Missing version");
  if (parsed.version > EXPORT_VERSION) {
    throw new Error("Backup was made by a newer version of the app");
  }
  if (!parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
    throw new Error("Backup has no data");
  }
  for (const key of ["todos", "clipboardHistory"]) {
    const v = parsed.data[key];
    if (v !== undefined && !Array.isArray(v)) throw new Error(`Invalid ${key}`);
  }
  return parsed as ExportFile;
}

/**
 * Import a backup file. Only known, exportable keys are written. Returns the
 * number of keys applied. The caller reloads the page afterwards.
 */
export async function importData(file: File, mode: ImportMode): Promise<number> {
  if (file.size > 20 * 1024 * 1024) throw new Error("File is too large");
  let parsed: any;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("File is not valid JSON");
  }
  const backup = validate(parsed);

  if (mode === "replace") {
    for (const key of EXPORT_KEYS) localUtils.remove(key);
  }

  let applied = 0;
  for (const key of EXPORT_KEYS) {
    const incoming = backup.data[key];
    if (incoming === undefined || incoming === null) continue;
    let value = incoming;
    if (mode === "merge" && (key === "todos" || key === "clipboardHistory")) {
      value = mergeById(localUtils.get(key), incoming);
    }
    if (localUtils.set(key, value)) applied++;
  }
  return applied;
}

/** Ask the page to reload after an import (listeners may flush first). */
export function requestReload(): void {
  window.dispatchEvent(new CustomEvent("clipbored:reload"));
  setTimeout(() => window.location.reload(), 300);
}
