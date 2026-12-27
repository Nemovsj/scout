"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ImagePlus, Plus, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { PHOTO_ACCEPT, prepareImageUpload } from "@/lib/upload";
import type { Person } from "@/lib/people";
import type { StoryGroup } from "@/lib/social";
import { STORY_THEMES, storyGradient } from "@/lib/themes";
import { timeAgo } from "@/lib/time";
import { useBackClose } from "@/lib/useBackClose";

type FlatStory = {
  person: Person;
  caption: string;
  theme: string;
  image: string | null;
  createdAt: string;
  mine: boolean;
};

/**
 * Stories strip at the top of the feed: post a story, then watch everyone
 * else's from the same row. Stories expire after 24 hours server-side.
 */
export function StoriesRail({
  viewer,
  groups,
}: {
  viewer: Person;
  groups: StoryGroup[];
}) {
  const router = useRouter();
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const flat = useMemo<FlatStory[]>(
    () =>
      groups.flatMap((group) =>
        group.items.map((item) => ({
          person: group.person,
          caption: item.caption,
          theme: item.theme,
          image: item.image,
          createdAt: item.createdAt,
          mine: group.mine,
        })),
      ),
    [groups],
  );

  function openGroup(groupIndex: number) {
    const offset = groups
      .slice(0, groupIndex)
      .reduce((total, group) => total + group.items.length, 0);
    setActiveIndex(offset);
  }

  return (
    <>
      <section aria-labelledby="stories-heading" className="app-card p-4">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="stories-heading" className="app-eyebrow">
            Stories
          </h2>
          <p className="app-faint text-[11.5px]">Last 24 hours</p>
        </div>

        <ul className="no-scrollbar flex items-start gap-4 overflow-x-auto pb-1">
          <li className="shrink-0">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="group flex w-[62px] flex-col items-center gap-2"
            >
              <span className="app-add-ring grid size-[56px] place-items-center rounded-full">
                <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="app-muted w-full truncate text-center text-[11.5px]">
                Add story
              </span>
            </button>
          </li>

          {groups.map((group, groupIndex) => (
            <li key={group.person.id} className="shrink-0">
              <button
                type="button"
                onClick={() => openGroup(groupIndex)}
                className="group flex w-[62px] flex-col items-center gap-2"
              >
                <span className="app-story-ring grid size-[56px] place-items-center rounded-full p-[2.5px]">
                  <span className="grid size-full place-items-center rounded-full bg-[var(--paper)] p-[2px]">
                    <Avatar person={group.person} size={47} />
                  </span>
                </span>
                <span className="app-soft w-full truncate text-center text-[11.5px] font-medium transition-colors group-hover:text-[var(--ink)]">
                  {group.mine ? "You" : group.person.name.split(" ")[0]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {composerOpen ? (
        <StoryComposer
          viewer={viewer}
          onClose={() => setComposerOpen(false)}
          onPosted={() => {
            setComposerOpen(false);
            router.refresh();
          }}
        />
      ) : null}

      {activeIndex !== null && flat.length > 0 ? (
        <StoryViewer
          stories={flat}
          index={activeIndex}
          onChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      ) : null}
    </>
  );
}

function StoryComposer({
  viewer,
  onClose,
  onPosted,
}: {
  viewer: Person;
  onClose: () => void;
  onPosted: () => void;
}) {
  const [caption, setCaption] = useState("");
  const [theme, setTheme] = useState<string>(STORY_THEMES[0].id);
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const closeComposer = useBackClose(true, onClose);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeComposer();
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [closeComposer]);

  async function pickImage(file: File | undefined) {
    if (!file) return;

    /* Stories are the more exposed surface, so this is not optional: the
     * re-encode drops EXIF/GPS and resizes the photo; a decode failure
     * refuses the upload. */
    const result = await prepareImageUpload(file);
    if (result.error || !result.dataUrl) {
      setError(result.error ?? "Could not read that photo. Try a different one.");
      return;
    }

    setImage(result.dataUrl);
    setError(null);
  }

  async function post() {
    if (saving) return;
    if (!caption.trim() && !image) {
      setError("Add a caption or a photo first.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: caption.trim(), theme, image }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error ?? "Could not post your story.");
        return;
      }

      onPosted();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="presentation"
      className="app app-modal fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeComposer();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New story"
        className="app-modal-panel app-panel w-full max-w-[400px] overflow-y-auto rounded-2xl shadow-[var(--shadow-pop)]"
      >
        <div className="flex items-center justify-between border-b app-rule px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Avatar person={viewer} size={24} />
            <p className="app-eyebrow">New story</p>
          </div>
          <button
            type="button"
            onClick={() => closeComposer()}
            aria-label="Close"
            className="app-icon-btn -mr-2 text-[var(--muted)]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-4">
          <div
            className="relative flex aspect-[9/13] w-full items-center justify-center overflow-hidden"
            style={{ backgroundImage: image ? undefined : storyGradient(theme) }}
          >
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt=""
                className="absolute inset-0 size-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : null}

            {caption.trim() ? (
              <p
                className={`relative z-10 max-h-full overflow-hidden px-6 text-center text-[20px] font-medium leading-snug tracking-[-0.02em] text-white drop-shadow ${
                  image ? "absolute inset-x-0 bottom-0 bg-black/45 py-4" : ""
                }`}
              >
                {caption}
              </p>
            ) : null}

            {!caption.trim() && !image ? (
              <p className="relative z-10 px-8 text-center text-[11.5px] text-white/75">
                Your story preview appears here.
              </p>
            ) : null}
          </div>

          <textarea
            value={caption}
            maxLength={300}
            onChange={(event) => {
              setCaption(event.target.value);
              setError(null);
            }}
            rows={2}
            placeholder="Add a caption…"
            className="app-field mt-4 resize-none"
            aria-label="Story caption"
          />

          <div className="mt-4 flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Story background"
            >
              {STORY_THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={theme === item.id}
                  onClick={() => setTheme(item.id)}
                  className={`size-6 rounded-full transition-transform hover:scale-110 ${
                    theme === item.id
                      ? "ring-1 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--paper-raised)]"
                      : "ring-1 ring-black/10"
                  }`}
                  style={{ backgroundImage: item.gradient }}
                />
              ))}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept={PHOTO_ACCEPT}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void pickImage(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="app-muted flex items-center gap-1.5 text-[11px] transition-colors hover:text-[var(--ink)]"
            >
              <ImagePlus size={15} strokeWidth={1.7} />
              {image ? "Replace" : "Photo"}
            </button>
          </div>

          {image ? (
            <button
              type="button"
              onClick={() => setImage(null)}
              className="app-faint mt-2 text-[10.5px] underline underline-offset-2"
            >
              Remove photo
            </button>
          ) : null}

          {error ? (
            <p role="alert" className="mt-3 text-[11.5px] text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => void post()}
            disabled={saving}
            className="app-btn mt-5 w-full"
          >
            {saving ? "Posting…" : "Share to your story"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StoryViewer({
  stories,
  index,
  onChange,
  onClose,
}: {
  stories: FlatStory[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const story = stories[index];
  const closeViewer = useBackClose(true, onClose);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeViewer();
      if (event.key === "ArrowRight") {
        onChange(Math.min(index + 1, stories.length - 1));
      }
      if (event.key === "ArrowLeft") onChange(Math.max(index - 1, 0));
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [index, onChange, closeViewer, stories.length]);

  if (!story) return null;

  function advance() {
    if (index < stories.length - 1) onChange(index + 1);
    else onClose();
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/90 p-3">
      <div className="relative h-[min(84svh,700px)] w-full max-w-[392px] overflow-hidden bg-black">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: story.image ? undefined : storyGradient(story.theme),
          }}
        >
          {story.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={story.image}
              alt=""
              className="size-full object-cover"
            />
          ) : null}
        </div>

        <div
          className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/55 to-transparent px-3 pb-8 pt-3"
          aria-hidden="true"
        />

        <div className="absolute inset-x-3 top-3 z-30 flex gap-1">
          {stories.map((item, position) => (
            <span
              key={`${item.person.id}-${position}`}
              className={`h-px flex-1 ${
                position <= index ? "bg-white" : "bg-white/30"
              }`}
            />
          ))}
        </div>

        <div className="absolute inset-x-3 top-6 z-30 flex items-center gap-2.5">
          <Avatar person={story.person} size={26} />
          <div className="min-w-0 flex-1">
            {story.mine ? (
              <p className="truncate text-[11.5px] font-medium text-white">
                Your story
              </p>
            ) : (
              <Link
                href={`/profile/${story.person.id}`}
                className="block truncate text-[11.5px] font-medium text-white hover:underline"
              >
                {story.person.name}
              </Link>
            )}
            <p className="text-[10px] text-white/60">
              @{story.person.handle} · {timeAgo(story.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeViewer()}
            aria-label="Close stories"
            className="app-icon-btn text-white/80 transition-colors hover:text-white"
          >
            <X size={17} />
          </button>
        </div>

        {story.caption ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center px-8">
            <p
              className={`max-h-[70%] overflow-hidden text-center text-[22px] font-medium leading-snug tracking-[-0.02em] text-white ${
                story.image
                  ? "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pb-8 pt-16"
                  : "drop-shadow"
              }`}
            >
              {story.caption}
            </p>
          </div>
        ) : null}

        <button
          type="button"
          aria-label="Previous story"
          onClick={() => onChange(Math.max(index - 1, 0))}
          className="absolute inset-y-0 left-0 z-20 flex w-1/3 items-center justify-start pl-1 text-white/0 transition-colors hover:text-white/75"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          aria-label="Next story"
          onClick={advance}
          className="absolute inset-y-0 right-0 z-20 flex w-1/3 items-center justify-end pr-1 text-white/0 transition-colors hover:text-white/75"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
