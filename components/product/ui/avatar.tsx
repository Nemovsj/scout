import { cn, initials } from "@/lib/cn";

const sizes = {
  xs: "size-6 text-[9px]",
  sm: "size-8 text-[10px]",
  md: "size-10 text-[12px]",
  lg: "size-14 text-[15px]",
  xl: "size-20 text-[20px]",
} as const;

export function Avatar({
  name,
  size = "md",
  className,
  quiet = false,
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
  quiet?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 select-none place-items-center rounded-full border font-data font-medium uppercase tracking-[0.02em]",
        quiet
          ? "border-line bg-canvas text-muted"
          : "border-line-strong bg-tile text-fg",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
