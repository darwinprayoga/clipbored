"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Scroll behaviour for a landing page. Renders nothing; it marks up the
 * surrounding .ld element so the stylesheet can do the animating:
 *   data-in        on [data-reveal] elements once they enter the viewport
 *   data-scrolled  on the root after the hero (compact button, top-right link)
 *   data-end       on the root while the closing block is on screen
 *   --ld-parallax  on the hero window
 */
export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".ld");
    if (!root) return;

    // A saved app theme (retro, cards, blueprint) restyles every element: not here.
    const html = document.documentElement;
    const themeStyle = html.getAttribute("data-theme-style");
    const strip = () => html.removeAttribute("data-theme-style");
    strip();
    const guard = new MutationObserver(strip);
    guard.observe(html, { attributes: true, attributeFilter: ["data-theme-style"] });

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "true");
          reveal.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => reveal.observe(el));

    const end = root.querySelector(".ld-end");
    const endWatch = new IntersectionObserver(
      ([e]) => root.setAttribute("data-end", String(e.isIntersecting)),
      { rootMargin: "0px 0px -60px 0px" },
    );
    if (end) endWatch.observe(end);

    const hero = root.querySelector<HTMLElement>(".ld-hero");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const heroHeight = hero?.offsetHeight ?? 700;
        root.setAttribute("data-scrolled", String(y > heroHeight * 0.55));
        if (!still && y < heroHeight) root.style.setProperty("--ld-parallax", `${Math.round(y * -0.14)}px`);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      guard.disconnect();
      if (themeStyle) html.setAttribute("data-theme-style", themeStyle);
      reveal.disconnect();
      endWatch.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return null;
}

/**
 * The numbered steps: a list that stays put on wide screens while the product
 * shots scroll past, with the step for the shot in view opened.
 */
export function LandingSteps({
  steps,
  shots,
}: {
  steps: { title: string; body: string }[];
  /** one rendered product shot per step */
  shots: ReactNode[];
}) {
  const [active, setActive] = useState(0);
  const figures = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    // The shot crossing the middle of the viewport is the active one
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    figures.current.forEach((el) => el && watch.observe(el));
    return () => watch.disconnect();
  }, []);

  const num = (i: number) => String(i + 1).padStart(2, "0");

  return (
    <div className="ld-steps ld-wrap">
      <ol className="ld-step-list">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              aria-current={active === i ? "true" : undefined}
              onClick={() => figures.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })}
            >
              <span className="ld-pixel ld-step-num">{num(i)}</span>
              <span className="ld-display ld-step-title" style={{ display: "block" }}>
                {s.title}
              </span>
              <span className="ld-step-body">
                <span>{s.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div>
        {steps.map((s, i) => (
          <figure
            key={s.title}
            className="ld-step-shot"
            data-step={i}
            data-reveal
            ref={(el) => {
              figures.current[i] = el;
            }}
          >
            {shots[i]}
            {/* On small screens the list is hidden and each shot carries its own text */}
            <figcaption>
              <span className="ld-pixel ld-step-num">{num(i)}</span>
              <h3 className="ld-display ld-step-title">{s.title}</h3>
              <p className="ld-step-body">{s.body}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
