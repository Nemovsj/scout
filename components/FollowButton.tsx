"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Follow control used in suggestions, the directory, and the profile header. */
export function FollowButton({
  userId,
  initialFollowing,
  size = "sm",
  className = "",
  accent = false,
}: {
  userId: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
  className?: string;
  /** Orange main action on Explore; other surfaces keep the ink button. */
  accent?: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);

    const previous = following;
    setFollowing(!previous);

    try {
      const response = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        setFollowing(previous);
        return;
      }

      const data = (await response.json()) as { following: boolean };
      setFollowing(data.following);
      router.refresh();
    } catch {
      setFollowing(previous);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={pending}
      aria-pressed={following}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium transition-colors disabled:opacity-50 ${
        size === "md"
          ? "h-[2.35rem] px-[1.1rem] text-[0.84rem] font-semibold"
          : "h-8 px-3 text-[12.5px]"
      } ${
        following
          ? "border border-[var(--rule)] text-[var(--muted)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
          : accent
            ? "bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            : "bg-[var(--ink)] text-[var(--paper)] hover:bg-[#2b2b24]"
      } ${className}`}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
