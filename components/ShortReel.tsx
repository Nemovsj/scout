"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Heart, MessageCircle, Plus } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { ShortComments } from "@/components/ShortComments";
import { ShortShare } from "@/components/ShortShare";
import type { Person } from "@/lib/people";
import type { Short } from "@/lib/shorts";
import { ROLES } from "@/lib/validation";

function roleLabel(role: Person["role"]) {
  return ROLES.find((item) => item.value === role)?.label ?? role;
}

/**
 * One vertical sports clip in Explore. Profile links, the plus badge on the
 * avatar, public like/save counts, comments, and sharing all live on the card.
 */
export function ShortReel({
  short,
  sharePeople,
}: {
  short: Short;
  sharePeople: Person[];
}) {
  const [liked, setLiked] = useState(short.liked);
  const [likes, setLikes] = useState(short.likes);
  const [saved, setSaved] = useState(short.saved);
  const [saves, setSaves] = useState(short.saves);
  const [commentsCount, setCommentsCount] = useState(short.comments);
  const [shares, setShares] = useState(short.shares);
  const [commentsOpen, setCommentsOpen] = useState(false);

  async function toggleLike() {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikes((count) => Math.max(0, count + (nextLiked ? 1 : -1)));

    try {
      const response = await fetch(`/api/shorts/${short.id}/like`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("like failed");
      const data = (await response.json()) as { liked: boolean; likes: number };
      setLiked(data.liked);
      setLikes(data.likes);
    } catch {
      setLiked(!nextLiked);
      setLikes((count) => Math.max(0, count + (nextLiked ? -1 : 1)));
    }
  }

  async function toggleSave() {
    const nextSaved = !saved;
    setSaved(nextSaved);
    setSaves((count) => Math.max(0, count + (nextSaved ? 1 : -1)));

    try {
      const response = await fetch(`/api/shorts/${short.id}/save`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("save failed");
      const data = (await response.json()) as { saved: boolean; saves: number };
      setSaved(data.saved);
      setSaves(data.saves);
    } catch {
      setSaved(!nextSaved);
      setSaves((count) => Math.max(0, count + (nextSaved ? -1 : 1)));
    }
  }

  const profileHref = `/profile/${short.author.id}`;

  return (
    <article className="relative mx-auto w-full max-w-[360px]">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[1.75rem] bg-[#171b18] text-white shadow-[0_26px_60px_-34px_rgba(31,39,35,0.7)]">
        {short.videoUrl ? (
          <video
            src={short.videoUrl}
            poster={short.poster ?? undefined}
            className="absolute inset-0 size-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
        ) : short.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={short.poster}
            alt={`${short.sport} clip by ${short.author.name}`}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2f3a33] via-[#161b18] to-[#0e110f]" />
        )}

        <div
          className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/85"
          aria-hidden="true"
        />

        <span className="absolute left-4 top-4 z-20 rounded-full bg-black/35 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.13em] text-white/90 backdrop-blur-sm">
          {short.sport}
        </span>

        {/* Right-side actions: public likes, comments, public saves, share. */}
        <div className="absolute bottom-5 right-3 z-20 flex flex-col items-center gap-4 text-white">
          <button
            type="button"
            onClick={() => void toggleLike()}
            aria-pressed={liked}
            aria-label={`${liked ? "Unlike" : "Like"} clip · ${likes} ${likes === 1 ? "like" : "likes"}`}
            className="flex flex-col items-center gap-1 drop-shadow"
          >
            <Heart
              size={24}
              strokeWidth={liked ? 2.2 : 1.9}
              className={liked ? "fill-[var(--accent)] text-[var(--accent)]" : ""}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-semibold tabular-nums">
              {likes}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            aria-label={`Comments · ${commentsCount}`}
            className="flex flex-col items-center gap-1 drop-shadow"
          >
            <MessageCircle size={23} strokeWidth={1.9} aria-hidden="true" />
            <span className="text-[10.5px] font-semibold tabular-nums">
              {commentsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void toggleSave()}
            aria-pressed={saved}
            aria-label={`${saved ? "Remove from saved" : "Save for later"} · ${saves} ${saves === 1 ? "save" : "saves"}`}
            className="flex flex-col items-center gap-1 drop-shadow"
          >
            <Bookmark
              size={23}
              strokeWidth={saved ? 2.2 : 1.9}
              className={saved ? "fill-[var(--sun)] text-[var(--sun)]" : ""}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-semibold tabular-nums">
              {saves}
            </span>
          </button>

          <ShortShare
            shortId={short.id}
            people={sharePeople}
            shares={shares}
            onSharesChange={setShares}
          />
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end p-4 pr-[4.25rem]">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="relative shrink-0">
                <Link
                  href={profileHref}
                  aria-label={`Open ${short.author.name}'s profile`}
                  className="block rounded-full transition-transform hover:scale-[1.03]"
                >
                  <Avatar person={short.author} size={44} />
                </Link>
                <Link
                  href={profileHref}
                  aria-label={`View ${short.author.name}'s profile`}
                  className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] ring-2 ring-[#1a211d] transition-transform hover:scale-110"
                >
                  <Plus size={12} strokeWidth={3} aria-hidden="true" />
                </Link>
              </div>

              <div className="min-w-0">
                <Link
                  href={profileHref}
                  className="block truncate text-[13.5px] font-semibold leading-tight text-white hover:underline"
                >
                  {short.author.name}
                  {short.mine ? " · You" : ""}
                </Link>
                <p className="mt-0.5 truncate text-[11px] text-white/70">
                  {roleLabel(short.author.role)} · {short.author.sport}
                </p>
              </div>
            </div>

            {short.caption ? (
              <p className="mt-2.5 line-clamp-3 text-[12.5px] leading-5 text-white/90">
                {short.caption}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ShortComments
        shortId={short.id}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCountChange={setCommentsCount}
      />
    </article>
  );
}
