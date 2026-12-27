"use client";

import { useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { ShortComments } from "@/components/ShortComments";
import { ShortShare } from "@/components/ShortShare";
import { exploreRoleLabel, statLine } from "@/lib/explore";
import type { Person } from "@/lib/people";
import type { Short } from "@/lib/shorts";
import { useBackClose } from "@/lib/useBackClose";

export type ClipStats = {
  likes: number;
  liked: boolean;
  saves: number;
  saved: boolean;
  comments: number;
  shares: number;
};

/**
 * Clip viewer over the grid: video on the left; author, caption, comments,
 * and actions on the right. Left/right arrows move between clips; Escape
 * closes the viewer.
 */
export function ExploreViewer({
  current,
  stat,
  index,
  total,
  following,
  sharePeople,
  onClose,
  onPrev,
  onNext,
  onStatChange,
}: {
  current: Short;
  stat: ClipStats;
  index: number;
  total: number;
  following: Set<string>;
  sharePeople: Person[];
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStatChange: (patch: Partial<ClipStats>) => void;
}) {
  const author = current.author;
  const stats = statLine(author);
  const role = exploreRoleLabel(author.role);
  const closeViewer = useBackClose(true, onClose);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const editing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (event.key === "Escape") {
        // Let the share popover handle its own Escape first.
        if (
          document.querySelector(
            '[role="dialog"][aria-label="Share clip"]',
          )
        ) {
          return;
        }
        event.preventDefault();
        closeViewer();
        return;
      }

      if (editing) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
      }
    }

    // Capture runs before the share popover's own Escape handler, so the
    // viewer can stand aside while the popover is open.
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeViewer, onPrev, onNext]);

  const handleCountChange = useCallback(
    (count: number) => onStatChange({ comments: count }),
    [onStatChange],
  );

  async function toggleLike() {
    const nextLiked = !stat.liked;
    const previous = { liked: stat.liked, likes: stat.likes };
    onStatChange({
      liked: nextLiked,
      likes: Math.max(0, stat.likes + (nextLiked ? 1 : -1)),
    });

    try {
      const response = await fetch(`/api/shorts/${current.id}/like`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("like failed");
      const data = (await response.json()) as { liked: boolean; likes: number };
      onStatChange({ liked: data.liked, likes: data.likes });
    } catch {
      onStatChange(previous);
    }
  }

  async function toggleSave() {
    const nextSaved = !stat.saved;
    const previous = { saved: stat.saved, saves: stat.saves };
    onStatChange({
      saved: nextSaved,
      saves: Math.max(0, stat.saves + (nextSaved ? 1 : -1)),
    });

    try {
      const response = await fetch(`/api/shorts/${current.id}/save`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("save failed");
      const data = (await response.json()) as { saved: boolean; saves: number };
      onStatChange({ saved: data.saved, saves: data.saves });
    } catch {
      onStatChange(previous);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="app-portal app-explore app-clip-viewer app-modal fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeViewer();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Clip by ${author.name}`}
        className="app-modal-panel app-clip-panel pop-in relative flex h-[min(88svh,780px)] w-[min(1080px,95vw)] overflow-hidden rounded-2xl bg-[var(--paper)] text-[var(--ink)] shadow-2xl max-lg:flex-col"
      >
        {/* Video on the left (top on phones and tablets) */}
        <div className="app-clip-stage relative flex min-h-0 min-w-0 flex-1 items-center justify-center bg-[#0b0c0b] max-lg:h-[42vh] max-lg:flex-none">
          <div
            className="relative h-full max-w-full"
            style={{ aspectRatio: "9 / 16" }}
          >
            {current.videoUrl ? (
              <video
                key={current.id}
                src={current.videoUrl}
                poster={current.poster ?? undefined}
                className="absolute inset-0 h-full w-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="metadata"
              />
            ) : current.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={current.poster}
                alt={`${current.sport} clip by ${author.name}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#2f3a33] via-[#161b18] to-[#0e110f]" />
            )}
          </div>

          <span className="absolute left-4 top-4 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
            {index + 1} / {total}
          </span>

          {total > 1 ? (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous clip"
                className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next clip"
                className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70"
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {/* Author, caption, comments, and actions on the right (below on phones) */}
        <div className="flex min-h-0 w-[350px] shrink-0 flex-col border-l app-rule bg-[var(--paper)] max-lg:w-full max-lg:flex-1 max-lg:border-l-0 xl:w-[380px]">
          <header className="border-b app-rule-soft px-4 pb-3 pt-3">
            <div className="flex items-start gap-3">
              <Link
                href={`/profile/${author.id}`}
                aria-label={`Open ${author.name}'s profile`}
                className="shrink-0 rounded-full transition-opacity hover:opacity-85"
              >
                <Avatar person={author} size={42} />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/profile/${author.id}`}
                  className="block truncate text-[13.5px] font-semibold leading-tight text-[var(--ink)] hover:underline hover:underline-offset-2"
                >
                  {author.name}
                </Link>
                <p className="mt-0.5 truncate text-[11.5px] text-[var(--muted)]">
                  {role} · {author.sport}
                </p>
                {author.school ? (
                  <p className="mt-0.5 truncate text-[11.5px] text-[var(--faint)]">
                    {author.school}
                  </p>
                ) : null}
                {stats ? (
                  <p className="mt-1 truncate text-[11.5px] font-medium text-[var(--ink)]">
                    {stats}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => closeViewer()}
                aria-label="Close clip viewer"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <Link
                href={`/profile/${author.id}`}
                className="text-[11.5px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                View profile
              </Link>
              {current.mine ? (
                <span className="app-chip">Your clip</span>
              ) : (
                <FollowButton
                  userId={author.id}
                  initialFollowing={following.has(author.id)}
                  accent
                />
              )}
            </div>
          </header>

          {current.caption ? (
            <div className="border-b app-rule-soft px-4 py-3">
              <p className="whitespace-pre-wrap text-[13px] leading-5 text-[var(--ink)]">
                {current.caption}
              </p>
            </div>
          ) : null}

          <div className="min-h-0 flex-1">
            <ShortComments
              shortId={current.id}
              open
              onClose={onClose}
              onCountChange={handleCountChange}
              variant="inline"
            />
          </div>

          <div className="flex items-center justify-between gap-1 border-t app-rule-soft px-2.5 py-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => void toggleLike()}
                aria-pressed={stat.liked}
                aria-label={`${stat.liked ? "Unlike" : "Like"} clip · ${stat.likes} ${stat.likes === 1 ? "like" : "likes"}`}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  stat.liked
                    ? "text-[var(--accent-strong)]"
                    : "text-[var(--ink)] hover:bg-black/[0.05]"
                }`}
              >
                <Heart
                  size={19}
                  strokeWidth={stat.liked ? 2.2 : 1.8}
                  className={
                    stat.liked ? "fill-[var(--accent)] text-[var(--accent)]" : ""
                  }
                  aria-hidden="true"
                />
                <span className="tabular-nums">{stat.likes}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  document
                    .querySelector<HTMLTextAreaElement>(
                      'textarea[aria-label="Comment text"]',
                    )
                    ?.focus();
                }}
                aria-label={`Comments · ${stat.comments}`}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-black/[0.05]"
              >
                <MessageCircle size={19} strokeWidth={1.8} aria-hidden="true" />
                <span className="tabular-nums">{stat.comments}</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleSave()}
                aria-pressed={stat.saved}
                aria-label={`${stat.saved ? "Remove from saved" : "Save for later"} · ${stat.saves} ${stat.saves === 1 ? "save" : "saves"}`}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  stat.saved
                    ? "text-[var(--accent-strong)]"
                    : "text-[var(--ink)] hover:bg-black/[0.05]"
                }`}
              >
                <Bookmark
                  size={19}
                  strokeWidth={stat.saved ? 2.2 : 1.8}
                  className={
                    stat.saved ? "fill-[var(--accent)] text-[var(--accent)]" : ""
                  }
                  aria-hidden="true"
                />
                <span className="tabular-nums">{stat.saves}</span>
              </button>
            </div>

            <ShortShare
              shortId={current.id}
              people={sharePeople}
              shares={stat.shares}
              onSharesChange={(shares) => onStatChange({ shares })}
              tone="light"
              layout="inline"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
