import { site } from "@/lib/site";

/** Petal angles for the flower mark: four solid cardinal petals and four
 * softer diagonal petals around a solid centre. */
const PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Scout's flower mark. It draws in `currentColor`, so it is near-black on
 * light surfaces and light on dark ones; every other petal sits at 55%
 * opacity to keep the two-tone look of the main logo.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="8.5 8.5 47 47"
      className={`logo-mark shrink-0 ${className}`}
      fill="currentColor"
      aria-hidden="true"
    >
      {PETAL_ANGLES.map((angle, index) => (
        <ellipse
          key={angle}
          cx="32"
          cy="19"
          rx="5.2"
          ry="10.5"
          transform={`rotate(${angle} 32 32)`}
          fillOpacity={index % 2 === 1 ? 0.55 : 1}
        />
      ))}
      <circle cx="32" cy="32" r="3" />
    </svg>
  );
}

export function Logo({
  className = "",
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-8 w-8" />
      {showWordmark ? (
        <span className="text-[17px] font-medium tracking-[-0.035em]">
          {site.wordmark}
        </span>
      ) : null}
    </span>
  );
}
