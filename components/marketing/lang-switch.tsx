const OPTIONS = [
  { code: "en", href: "/about?lang=en", label: "EN", name: "English" },
  { code: "id", href: "/id?lang=id", label: "ID", name: "Bahasa Indonesia" },
] as const;

/**
 * EN / ID switch for the landing pages. The links carry ?lang=, which
 * middleware.ts turns into the "landingLang" cookie before showing the page,
 * so the choice sticks and the device-language redirect stops. Plain links on
 * purpose: a full request, so no cached redirect and no JavaScript needed.
 */
export function LangSwitch({ current }: { current: "en" | "id" }) {
  return (
    <div className="ld-lang" role="group" aria-label="Language / Bahasa">
      {OPTIONS.map((o) => (
        <a key={o.code} href={o.href} hrefLang={o.code} lang={o.code} rel="nofollow" aria-label={o.name} aria-current={o.code === current ? "true" : undefined}>
          {o.label}
        </a>
      ))}
    </div>
  );
}
