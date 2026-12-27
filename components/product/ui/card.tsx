import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({
  children,
  className,
  plain = false,
}: {
  children: ReactNode;
  className?: string;
  plain?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-product border border-line",
        plain ? "bg-canvas" : "bg-panel",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  meta,
  action,
  className,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <div>
        <h2 className="text-[13px] font-medium text-fg">{title}</h2>
        {meta ? (
          <p className="mt-1 font-data text-[10px] uppercase tracking-[0.1em] text-muted">
            {meta}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  accent = false,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-tile border border-line bg-canvas px-4 py-3.5",
        className,
      )}
    >
      <p className="font-data text-[10px] uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 font-data text-[22px] leading-none tracking-[-0.02em]",
          accent ? "text-fg" : "text-fg",
        )}
      >
        {value}
        {accent ? (
          <span aria-hidden="true" className="ml-1.5 inline-block size-1.5 rounded-full bg-lime align-middle" />
        ) : null}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}
