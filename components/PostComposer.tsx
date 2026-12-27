"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Video, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import {
  PHOTO_ACCEPT,
  VIDEO_ACCEPT,
  postJsonWithProgress,
  prepareImageUpload,
  prepareVideoUpload,
} from "@/lib/upload";
import { useBackClose } from "@/lib/useBackClose";
import type { Person } from "@/lib/people";

const MAX_TEXT = 2200;

/** Composer card at the top of the feed; opens in place on desktop and
 * full screen on phones. Supports a photo or a short video (MP4, MOV, WebM)
 * with upload progress and retry. */
export function PostComposer({ viewer }: { viewer: Person }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  function reset() {
    if (window.location.hash === "#composer") {
      // Keep Next's router state on the history entry. Passing null wipes it
      // and the refresh after posting shows a stale feed.
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }
    setOpen(false);
    setBody("");
    setImage(null);
    setVideo(null);
    setVideoName(null);
    setError(null);
    setSaving(false);
    setPreparing(false);
    setProgress(0);
    setFailed(false);
  }

  const closeSheet = useBackClose(open, reset);

  // Open from the bottom bar or the rail ("New post" links to #composer).
  useEffect(() => {
    function syncHash() {
      if (window.location.hash === "#composer") {
        setOpen(true);
      }
    }
    syncHash();
    window.addEventListener("hashchange", syncHash);
    // Links such as the bottom bar's "New post" point at #composer. Next.js
    // updates the hash with pushState (no hashchange event), so open on click.
    function onDocumentClick(event: MouseEvent) {
      const target = event.target as Element | null;
      if (target?.closest?.('a[href$="#composer"]')) setOpen(true);
    }
    document.addEventListener("click", onDocumentClick);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      document.removeEventListener("click", onDocumentClick);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    textRef.current?.focus();
  }, [open]);

  async function pickImage(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setError(null);
    setFailed(false);
    const result = await prepareImageUpload(file);
    setPreparing(false);
    if (result.error || !result.dataUrl) {
      setError(result.error ?? "Could not read that photo. Try a different one.");
      return;
    }
    setImage(result.dataUrl);
    setVideo(null);
    setVideoName(null);
  }

  async function pickVideo(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setError(null);
    setFailed(false);
    setProgress(0);
    const result = await prepareVideoUpload(file, setProgress);
    setPreparing(false);
    if (result.error || !result.dataUrl) {
      setError(result.error ?? "Could not read that video. Try a different one.");
      return;
    }
    setVideo(result.dataUrl);
    setVideoName(file.name);
    setImage(null);
    setProgress(0);
  }

  async function submit() {
    if (saving || preparing) return;
    if (!body.trim() && !image && !video) {
      setError("Write something or add a photo or video.");
      return;
    }

    setSaving(true);
    setError(null);
    setFailed(false);
    setProgress(0);

    try {
      const result = await postJsonWithProgress(
        "/api/posts",
        { body: body.trim(), image, video },
        (percent) => setProgress(percent),
      );

      if (!result.ok) {
        const message =
          typeof result.data.error === "string"
            ? result.data.error
            : "Could not publish your post.";
        setError(message);
        setFailed(true);
        return;
      }

      reset();
      router.refresh();
    } catch {
      setError(
        "Could not reach the server. Check your connection, then tap Retry.",
      );
      setFailed(true);
    } finally {
      setSaving(false);
      setProgress(0);
    }
  }

  if (!open) {
    return (
      <div className="app-card p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <Avatar person={viewer} size={38} />
          <button
            type="button"
            id="composer"
            onClick={() => setOpen(true)}
            className="h-11 min-w-0 flex-1 truncate rounded-full border app-rule bg-[var(--canvas)] px-4 text-left text-[13.5px] text-[var(--faint)] transition-colors hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
          >
            Share a result, a highlight, or film…
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="app-btn shrink-0"
          >
            Post
          </button>
        </div>
      </div>
    );
  }

  const busy = saving || preparing;
  const hasMedia = Boolean(image || video);

  return (
    <div
      className="app-card app-composer-sheet p-4 sm:p-5"
      aria-label="New post"
    >
      <div className="flex items-center gap-3">
        <Avatar person={viewer} size={38} />
        <span className="mr-auto hidden text-[15px] font-semibold text-[var(--ink)] max-lg:block">
          New post
        </span>
        <label htmlFor="composer-text" className="sr-only">
          Post text
        </label>
        <button
          type="button"
          onClick={() => closeSheet()}
          disabled={saving}
          aria-label="Close composer"
          className="app-icon-btn -mr-1 -mt-1"
        >
          <X size={17} />
        </button>
      </div>

      <div className="mt-2 flex min-h-0 flex-1 flex-col sm:mt-3">
        <textarea
          ref={textRef}
          id="composer-text"
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            setError(null);
            setFailed(false);
          }}
          rows={4}
          maxLength={MAX_TEXT}
          placeholder={`What are you working on, ${viewer.name.split(" ")[0]}?`}
          className="min-h-[132px] w-full flex-1 resize-none border-0 bg-transparent p-0 text-[16px] leading-[1.6] text-[var(--ink)] placeholder:text-[var(--faint)] focus:outline-none sm:min-h-0 sm:text-[15px]"
        />
      </div>

      {image ? (
        <div className="relative mt-3 shrink-0 overflow-hidden rounded-xl border app-rule-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt="Attached preview"
            className="max-h-64 w-full object-contain sm:max-h-80 sm:object-cover"
          />
          <button
            type="button"
            onClick={() => setImage(null)}
            aria-label="Remove photo"
            className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-black/70 text-white max-sm:size-11"
          >
            <X size={15} />
          </button>
        </div>
      ) : null}

      {video ? (
        <div className="relative mt-3 shrink-0 overflow-hidden rounded-xl border app-rule-soft bg-black">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            src={video}
            className="max-h-64 w-full object-contain sm:max-h-80"
            controls
            muted
            playsInline
            preload="metadata"
          />
          <button
            type="button"
            onClick={() => {
              setVideo(null);
              setVideoName(null);
            }}
            aria-label="Remove video"
            className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-black/70 text-white max-sm:size-11"
          >
            <X size={15} />
          </button>
          {videoName ? (
            <p className="truncate bg-black/70 px-3 py-1.5 text-[11px] text-white">
              {videoName}
            </p>
          ) : null}
        </div>
      ) : null}

      {preparing || saving ? (
        <div className="mt-3 shrink-0" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span>
              {preparing ? "Resizing photo…" : "Uploading…"} {progress}%
            </span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--rule)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="h-full rounded-full bg-[var(--ink)] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--danger)]"
        >
          {error}
          {failed ? (
            <button
              type="button"
              onClick={() => void submit()}
              disabled={saving}
              className="app-btn-quiet h-9 px-3 text-[12px]"
            >
              Retry
            </button>
          ) : null}
        </p>
      ) : null}

      <div className="mt-4 flex shrink-0 items-center justify-between gap-2 border-t app-rule-soft pt-3">
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          <input
            ref={fileRef}
            type="file"
            accept={PHOTO_ACCEPT}
            className="sr-only"
            aria-label="Add photo"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void pickImage(file);
            }}
          />
          <input
            ref={videoRef}
            type="file"
            accept={VIDEO_ACCEPT}
            className="sr-only"
            aria-label="Add video"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void pickVideo(file);
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="app-action"
          >
            <ImagePlus size={18} strokeWidth={1.8} aria-hidden="true" />
            <span className="text-[12.5px] font-medium">Photo</span>
          </button>
          <button
            type="button"
            onClick={() => videoRef.current?.click()}
            disabled={busy}
            className="app-action"
          >
            <Video size={18} strokeWidth={1.8} aria-hidden="true" />
            <span className="text-[12.5px] font-medium">Video</span>
          </button>
          <span className="app-faint hidden text-[12px] tabular-nums min-[400px]:inline">
            {body.length}/{MAX_TEXT}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => closeSheet()}
            disabled={saving}
            className="app-action px-3"
          >
            <span className="text-[12.5px] font-medium">Cancel</span>
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy || (!body.trim() && !hasMedia)}
            className="app-btn"
          >
            {saving
              ? "Posting…"
              : failed
                ? "Retry"
                : preparing
                  ? "Preparing…"
                  : "Post"}
          </button>
        </div>
      </div>
    </div>
  );
}
