"use client";

import { useState } from "react";
import { Grid3x3, Pin, Play, Tag, Bookmark } from "lucide-react";
import type { Post } from "@/lib/social";
import type { ProfileClip } from "@/lib/profile";

type TabId = "posts" | "clips" | "tagged" | "saved";

function sortPinned(posts: Post[], pinnedIds: string[]) {
  const order = new Map(pinnedIds.map((id, index) => [id, index]));
  return [...posts].sort((a, b) => {
    const aPin = order.get(a.id);
    const bPin = order.get(b.id);
    if (aPin !== undefined && bPin !== undefined) return aPin - bPin;
    if (aPin !== undefined) return -1;
    if (bPin !== undefined) return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function PostTile({
  post,
  pinned,
  canPin,
  pinBusy,
  onTogglePin,
  showAuthor,
}: {
  post: Post;
  pinned: boolean;
  canPin: boolean;
  pinBusy: boolean;
  onTogglePin: (postId: string) => void;
  showAuthor?: boolean;
}) {
  return (
    <li
      id={`post-${post.id}`}
      className="group relative aspect-square scroll-mt-24 overflow-hidden rounded-lg bg-[var(--paper-sunken)] sm:rounded-xl"
    >
      {post.videoUrl ? (
        <>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            src={post.videoUrl}
            muted
            playsInline
            preload="metadata"
            className="size-full object-cover"
          />
          <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white">
            <Play size={11} fill="currentColor" aria-hidden="true" />
          </span>
          <span className="absolute bottom-1.5 left-2 text-[11.5px] tabular-nums text-white/90 drop-shadow">
            ♥ {post.likes}
          </span>
        </>
      ) : post.image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image}
            alt={post.body || "Post photo"}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute bottom-1.5 left-2 text-[11.5px] tabular-nums text-white/90 drop-shadow">
            ♥ {post.likes}
          </span>
        </>
      ) : (
        <div className="flex size-full items-center justify-center bg-[var(--paper-sunken)] p-2.5 transition-transform duration-300 group-hover:scale-[1.02] sm:p-3">
          <p className="line-clamp-5 text-center text-[11.5px] leading-5 app-soft sm:text-[12.5px]">
            {post.body}
          </p>
        </div>
      )}

      {showAuthor ? (
        <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-medium text-white">
          {post.author.name}
        </span>
      ) : null}

      {pinned ? (
        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink)] shadow-sm">
          <Pin size={10} aria-hidden="true" />
          Pinned
        </span>
      ) : null}

      {canPin ? (
        <button
          type="button"
          onClick={() => onTogglePin(post.id)}
          disabled={pinBusy}
          aria-label={pinned ? "Unpin post" : "Pin post"}
          aria-pressed={pinned}
          title={pinned ? "Unpin post" : "Pin post"}
          className={`absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full shadow-sm transition-colors disabled:opacity-50 ${
            pinned
              ? "bg-[var(--ink)] text-white"
              : "bg-white/95 text-[var(--ink)] hover:bg-white"
          }`}
        >
          <Pin size={13} aria-hidden="true" />
        </button>
      ) : null}
    </li>
  );
}

function ClipTile({ clip }: { clip: ProfileClip }) {
  return (
    <li className="relative aspect-square overflow-hidden rounded-lg bg-[var(--paper-sunken)] sm:rounded-xl">
      {clip.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={clip.poster}
          alt={clip.caption}
          className="size-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-[var(--paper-sunken)] p-2.5 text-center text-[11.5px] leading-5 app-soft">
          {clip.caption}
        </div>
      )}
      <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white">
        <Play size={11} fill="currentColor" aria-hidden="true" />
      </span>
      <span className="absolute inset-x-1.5 bottom-1.5 truncate text-[10.5px] font-medium text-white drop-shadow">
        {clip.saved ? "Saved · " : ""}
        ♥ {clip.likes}
      </span>
    </li>
  );
}

/**
 * Profile content tabs: Posts, Clips, Tagged, and Saved (owner only). Owners
 * can pin up to three posts; the server enforces the limit.
 */
