import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import type { LandingContent } from "@/data/landing";
import { STORE_LABELS, STORE_LINKS } from "@/data/store-links";
import { PrionationLogo } from "@/components/prionation-logo";
import { LandingMotion, LandingSteps } from "./landing-motion";
import { LangSwitch } from "./lang-switch";
import "./landing.css";

// Type comes from the root layout: Rubik (--font-brand) and the pixel faces
// (--font-pixel, --font-pixel-title) the app's retro themes use.

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clip.prionation.io";

/** Metadata for a landing page, with hreflang links between the English and Indonesian pages. */
export function landingMetadata(c: LandingContent): Metadata {
  const paired = c.path === "/about" || c.path === "/id";
  return {
    title: { absolute: c.metaTitle },
    description: c.metaDescription,
    alternates: {
      canonical: c.path,
      ...(paired ? { languages: { en: "/about", id: "/id", "x-default": "/about" } } : {}),
    },
    openGraph: {
      type: "website",
      url: c.path,
      siteName: "Clipbored",
      title: c.metaTitle,
      description: c.metaDescription,
      locale: c.lang === "id" ? "id_ID" : "en_US",
      images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: c.h1 }],
    },
    twitter: { card: "summary_large_image", title: c.metaTitle, description: c.metaDescription, images: ["/opengraph-image.jpg"] },
  };
}

function structuredData(c: LandingContent) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Clipbored",
      url: `${SITE}/`,
      description: c.metaDescription,
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Android, iOS, Windows, macOS, Linux, ChromeOS",
      inLanguage: ["en", "id", "es", "fr", "zh"],
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: "PRIONATION.io", url: "https://www.prionation.io" },
      image: `${SITE}/opengraph-image.jpg`,
      screenshot: [`${SITE}/ss1.png`, `${SITE}/ss2.png`, `${SITE}/ss3.png`],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: c.lang,
      mainEntity: c.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function Window({ src, alt, width, height, priority }: { src: string; alt: string; width: number; height: number; priority?: boolean }) {
  return (
    <div className="ld-window">
      <div className="ld-window-bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span className="ld-pixel">clip.prionation.io</span>
      </div>
      <Image src={src} alt={alt} width={width} height={height} priority={priority} sizes="(min-width: 1180px) 1120px, 100vw" />
    </div>
  );
}

const pixel = { shapeRendering: "crispEdges" as const, "aria-hidden": true };
// a note: a sheet with a folded corner and three lines
const Note = () => (
  <svg viewBox="0 0 8 10" {...pixel}>
    <path fill="#f6f4ec" d="M0 0h6v2h2v8H0z" />
    <path fill="#bb9167" d="M6 0h1v1h1v1H6z" />
    <path fill="#17110d" d="M1 3h5v1H1zM1 5h6v1H1zM1 7h4v1H1z" />
  </svg>
);
// a done task: a ticked box
const Tick = () => (
  <svg viewBox="0 0 8 8" {...pixel}>
    <path fill="#eba300" d="M0 0h8v8H0z" />
    <path fill="#17110d" d="M6 2h1v1H6zM5 3h1v1H5zM4 4h1v1H4zM3 5h1v1H3zM2 4h1v1H2zM1 3h1v1H1z" />
  </svg>
);
// a secret: a padlock
const Padlock = () => (
  <svg viewBox="0 0 8 10" {...pixel}>
    <path fill="#cccccc" d="M2 0h4v1h1v3h1v6H0V4h1V1h1zM2 1v3h4V1z" fillRule="evenodd" />
    <path fill="#383838" d="M3 6h2v2H3z" />
  </svg>
);

// scenery: a tree stump with the axe from the icon left in it
const Stump = () => (
  <svg viewBox="0 0 16 14" {...pixel}>
    <path fill="#6b4326" d="M2 9h10v5H2z" />
    <path fill="#a06a3c" d="M2 9h10v1H2zM4 11h1v2H4zM8 11h1v3H8z" />
    <path fill="#eba300" d="M8 7h1v1H8zM9 6h1v1H9zM10 5h1v1h-1zM11 4h1v1h-1zM12 3h1v1h-1zM13 2h1v1h-1zM14 1h1v1h-1z" />
    <path fill="#f03a17" d="M5 4h3v5H5zM4 5h1v4H4zM8 5h1v2H8z" />
    <path fill="#fff" d="M4 8h1v1H4zM5 8h1v1H5z" />
  </svg>
);

