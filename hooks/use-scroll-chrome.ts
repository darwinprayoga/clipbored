"use client";

import { useEffect, useState } from "react";

/**
 * The bars that give way to the page: on a phone the top bar and the tab bar
 * slide away when the user scrolls down and come back on the smallest scroll
 * up (the pattern of a feed app). From `lg` there is room, and nothing moves.
 *
 * One attribute: the page sets `data-chrome="hidden"` on its root (a
 * `group/shell`) and the two bars read it with `group-data-[chrome=hidden]/shell:`.
 *
 * Traps, each one deliberate:
 *  - The bars are moved with a transform, not collapsed, so hiding them never
 *    resizes the document or clamps `scrollTop` (which would fire a fake
 *    scroll-up and bring them straight back). Scroll events right after a
 *    change are still only recorded, never acted on (`SETTLE_MS`); it is short
 *    because nothing is resized, so a quick flick back up must still count.
 *  - A page that barely scrolls keeps its bars (`MIN_SCROLLABLE`): hiding them
 *    would leave no way to bring them back.
 *  - iOS rubber-banding reports a negative `scrollTop` at the top and an
 *    over-large one at the bottom; both are clamped before comparing.
 *  - A hidden bar is `inert`, so a Tab never lands on something invisible; the
 *    smallest scroll up (Shift+Space, Home, a swipe) brings it back. Focus on a
 *    field in the page does not move the bars: typing must not move the page.
 *  - An open dialog or drawer keeps the bars where they are.
 */
export const COMPACT_QUERY = "(max-width: 1023.98px)";
export const HIDE_AFTER = 64;
export const HIDE_TRAVEL = 10;
export const SHOW_TRAVEL = 8;
export const MIN_SCROLLABLE = 200;
export const SETTLE_MS = 120;

export type ChromeTracker = { last: number; anchor: number; direction: number };

export type ChromeInput = {
  /** window.scrollY, as reported (may be negative or past the end on iOS). */
  scrollTop: number;
  /** scrollHeight - innerHeight. */
  maxScroll: number;
  compact: boolean;
  /** Inside the transition that the last change started. */
  settling: boolean;
  /** A dialog or drawer is open. */
  overlayOpen: boolean;
};

/**
 * Pure decision: given where the page is and what the tracker remembers, say
 * whether the bars should be hidden (`true`), shown (`false`) or left alone
 * (`null`), and the tracker to keep.
 */
export function stepChrome(
  tracker: ChromeTracker,
  input: ChromeInput,
): { hidden: boolean | null; tracker: ChromeTracker } {
  const max = Math.max(0, input.maxScroll);
  const top = Math.min(Math.max(0, input.scrollTop), max);
  const at = (hidden: boolean | null) => ({ hidden, tracker: { last: top, anchor: top, direction: 0 } });
  if (!input.compact || input.overlayOpen || max < MIN_SCROLLABLE || top <= SHOW_TRAVEL) return at(false);
  if (input.settling) return { hidden: null, tracker: { ...tracker, last: top, anchor: top } };

  let { anchor, direction } = tracker;
  const delta = top - tracker.last;
  if (delta !== 0) {
    const next = delta > 0 ? 1 : -1;
    if (next !== direction) {
      direction = next;
      anchor = tracker.last;
    }
  }
  const travel = top - anchor;
  let hidden: boolean | null = null;
  if (direction > 0 && travel > HIDE_TRAVEL && top > HIDE_AFTER) hidden = true;
  else if (direction < 0 && -travel > SHOW_TRAVEL) hidden = false;
  return { hidden, tracker: { last: top, anchor, direction } };
}

const overlayIsOpen = () =>
  document.querySelector('[role="dialog"], [role="alertdialog"], [data-vaul-drawer]') !== null;

export function useScrollChrome() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY);
    const scroller = () => document.scrollingElement ?? document.documentElement;
    let tracker: ChromeTracker = { last: Math.max(0, scroller().scrollTop), anchor: 0, direction: 0 };
    tracker.anchor = tracker.last;
    let settleUntil = 0;
    let current = false;
    let frame = 0;

    const apply = (next: boolean) => {
      if (next === current) return;
      current = next;
      settleUntil = performance.now() + SETTLE_MS;
      setHidden(next);
    };

    const read = () => {
      frame = 0;
      const el = scroller();
      const result = stepChrome(tracker, {
        scrollTop: el.scrollTop,
        maxScroll: el.scrollHeight - window.innerHeight,
        compact: query.matches,
        settling: performance.now() < settleUntil,
        overlayOpen: overlayIsOpen(),
      });
      tracker = result.tracker;
      if (result.hidden !== null) apply(result.hidden);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    query.addEventListener("change", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      query.removeEventListener("change", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const rootProps = { "data-chrome": hidden ? "hidden" : "shown" } as const;
  /** Put on each bar. */
  const barProps = { inert: hidden || undefined };

  return { hidden, rootProps, barProps };
}
