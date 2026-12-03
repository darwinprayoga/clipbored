/**
 * Where Clipbored can be installed from. Fill a link in once that listing is
 * live: the landing pages show a button for every non-empty entry.
 */
export const STORE_LINKS = {
  chrome: "",
  edge: "",
  firefox: "",
  googlePlay: "",
  microsoftStore: "",
} as const;

export const STORE_LABELS: Record<keyof typeof STORE_LINKS, string> = {
  chrome: "Chrome Web Store",
  edge: "Edge Add-ons",
  firefox: "Firefox Add-ons",
  googlePlay: "Google Play",
  microsoftStore: "Microsoft Store",
};