/** Decoration under the main button: the mascot collects notes and ticks and hops a padlock. */
function RunnerScene() {
  return (
    <div className="ld-game" aria-hidden="true">
      <div className="ld-game-lane">
        <i className="ld-game-far" />
        <b className="ld-game-stump">
          <Stump />
        </b>
        <b className="ld-game-stump">
          <Stump />
        </b>
        <span className="ld-game-item">
          <Note />
        </span>
        <span className="ld-game-item">
          <Tick />
        </span>
        <span className="ld-game-item">
          <Note />
        </span>
        <span className="ld-game-item ld-game-lock">
          <Padlock />
        </span>
        <span className="ld-game-runner">
          <Image src="/icon-192x192.png" alt="" width={38} height={38} />
        </span>
        <i className="ld-game-ground" />
      </div>
      <div className="ld-game-hud ld-pixel">
        <span>
          CLIPS <b />
        </span>
        <span>
          DONE <b />
        </span>
      </div>
    </div>
  );
}

const Phone = ({ src, alt }: { src: string; alt: string }) => <Image src={`/landing/${src}`} alt={alt} width={720} height={1280} sizes="230px" />;

export function Landing({ content: c }: { content: LandingContent }) {
  const stores = (Object.keys(STORE_LINKS) as (keyof typeof STORE_LINKS)[]).filter((k) => STORE_LINKS[k]);
  const appHref = `/?utm_source=landing&utm_medium=${c.path.slice(1)}`;
  const chips = c.chips.map(([label, state]) => (
    <span key={label} className="ld-chip">
      {label} <b>{state}</b>
    </span>
  ));

  return (
    <div lang={c.lang} className="ld">
      <noscript>
        <style>{`.ld [data-reveal]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      {structuredData(c).map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}
      <LandingMotion />

      <nav className="ld-nav ld-pixel" aria-label="Clipbored">
        <Link href={appHref} aria-label={c.nav.open}>
          <Image src="/icon-192x192.png" alt="" width={56} height={56} priority />
        </Link>
        <a href="#features">{c.nav.features}</a>
        <a href="#privacy">{c.nav.privacy}</a>
        <a href="#faq">{c.nav.faq}</a>
        {(c.path === "/about" || c.path === "/id") && <LangSwitch current={c.lang} />}
      </nav>
      <Link href={appHref} className="ld-open ld-pixel">
        {c.nav.open}
      </Link>

      <main>
        <header className="ld-hero">
          <div className="ld-hero-sky" aria-hidden="true" />
          <div className="ld-hero-glow" aria-hidden="true" />
          <div className="ld-hero-moon" aria-hidden="true" />
          <div className="ld-hero-trees" aria-hidden="true" />
          <div className="ld-hero-trees" aria-hidden="true" />
          <a href="https://www.prionation.io" rel="noopener" className="ld-hero-mark ld-pixel">
            <span>{c.footer.by}</span>
            <PrionationLogo height={24} />
          </a>
          <p className="ld-pixel ld-eyebrow">[ {c.eyebrow} ]</p>
          <h1 className="ld-display">{c.h1}</h1>
          <div className="ld-wordmark" aria-hidden="true">
            <Image src="/logo.svg" alt="" width={1040} height={254} priority />
          </div>
          <div className="ld-hero-window">
            <div>
              <Window src="/landing/desktop.jpg" alt={c.alt.desktop} width={1920} height={1140} priority />
            </div>
          </div>
        </header>

        <section id="features" className="ld-section">
          <div className="ld-wrap" data-reveal>
            <span className="ld-pixel ld-kicker">[ {c.kickers.steps} ]</span>
            <h2 className="ld-display ld-h2">{c.stepsTitle}</h2>
          </div>
          <LandingSteps
            steps={c.steps}
            shots={[
              <Window key="history" src="/landing/step-history.jpg" alt={c.alt.history} width={1650} height={1080} />,
              <Window key="quick" src="/landing/step-quick-add.jpg" alt={c.alt.quickAdd} width={1650} height={1080} />,
              <Window key="palette" src="/landing/step-palette.jpg" alt={c.alt.palette} width={1650} height={1080} />,
            ]}
          />
        </section>

        <section className="ld-section ld-wrap">
          <div data-reveal>
            <span className="ld-pixel ld-kicker">[ {c.kickers.bento} ]</span>
            <h2 className="ld-display ld-h2">{c.bentoTitle}</h2>
          </div>
          <div className="ld-bento">
            <article className="ld-card" data-reveal>
              <span className="ld-pixel ld-tag">{c.bento[0].label}</span>
              <p>{c.bento[0].body}</p>
              <div className="ld-card-art ld-art-pair">
                <Phone src="phone-paper.jpg" alt={c.alt.phone} />
                <Phone src="phone-todo.jpg" alt="" />
              </div>
            </article>
            <article className="ld-card" data-reveal style={{ "--ld-delay": "0.12s" } as React.CSSProperties}>
              <span className="ld-pixel ld-tag">{c.bento[1].label}</span>
              <p>{c.bento[1].body}</p>
              <div className="ld-card-art ld-art-fan">
                <Phone src="phone-retro.jpg" alt={c.alt.themes} />
                <Phone src="phone-cards.jpg" alt="" />
                <Phone src="phone-pop.jpg" alt="" />
              </div>
            </article>
            <article className="ld-card" data-reveal>
              <span className="ld-pixel ld-tag">{c.bento[2].label}</span>
              <p>{c.bento[2].body}</p>
              <div className="ld-card-art ld-art-ext">
                <Image src="/landing/extension.png" alt={c.alt.extension} width={760} height={1120} sizes="300px" />
              </div>
            </article>
            <article className="ld-card" data-reveal style={{ "--ld-delay": "0.12s" } as React.CSSProperties}>
              <span className="ld-pixel ld-tag">{c.bento[3].label}</span>
              <p>{c.bento[3].body}</p>
              <div className="ld-card-art ld-art-phone">
                <Phone src="phone-todo.jpg" alt="" />
              </div>
            </article>
          </div>
        </section>

        <section id="privacy" className="ld-wrap">
          <div className="ld-privacy" data-reveal>
            <div className="ld-lock" aria-hidden="true">
              <svg viewBox="0 0 17 22" fill="currentColor" shapeRendering="crispEdges">
                <path d="M5 0h7v2h2v6h3v14H0V8h3V2h2zM5 2v6h7V2zM7 12v5h3v-5z" fillRule="evenodd" />
              </svg>
            </div>
            <h2 className="ld-display">
              <span>{c.privacyTitle[0]}</span>
              <span className="ld-marquee">
                <span className="ld-marquee-track">
                  {chips}
                  <span aria-hidden="true" style={{ display: "contents" }}>
                    {chips}
                  </span>
                </span>
              </span>
              <span>{c.privacyTitle[1]}</span>
            </h2>
            <p>{c.privacyBody}</p>
            <Link href="/privacy" className="ld-link ld-pixel">
              {c.privacyLink} →
            </Link>
          </div>
        </section>

        <section id="faq" className="ld-section ld-wrap">
          <div data-reveal>
            <span className="ld-pixel ld-kicker">[ {c.kickers.faq} ]</span>
            <h2 className="ld-display ld-h2">{c.faqTitle}</h2>
          </div>
          <div className="ld-faq" data-reveal>
            {c.faq.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="ld-closing">
          <h2 className="ld-display" data-reveal>
            {c.closingTitle}
          </h2>
        </section>
      </main>

      {/* The arc with the main button: fixed while reading, then it settles here */}
      <div className="ld-dome">
        <RunnerScene />
        <div className="ld-dome-inner">
          <Link href={appHref} className="ld-cta">
            {c.cta} <Arrow />
          </Link>
          <p className="ld-note">{c.ctaNote}</p>
        </div>
      </div>

      <div className="ld-end">
        <div className="ld-end-inner">
          <Link href={appHref} className="ld-cta">
            {c.cta} <Arrow />
          </Link>
          <p className="ld-note">{c.ctaNote}</p>
          {stores.length > 0 && (
            <ul className="ld-stores ld-pixel" aria-label={c.storesTitle}>
              {stores.map((k) => (
                <li key={k}>
                  <a href={STORE_LINKS[k]} rel="noopener">
                    {STORE_LABELS[k]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="ld-foot ld-wrap ld-pixel">
          <div className="ld-foot-cols">
            {(
              [
                [c.footer.product, c.links.product],
                [c.footer.pages, c.links.pages],
                [c.footer.legal, c.links.legal],
              ] as const
            ).map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <h3>{title}</h3>
                <ul>
                  {links.map((l) => (
                    <li key={l.href}>
                      {l.href.includes("?lang=") ? (
                        // a language choice: a full request, so middleware.ts can remember it
                        <a href={l.href} rel="nofollow">
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href === "/" ? appHref : l.href}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
            <div className="ld-mark">
              <span>{c.footer.project}</span>
              <a href="https://www.prionation.io" rel="noopener" aria-label="PRIONATION.io">
                <PrionationLogo height={40} />
              </a>
            </div>
          </div>
          <div className="ld-foot-base">
            <span>© 2026 Clipbored</span>
            <span>
              {c.footer.madeBy}{" "}
              <a href="https://www.prionation.io" rel="noopener">
                PRIONATION.io
              </a>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
