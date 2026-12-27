"use client";

import Link from "next/link";
import { Bookmark, MessageSquare, Sparkles } from "lucide-react";
import { useState } from "react";
import type { AssistantResult } from "@/data/mock";
import { cn } from "@/lib/cn";
import { Badge } from "./badge";
import { Button, buttonVariants } from "./button";
import { useToast } from "./toast";

export function ResultCard({ result }: { result: AssistantResult }) {
  const [saved, setSaved] = useState(false);
  const { push } = useToast();

  return (
    <article
      className={cn(
        "rounded-product border p-3.5",
        result.sponsored ? "border-line-strong bg-panel" : "border-line bg-panel",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-[13px] font-medium text-fg">{result.name}</h3>
            {result.sponsored ? <Badge variant="outline">Sponsored</Badge> : null}
          </div>
          <p className="mt-1 font-data text-[9.5px] uppercase tracking-[0.08em] text-muted">
            {result.meta}
          </p>
        </div>
        <Sparkles aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-muted" strokeWidth={1.75} />
      </div>

      <p className="mt-2.5 flex gap-1.5 text-[11.5px] leading-5 text-muted">
        <span className="shrink-0 font-data text-[9px] uppercase tracking-[0.1em] text-muted">
          Why
        </span>
        <span>{result.why}</span>
      </p>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {result.tags.map((tag) => (
          <Badge key={tag}>{tag}</Badge>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
        <Link
          href={result.href}
          className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
        >
          Open
        </Link>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setSaved((value) => !value);
            push(saved ? "Removed from saved" : "Saved to watchlist");
          }}
          aria-pressed={saved}
        >
          <Bookmark
            aria-hidden="true"
            className={cn("size-3.5", saved && "fill-current")}
            strokeWidth={1.75}
          />
          {saved ? "Saved" : "Save"}
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto">
          <MessageSquare aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          Message
        </Button>
      </div>
    </article>
  );
}
