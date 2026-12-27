import { cn } from "@/lib/cn";

export function TimelineItem({
  date,
  title,
  detail,
  last = false,
}: {
  date: string;
  title: string;
  detail: string;
  last?: boolean;
}) {
  return (
    <li className="relative grid grid-cols-[auto_1fr] gap-3.5 pb-6 last:pb-0">
      <div className="relative flex flex-col items-center">
        <span
          aria-hidden="true"
          className="mt-1.5 size-2 rounded-full border border-line-strong bg-canvas"
        />
        {last ? null : (
          <span aria-hidden="true" className="mt-1 w-px flex-1 bg-line" />
        )}
      </div>
      <div className="-mt-0.5">
        <p className="font-data text-[9.5px] uppercase tracking-[0.12em] text-muted">
          {date}
        </p>
        <p className="mt-1 text-[12.5px] text-fg">{title}</p>
        <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{detail}</p>
      </div>
    </li>
  );
}

export function Timeline({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <ol className={cn("mt-4", className)}>{children}</ol>;
}
