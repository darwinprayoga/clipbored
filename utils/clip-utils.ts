/** Helpers for clipboard history entries: what kind of clip, tags, retention, secrets. */

export type ClipKind = "link" | "color" | "email" | "image" | "text";

const URL_RE = /^(https?:\/\/|www\.)[^\s]+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNC_COLOR_RE = /^(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^()]{3,60}\)$/i;

export const clipKind = (item: { type: string; content: string }): ClipKind => {
  if (item.type === "image") return "image";
  const text = item.content.trim();
  if (!text || text.length > 2048 || /\s/.test(text.replace(/,\s*/g, ","))) {
    // colour functions may contain spaces: check them before giving up
    return FUNC_COLOR_RE.test(text) ? "color" : "text";
  }
  if (HEX_RE.test(text) || FUNC_COLOR_RE.test(text)) return "color";
  if (URL_RE.test(text)) return "link";
  if (EMAIL_RE.test(text)) return "email";
  return "text";
};

/** A safe href for a link/email clip, or null. Only http(s) and mailto are ever returned. */
export const clipHref = (content: string): string | null => {
  const text = content.trim();
  const kind = clipKind({ type: "text", content: text });
  if (kind === "email") return `mailto:${text}`;
  if (kind !== "link") return null;
  try {
    const url = new URL(/^www\./i.test(text) ? `https://${text}` : text);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
};

/** Normalise user-entered tags: "Work, #Ref  work" → ["work", "ref"]. */
export const parseTags = (raw: string): string[] => {
  const seen = new Set<string>();
  for (const part of raw.split(/[,\s]+/)) {
    const tag = part.replace(/^#+/, "").trim().toLowerCase().slice(0, 24);
    if (tag) seen.add(tag);
  }
  return [...seen].slice(0, 8);
};

export const cleanTags = (raw: unknown): string[] =>
  Array.isArray(raw) ? parseTags(raw.filter((x) => typeof x === "string").join(",")) : [];

// ---- retention --------------------------------------------------------------

export const RETENTION_OPTIONS = ["forever", "day", "week", "month"] as const;
export type Retention = (typeof RETENTION_OPTIONS)[number];

const RETENTION_MS: Record<Retention, number> = {
  forever: Infinity,
  day: 24 * 3_600_000,
  week: 7 * 24 * 3_600_000,
  month: 30 * 24 * 3_600_000,
};

export const asRetention = (v: unknown): Retention =>
  (RETENTION_OPTIONS as readonly unknown[]).includes(v) ? (v as Retention) : "forever";

/** Pinned or tagged clips were kept on purpose and never expire. */
export const isKept = (item: { pinned?: boolean; tags?: string[] }): boolean =>
  !!item.pinned || !!item.tags?.length;

export const isExpired = (
  item: { timestamp: number; pinned?: boolean; tags?: string[] },
  retention: Retention,
  now: number = Date.now(),
): boolean => !isKept(item) && now - item.timestamp > RETENTION_MS[retention];

// ---- secrets ----------------------------------------------------------------

const KNOWN_TOKEN_RE =
  /^(?:sk-[A-Za-z0-9_-]{16,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})$/;

const luhn = (digits: string): boolean => {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
};

/**
 * Conservative check for things that should not sit in a history list:
 * API keys/tokens, private keys, payment card numbers and password-like
 * single "words" (no spaces, 12-128 chars, mixing upper, lower, digits and symbols).
 */
export const looksLikeSecret = (content: string): boolean => {
  const text = content.trim();
  if (!text) return false;
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) return true;
  if (KNOWN_TOKEN_RE.test(text)) return true;

  const digits = text.replace(/[\s-]/g, "");
  if (/^\d{13,19}$/.test(digits) && /^[\d\s-]+$/.test(text) && luhn(digits)) return true;

  if (/\s/.test(text) || text.length < 12 || text.length > 128) return false;
  if (clipKind({ type: "text", content: text }) !== "text") return false; // links, emails, colours
  // Punctuation found in paths, file names and identifiers does not count
  const classes =
    Number(/[a-z]/.test(text)) + Number(/[A-Z]/.test(text)) + Number(/\d/.test(text)) + Number(/[^A-Za-z0-9./\\_-]/.test(text));
  return classes === 4;
};
