import { SITE_NAME } from "@/lib/site";

/**
 * The site logo: the word "جاهز" drawn as one line, with a check in place of the first letter's dot.
 * Set the height with className. The browser tab uses the short mark in src/app/icon.svg.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="14 2 146 68"
      role="img"
      aria-label={SITE_NAME}
      fill="none"
      stroke="currentColor"
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* ج and ا */}
      <path d="M122 20H130C143 20 151 30 155 43H118C110 43 106 39 106 31V7" />
      {/* ه and ز */}
      <path d="M42 43H74C87 43 93 37 93 29C93 18 82 11 64 11C76 18 80 31 74 43M64 43C58 37 57 28 64 22M42 30V43C42 55 34 62 21 62" />
      <circle cx="42" cy="14" r="5.8" fill="currentColor" stroke="none" />
      <path d="M124 58.5L130.5 65L143 53" className="stroke-success" />
    </svg>
  );
}
