// Colour helpers for the custom theme editor (WCAG contrast based)

export const HEX_RE = /^#[0-9a-f]{6}$/i;

export const isValidHex = (value: string): boolean => HEX_RE.test(value);

const channels = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) || 0,
  parseInt(hex.slice(3, 5), 16) || 0,
  parseInt(hex.slice(5, 7), 16) || 0,
];

const toHex = ([r, g, b]: number[]): string =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

/** Blend `hex` toward `target` by `amount` (0..1). */
export const mix = (hex: string, target: string, amount: number): string => {
  const a = channels(hex);
  const b = channels(target);
  return toHex(a.map((v, i) => v + (b[i] - v) * amount));
};

export const luminance = (hex: string): number => {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: string, b: string): number => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

export const isDarkColor = (hex: string): boolean => luminance(hex) < 0.179;

/** Derive text/subtext/border/card from a background so they stay readable. */
export const deriveSurfaceColors = (background: string) => {
  const dark = isDarkColor(background);
  const ink = dark ? "#ffffff" : "#000000";

  const text = mix(background, ink, 0.9);
  let subtext = mix(background, ink, 0.55);
  for (let amt = 0.55; contrast(subtext, background) < 4.5 && amt < 0.9; ) {
    amt += 0.05;
    subtext = mix(background, ink, amt);
  }

  return {
    text,
    subtext,
    border: mix(background, ink, 0.12),
    card: mix(background, ink, 0.04),
  };
};

/** Hover shade of the main colour: darker on light themes, lighter on dark ones. */
export const deriveMainHover = (main: string, background: string): string =>
  mix(main, isDarkColor(background) ? "#ffffff" : "#000000", 0.15);
