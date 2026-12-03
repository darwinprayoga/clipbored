import { describe, expect, it } from "vitest";
import { stepChrome, type ChromeInput, type ChromeTracker } from "@/hooks/use-scroll-chrome";

const base: ChromeInput = { scrollTop: 0, maxScroll: 2000, compact: true, settling: false, overlayOpen: false };
const fresh: ChromeTracker = { last: 0, anchor: 0, direction: 0 };

/** Replays scroll positions, returning the bars' state after each one (null = unchanged). */
function replay(positions: number[], extra: Partial<ChromeInput> = {}) {
  let tracker = fresh;
  let shown = true;
  return positions.map((scrollTop) => {
    const r = stepChrome(tracker, { ...base, ...extra, scrollTop });
    tracker = r.tracker;
    if (r.hidden !== null) shown = !r.hidden;
    return shown;
  });
}

describe("stepChrome", () => {
  it("hides after scrolling down past the threshold, shows on the smallest scroll up", () => {
    expect(replay([20, 50, 70, 90, 140, 200, 198, 190])).toEqual([true, true, false, false, false, false, false, true]);
  });

  it("keeps the bars near the top of the page", () => {
    expect(replay([5, 30, 60, 64])).toEqual([true, true, true, true]);
  });

  it("keeps the bars when the page barely scrolls", () => {
    expect(replay([40, 90, 150, 190], { maxScroll: 150 })).toEqual([true, true, true, true]);
  });

  it("does nothing on a wide screen", () => {
    expect(replay([100, 300, 500], { compact: false })).toEqual([true, true, true]);
  });

  it("does not hide while a dialog or drawer is open", () => {
    expect(replay([100, 300, 500], { overlayOpen: true })).toEqual([true, true, true]);
  });

  it("clamps iOS rubber-banding at both ends", () => {
    // a bounce past the bottom reads as scrolling back up by a few px only after clamping
    expect(replay([1900, 2000, 2060, 2000]).at(-1)).toBe(false);
    expect(replay([300, -40])).toEqual([false, true]);
  });

  it("ignores scroll events inside the transition", () => {
    const hidden = stepChrome(fresh, { ...base, scrollTop: 50 });
    expect(hidden.hidden).toBeNull();
    const down = stepChrome(hidden.tracker, { ...base, scrollTop: 140 });
    expect(down.hidden).toBe(true);
    const settling = stepChrome(down.tracker, { ...base, scrollTop: 120, settling: true });
    expect(settling.hidden).toBeNull();
    const after = stepChrome(settling.tracker, { ...base, scrollTop: 118 });
    expect(after.hidden).toBeNull();
    // a real scroll up once the transition is over brings the bars back
    expect(stepChrome(after.tracker, { ...base, scrollTop: 100 }).hidden).toBe(false);
  });
});
