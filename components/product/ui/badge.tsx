import { BadgeCheck } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Tooltip } from "./tooltip";

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: ReactNode;
  variant?: "neutral" | "lime" | "outline";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-2 py-0.5 font-data text-[10px] uppercase tracking-[0.08em]",
        variant === "neutral" && "border-line bg-panel text-muted",
        variant === "lime" && "border-transparent bg-lime text-lime-ink",
        variant === "outline" && "border-line-strong bg-transparent text-fg",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "open" | "closed" | "live" | "neutral";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border border-line bg-panel px-2.5 py-1 text-[11px] text-fg",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          tone === "open" || tone === "live" ? "bg-lime" : "bg-muted/60",
        )}
      />
      {children}
    </span>
  );
}

export function VerifiedBadge({
  what = "Identity and school or organization affiliation confirmed.",
  withLabel = false,
  className,
}: {
  what?: string;
  withLabel?: boolean;
  className?: string;
}) {
  return (
    <Tooltip label={what}>
      <span
        className={cn(
          "inline-flex items-center gap-1 align-middle text-muted",
          className,
        )}
        tabIndex={0}
        aria-label={`Verified: ${what}`}
      >
        <BadgeCheck
          aria-hidden="true"
          className="size-4 text-lime-strong"
          strokeWidth={2}
        />
        {withLabel ? (
          <span className="font-data text-[10px] uppercase tracking-[0.08em]">
            Verified
          </span>
        ) : null}
      </span>
    </Tooltip>
  );
}