export function ProfileTabs({
  posts: initialPosts,
  pinnedIds: initialPinned,
  clips,
  tagged,
  saved,
  isOwner,
  firstName,
  totalPosts,
}: {
  posts: Post[];
  pinnedIds: string[];
  clips: ProfileClip[];
  tagged: Post[];
  saved: ProfileClip[] | null;
  isOwner: boolean;
  firstName: string;
  totalPosts: number;
}) {
  const [tab, setTab] = useState<TabId>("posts");
  const [pinnedIds, setPinnedIds] = useState(initialPinned);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const tabs: { id: TabId; label: string; icon: typeof Grid3x3; count: number }[] = [
    { id: "posts", label: "Posts", icon: Grid3x3, count: totalPosts },
    { id: "clips", label: "Clips", icon: Play, count: clips.length },
    { id: "tagged", label: "Tagged", icon: Tag, count: tagged.length },
    ...(isOwner && saved
      ? [{ id: "saved" as TabId, label: "Saved", icon: Bookmark, count: saved.length }]
      : []),
  ];

  async function togglePin(postId: string) {
    if (pinBusy) return;
    setPinBusy(true);
    setPinError(null);
    try {
      const response = await fetch("/api/profile/pins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        pinnedIds?: string[];
      };
      if (!response.ok) {
        setPinError(data.error ?? "Could not update the pin.");
        return;
      }
      if (data.pinnedIds) setPinnedIds(data.pinnedIds);
    } catch {
      setPinError("Could not reach the server. Try again.");
    } finally {
      setPinBusy(false);
    }
  }

  const sortedPosts = sortPinned(initialPosts, pinnedIds);
  const empty = (title: string, body: string) => (
    <div className="px-6 py-12 text-center">
      <p className="app-ink text-[14px] font-medium">{title}</p>
      <p className="app-muted mx-auto mt-1.5 max-w-[320px] text-[12.5px] leading-5">{body}</p>
    </div>
  );

  return (
    <section aria-label="Profile content" className="pb-8 pt-2">
      <div className="profile-tabs flex items-center justify-center gap-1 overflow-x-auto border-b app-rule px-2 no-scrollbar sm:gap-3">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`profile-tab -mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                active
                  ? "border-[var(--ink)] text-[var(--ink)]"
                  : "border-transparent text-[var(--faint)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon size={14} strokeWidth={2} aria-hidden="true" />
              {item.label}
              <span className="app-faint font-medium tabular-nums">{item.count}</span>
            </button>
          );
        })}
      </div>

      {pinError ? (
        <p role="alert" className="mt-3 text-center text-[12px] text-[var(--danger)]">
          {pinError}
        </p>
      ) : null}
      {isOwner && tab === "posts" && initialPosts.length > 0 ? (
        <p className="app-faint mt-2.5 px-3 text-center text-[11.5px]">
          Pin up to 3 posts ({pinnedIds.length}/3 pinned).
        </p>
      ) : null}

      {tab === "posts" ? (
        initialPosts.length === 0 ? (
          empty(
            "No posts yet",
            isOwner
              ? "Share a result, a highlight, or film from your sport and it will show up here."
              : `${firstName} has not shared a post yet.`,
          )
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
            {sortedPosts.map((post) => (
              <PostTile
                key={post.id}
                post={post}
                pinned={pinnedIds.includes(post.id)}
                canPin={isOwner}
                pinBusy={pinBusy}
                onTogglePin={(id) => void togglePin(id)}
              />
            ))}
          </ul>
        )
      ) : null}

      {tab === "clips" ? (
        clips.length === 0 ? (
          empty("No clips yet", `${firstName} has not shared a clip yet.`)
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
            {clips.map((clip) => (
              <ClipTile key={clip.id} clip={clip} />
            ))}
          </ul>
        )
      ) : null}

      {tab === "tagged" ? (
        tagged.length === 0 ? (
          empty(
            "Not tagged yet",
            `Posts that tag ${firstName} will show up here.`,
          )
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
            {tagged.map((post) => (
              <PostTile
                key={post.id}
                post={post}
                pinned={false}
                canPin={false}
                pinBusy={false}
                onTogglePin={() => {}}
                showAuthor
              />
            ))}
          </ul>
        )
      ) : null}

      {tab === "saved" && isOwner && saved ? (
        saved.length === 0 ? (
          empty("Nothing saved yet", "Clips you save on Explore will show up here.")
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
            {saved.map((clip) => (
              <ClipTile key={clip.id} clip={clip} />
            ))}
          </ul>
        )
      ) : null}
    </section>
  );
}
