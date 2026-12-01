import { PRIONATION_LOGO as L } from "@/data/prionation-logo";

interface PrionationLogoProps {
  /** rendered height in px; the width follows the logo's proportions */
  height?: number;
  className?: string;
}

/**
 * The PRIONATION.io capsule wordmark. It is drawn in the current text colour
 * and the ".io" letters are cut out in the page background, so it reads on
 * every theme.
 */
export function PrionationLogo({ height = 28, className }: PrionationLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={L.viewBox}
      width={(height * L.width) / L.height}
      height={height}
      fill="none"
      role="img"
      aria-label="PRIONATION.io"
      className={className}
    >
      <rect
        x={L.capsule.x}
        y={L.capsule.y}
        width={L.capsule.width}
        height={L.capsule.height}
        rx={L.capsule.rx}
        stroke="currentColor"
        strokeWidth={L.capsule.strokeWidth}
      />
      <path d={L.wordmark} fill="currentColor" />
      <rect
        x={L.pill.x}
        y={L.pill.y}
        width={L.pill.width}
        height={L.pill.height}
        rx={L.pill.rx}
        fill="currentColor"
      />
      <path d={L.io} fill="var(--logo-cutout, var(--app-background, #000))" />
    </svg>
  );
}
