import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export function ChatBubble({
  from,
  author,
  body,
  time,
  ai = false,
  className,
}: {
  from: "me" | "them" | "system";
  author?: string;
  body: string;
  time?: string;
  ai?: boolean;
  className?: string;
}) {
  if (from === "system") {
    return (
      <div className={cn("my-1 flex justify-center", className)}>
        <p className="max-w-md rounded-pill border border-line bg-panel px-3.5 py-1.5 text-center text-[10.5px] leading-4 text-muted">
          {body}
        </p>
      </div>
    );
  }

  const mine = from === "me";

  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start", className)}>
      {!mine && author ? (
        <span className="font-data text-[9.5px] uppercase tracking-[0.08em] text-muted">
          {author}
        </span>
      ) : null}
      <div
        className={cn(
          "max-w-[85%] px-3.5 py-2.5 text-[12.5px] leading-5 sm:max-w-[75%]",
          mine
            ? "rounded-[14px_14px_4px_14px] bg-lime text-lime-ink"
            : "rounded-[14px_14px_14px_4px] border border-line bg-panel text-fg",
        )}
      >
        {ai ? (
          <span
            className={cn(
              "mb-1 flex items-center gap-1 font-data text-[9px] uppercase tracking-[0.1em]",
              mine ? "text-lime-ink opacity-70" : "text-muted",
            )}
          >
            <Sparkles aria-hidden="true" className="size-3" strokeWidth={1.75} />
            AI draft
          </span>
        ) : null}
        <p className="whitespace-pre-line">{body}</p>
      </div>
      {time ? (
        <span className="font-data text-[9px] uppercase tracking-[0.08em] text-muted">
          {time}
        </span>
      ) : null}
    </div>
  );
}
