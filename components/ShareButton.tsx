"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";

/**
 * Copies a link to the post. There is no post permalink route yet, so the
 * link points at the post's anchor on the feed.
 */
export function ShareButton({ postId }: { postId: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function share() {
    const url = `${window.location.origin}/dashboard#post-${postId}`;

    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2400);
  }

  return (
    <button type="button" onClick={() => void share()} className="app-action">
      {state === "copied" ? (
        <Check size={17} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Share2 size={17} strokeWidth={1.8} aria-hidden="true" />
      )}
      <span className="text-[12.5px] font-medium">
        {state === "copied"
          ? "Link copied"
          : state === "failed"
            ? "Copy failed"
            : "Share"}
      </span>
      <span role="status" className="sr-only">
        {state === "copied" ? "Link to this post copied to clipboard" : ""}
      </span>
    </button>
  );
}
