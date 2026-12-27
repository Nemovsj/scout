"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

/** Heart toggle that writes through to /api/posts/:id/like. */
export function LikeButton({
  postId,
  initialLiked,
  initialLikes,
  label = "likes",
}: {
  postId: string;
  initialLiked: boolean;
  initialLikes: number;
  label?: string;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [likes, setLikes] = useState(initialLikes);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);

    // Optimistic flip; the server response is authoritative.
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikes((count) => Math.max(0, count + (nextLiked ? 1 : -1)));

    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
      });

      if (response.ok) {
        const data = (await response.json()) as { liked: boolean; likes: number };
        setLiked(data.liked);
        setLikes(data.likes);
      }
    } catch {
      setLiked(!nextLiked);
      setLikes((count) => Math.max(0, count + (nextLiked ? -1 : 1)));
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={liked}
      aria-label={`${liked ? "Unlike" : "Like"} post · ${likes} ${label}`}
      className={`app-action ${liked ? "text-[var(--ink)]" : ""}`}
    >
      <Heart
        size={17}
        strokeWidth={liked ? 2 : 1.8}
        className={liked ? "app-like-on" : ""}
        aria-hidden="true"
      />
      <span className="text-[12.5px] font-medium tabular-nums">{likes}</span>
    </button>
  );
}
