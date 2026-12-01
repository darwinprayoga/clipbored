"use client";

import { useEffect, useRef, useState } from "react";
import { useAppTheme } from "@/contexts/theme-context";
import { MASCOTS } from "@/data/mascots";
import { useCommand } from "@/lib/commands";
import { localUtils } from "@/utils/storage-utils";

const SIZE = 48; // 12 pixels x 4
const SPEED = 70; // px per second while wandering
const EDGE = 8;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * A small pixel mascot for themes that have one. It wanders around the window
 * and hops to wherever the user clicks or taps. It never receives pointer
 * events, so it cannot get in the way; it stands still for reduced-motion
 * users and can be hidden from the command palette.
 */
export function ThemeMascot() {
  const { currentTheme } = useAppTheme();
  const mascot = currentTheme.mascot ? MASCOTS[currentTheme.mascot] : null;
  const [enabled, setEnabled] = useState(() => localUtils.get("mascotEnabled") !== false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [duration, setDuration] = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);
  const [hop, setHop] = useState(0);
  const posRef = useRef({ x: 0, y: 0 });

  useCommand("mascot:toggle", () => {
    setEnabled((prev) => {
      localUtils.set("mascotEnabled", !prev);
      return !prev;
    });
  });

  const active = !!mascot && enabled;

  useEffect(() => {
    if (!active) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;

    const bounds = () => ({
      maxX: window.innerWidth - SIZE - EDGE,
      // stay clear of the bottom tab bar on phones
      maxY: window.innerHeight - SIZE - (window.innerWidth < 1024 ? 84 : EDGE),
    });

    const moveTo = (x: number, y: number, seconds: number) => {
      const { maxX, maxY } = bounds();
      const next = { x: clamp(x, EDGE, maxX), y: clamp(y, EDGE, maxY) };
      if (next.x !== posRef.current.x) setFacingLeft(next.x < posRef.current.x);
      posRef.current = next;
      setDuration(seconds);
      setPos(next);
    };

    const wander = () => {
      const { maxX, maxY } = bounds();
      const x = EDGE + Math.random() * (maxX - EDGE);
      const y = EDGE + Math.random() * (maxY - EDGE);
      const distance = Math.hypot(x - posRef.current.x, y - posRef.current.y);
      const seconds = distance / SPEED;
      moveTo(x, y, seconds);
      timer = setTimeout(wander, seconds * 1000 + 1500 + Math.random() * 3000);
    };

    // start in the lower right corner
    const start = bounds();
    posRef.current = { x: start.maxX, y: start.maxY };
    setDuration(0);
    setPos(posRef.current);
    if (reduced.matches) return;

    timer = setTimeout(wander, 1200);

    const onPointerDown = (e: PointerEvent) => {
      clearTimeout(timer);
      // land just above the pointer so it does not cover what was clicked
      moveTo(e.clientX - SIZE / 2, e.clientY - SIZE - 10, 0.35);
      setHop((n) => n + 1);
      timer = setTimeout(wander, 2600);
    };
    const onResize = () => moveTo(posRef.current.x, posRef.current.y, 0);

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [active, currentTheme.name]);

  if (!active || !mascot || !pos) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="theme-mascot"
      className="theme-mascot"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        transitionDuration: `${duration}s`,
        transitionTimingFunction: duration < 1 ? "cubic-bezier(.3,1.4,.5,1)" : "linear",
      }}
    >
      {/* remounting on each hop restarts the hop animation */}
      <div key={hop} className={hop ? "theme-mascot-body is-hopping" : "theme-mascot-body"}>
        <svg
          viewBox="0 0 12 12"
          width={SIZE}
          height={SIZE}
          shapeRendering="crispEdges"
          style={{ transform: facingLeft ? "scaleX(-1)" : undefined }}
        >
          {mascot.rows.flatMap((row, y) =>
            [...row].map((cell, x) =>
              cell === "." ? null : (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={mascot.palette[cell]} />
              ),
            ),
          )}
        </svg>
        {hop > 0 && <span className="theme-mascot-burst" />}
      </div>
    </div>
  );
}
