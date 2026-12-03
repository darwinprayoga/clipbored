export const LANG_COOKIE = "landingLang";

/** The language the device asks for first, e.g. "id" from "id-ID,id;q=0.9,en;q=0.8". */
export function primaryLanguage(acceptLanguage: string | null): string {
  if (!acceptLanguage) return "";
  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { tag: tag.toLowerCase(), weight: Number.isFinite(weight) ? weight : 0 };
    })
    .filter((x) => x.tag && x.tag !== "*" && x.weight > 0)
    .sort((a, b) => b.weight - a.weight);
  return ranked[0]?.tag.split("-")[0] ?? "";
}
