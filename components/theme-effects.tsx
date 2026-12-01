"use client";

import { useEffect } from "react";

const MAX_TILT = 2.5; // degrees: enough for depth, small enough to keep text sharp

/**
 * Pointer-driven tilt and foil sheen for the "cards" theme style. It only
 * writes CSS variables on the hovered pane; globals.css does the drawing.
 * Inactive for other styles, touch-only devices and reduced-motion users.
 */
export function ThemeEffects() {
  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current: HTMLElement | null = null;
    let frame = 0;

    const clear = (el: HTMLElement | null) => {
      if (!el) return;
      for (const v of ["--tilt-x", "--tilt-y", "--foil", "--foil-x", "--foil-y"]) {
        el.style.removeProperty(v);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const active =
          document.documentElement.dataset.themeStyle === "cards" &&
          canHover.matches &&
          !reduced.matches;
        const target = e.target instanceof Element ? e.target : null;
        const pane = active ? target?.closest<HTMLElement>(".pane") ?? null : null;
        if (pane !== current) {
          clear(current);
          current = pane;
        }
        if (!pane) return;

        const rect = pane.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width; // 0..1
        const y = (e.clientY - rect.top) / rect.height;
        // Never tilt a pane the user is typing in
        const still = pane.matches(":focus-within");
        pane.style.setProperty("--tilt-x", `${still ? 0 : (0.5 - y) * 2 * MAX_TILT}deg`);
        pane.style.setProperty("--tilt-y", `${still ? 0 : (x - 0.5) * 2 * MAX_TILT}deg`);
        pane.style.setProperty("--foil-x", `${(x * 100).toFixed(1)}%`);
        pane.style.setProperty("--foil-y", `${(y * 100).toFixed(1)}%`);
        pane.style.setProperty("--foil", "0.55");
      });
    };

    const onLeave = () => {
      clear(current);
      current = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      clear(current);
    };
  }, []);

  return null;
}
