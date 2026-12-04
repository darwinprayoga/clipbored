"use client";

import { useEffect, useState } from "react";

/** Below Tailwind's `sm` (640px): the phone layout. Keep in step with `max-sm:`. */
export const PHONE_QUERY = "(max-width: 639.98px)";

/** Tracks a CSS media query. Returns false until mounted (client-only pages). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );

  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    onChange();
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}
