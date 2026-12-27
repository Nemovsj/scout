"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { ExplorePeopleRow } from "@/components/ExplorePeople";
import { ExploreViewer, type ClipStats } from "@/components/ExploreViewer";
import { exploreRoleLabel, statLine } from "@/lib/explore";
import type { Person } from "@/lib/people";
import type { Short } from "@/lib/shorts";

function initialStats(clip: Short): ClipStats {
  return {
    likes: clip.likes,
    liked: clip.liked,
    saves: clip.saves,
    saved: clip.saved,
    comments: clip.comments,
    shares: clip.shares,
  };
}

/**
 * Split clips into mosaic blocks of five. A block with at least three clips
 * features its most-liked clip as a 2x2 tile; the other four fill the two
 * rows around it. The people row sits after the first block.
 */
function mosaicBlocks(clips: Short[]): Short[][] {
  const blocks: Short[][] = [];
  for (let index = 0; index < clips.length; index += 5) {
    blocks.push(clips.slice(index, index + 5));
  }
  return blocks;
}

function featuredIndex(block: Short[]) {
  if (block.length < 3) return -1;

  let best = 0;
  for (let index = 1; index < block.length; index += 1) {
    if (block[index].likes > block[best].likes) best = index;
  }
  return best;
}

function ClipTile({
  clip,
  stat,
  featured,
  onOpen,
}: {
  clip: Short;
  stat: ClipStats;
  featured: boolean;
  onOpen: (id: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stats = statLine(clip.author);

  // Only play a clip while its tile is on screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            void video.play().catch(() => {});
          } else {
            video.pause();
          }
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [clip.videoUrl]);

  function startPreview() {
    const video = videoRef.current;
    if (!video) return;
    void video.play().catch(() => {});
  }

  function stopPreview() {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(clip.id)}
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onFocus={startPreview}
      onBlur={stopPreview}
      aria-label={`Open clip by ${clip.author.name}: ${clip.caption}`}
      className={`explore-tile group relative block w-full overflow-hidden rounded-[4px] bg-[#e7e5df] text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        featured ? "explore-mosaic-feature" : ""
      }`}
    >
      {clip.videoUrl ? (
        <video
          ref={videoRef}
          src={clip.videoUrl}
          poster={clip.poster ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : clip.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={clip.poster}
          alt=""
          loading="lazy"
          decoding="async"
          className="explore-tile-preview absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span className="absolute inset-0 bg-gradient-to-br from-[#2f3a33] via-[#161b18] to-[#0e110f]" />
      )}

      {/* Hover/focus information: name, role, stat line, and public counts. */}
      <span
        aria-hidden="true"
        className="explore-tile-overlay pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent"
      />
      <span className="explore-tile-overlay pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3">
        <span className="truncate text-[13px] font-semibold leading-tight text-white">
          {clip.author.name}
        </span>
        <span className="truncate text-[11.5px] text-white/75">
          {exploreRoleLabel(clip.author.role)} · {clip.sport}
        </span>
        {stats ? (
          <span className="truncate text-[11px] font-medium text-white/90">
            {stats}
          </span>
        ) : null}
        <span className="mt-1.5 flex items-center gap-3 text-[11.5px] font-medium text-white">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Heart size={12} strokeWidth={2} aria-hidden="true" />
            {stat.likes}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <MessageCircle size={12} strokeWidth={2} aria-hidden="true" />
            {stat.comments}
          </span>
        </span>
      </span>
    </button>
  );
}

function MosaicBlock({
  block,
  statsFor,
  onOpen,
  className = "",
}: {
  block: Short[];
  statsFor: (clip: Short) => ClipStats;
  onOpen: (id: string) => void;
  className?: string;
}) {
  const featured = featuredIndex(block);

  return (
    <div className={`explore-mosaic-scope ${className}`}>
      <div className="explore-mosaic">
        {block.map((clip, index) => (
          <ClipTile
            key={clip.id}
            clip={clip}
            stat={statsFor(clip)}
            featured={index === featured}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  );
}

export function ExploreResults({
  clips,
  people,
  suggestedPeople,
  following,
  sharePeople,
}: {
  clips: Short[];
  people: Person[];
  suggestedPeople: Person[];
  following: string[];
  sharePeople: Person[];
}) {
  const [stats, setStats] = useState<Record<string, ClipStats>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const followingSet = useMemo(() => new Set(following), [following]);
  const clipsRef = useRef(clips);
  clipsRef.current = clips;

  const updateStats = useCallback(
    (id: string, patch: Partial<ClipStats>) => {
      setStats((previous) => {
        const clip = clipsRef.current.find((item) => item.id === id);
        if (!clip) return previous;
        const base = previous[id] ?? initialStats(clip);
        return { ...previous, [id]: { ...base, ...patch } };
      });
    },
    [],
  );

  const statsFor = useCallback(
    (clip: Short) => stats[clip.id] ?? initialStats(clip),
    [stats],
  );

  const openClip = useCallback((id: string) => setSelectedId(id), []);
  const closeViewer = useCallback(() => setSelectedId(null), []);

  const step = useCallback((delta: number) => {
    setSelectedId((previous) => {
      if (!previous) return previous;
      const list = clipsRef.current;
      if (list.length === 0) return null;
      const index = list.findIndex((clip) => clip.id === previous);
      if (index < 0) return previous;
      const next = (index + delta + list.length) % list.length;
      return list[next]?.id ?? previous;
    });
  }, []);

  const goPrev = useCallback(() => step(-1), [step]);
  const goNext = useCallback(() => step(1), [step]);

  const blocks = useMemo(() => mosaicBlocks(clips), [clips]);
  const [firstBlock, ...restBlocks] = blocks;
  const currentIndex = selectedId
    ? clips.findIndex((clip) => clip.id === selectedId)
    : -1;
  const current = currentIndex >= 0 ? clips[currentIndex] : null;

  const handleViewerStat = useCallback(
    (patch: Partial<ClipStats>) => {
      if (!current) return;
      updateStats(current.id, patch);
    },
    [current, updateStats],
  );

  const empty = clips.length === 0 && people.length === 0;

  if (empty) {
    return (
      <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed app-rule px-6 py-20 text-center">
        <p className="text-[15px] font-semibold text-[var(--ink)]">
          Nothing matches these filters
        </p>
        <p className="mt-1.5 max-w-[340px] text-[13px] leading-5 text-[var(--muted)]">
          Try another sport, role, or search term. You can also clear everything
          and start again.
        </p>
        <Link
          href="/discover"
          className="mt-4 inline-flex h-9 items-center rounded-full bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Clear filters
        </Link>
      </div>
    );
  }

  return (
    <div>
      {firstBlock ? (
        <MosaicBlock
          block={firstBlock}
          statsFor={statsFor}
          onOpen={openClip}
        />
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed app-rule px-6 py-16 text-center">
          <p className="text-[15px] font-semibold text-[var(--ink)]">
            No clips match these filters
          </p>
          <p className="mt-1.5 max-w-[320px] text-[13px] leading-5 text-[var(--muted)]">
            Try another sport, role, or search term.
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-flex h-9 items-center rounded-full bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            Clear filters
          </Link>
        </div>
      )}

      <ExplorePeopleRow
        people={suggestedPeople}
        allPeople={people}
        following={followingSet}
      />

      {restBlocks.map((block, index) => (
        <MosaicBlock
          key={index}
          block={block}
          statsFor={statsFor}
          onOpen={openClip}
          className="mt-[4px]"
        />
      ))}

      {current ? (
        <ExploreViewer
          current={current}
          stat={statsFor(current)}
          index={currentIndex}
          total={clips.length}
          following={followingSet}
          sharePeople={sharePeople}
          onClose={closeViewer}
          onPrev={goPrev}
          onNext={goNext}
          onStatChange={handleViewerStat}
        />
      ) : null}
    </div>
  );
}
