import { cn } from "@/lib/cn";

export function Progress({
  value,
  label,
  showValue = true,
  className,
}: {
  value: number;
  label: string;
  showValue?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-data text-[10px] uppercase tracking-[0.1em] text-muted">
          {label}
        </span>
        {showValue ? (
          <span className="font-data text-[10px] text-fg">{clamped}%</span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-1.5 w-full overflow-hidden rounded-pill bg-tile"
      >
        <div
          className="h-full rounded-pill bg-lime-strong transition-[width] duration-200"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
