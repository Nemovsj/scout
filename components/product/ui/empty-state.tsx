import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = "empty",
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: "empty" | "error";
  className?: string;
}) {
  const Glyph = tone === "error" ? AlertTriangle : Icon;
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-product border border-line bg-panel px-6 py-14 text-center",
        className,
      )}
    >
      <span className="grid size-10 place-items-center rounded-full border border-line text-muted">
        <Glyph aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </span>
      <h3 className="mt-4 text-[14px] font-medium text-fg">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-5 text-muted">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
