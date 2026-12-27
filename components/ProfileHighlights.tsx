"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { ImageCropDialog } from "@/components/ImageCropDialog";
import { PHOTO_ACCEPT, isImageFile } from "@/lib/upload";
import { useBackClose } from "@/lib/useBackClose";
import type { Highlight } from "@/lib/profile";

type MiniPost = { id: string; image: string | null; body: string };

function coverStyle(name: string) {
  const tones = [
    "linear-gradient(135deg,#fbe3d6,#f2a985)",
    "linear-gradient(135deg,#fde8cf,#f1bd68)",
    "linear-gradient(135deg,#e7efe0,#aec8a2)",
    "linear-gradient(135deg,#e3edf2,#a4c4d4)",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return tones[hash % tones.length];
}

/**
 * Highlight collections: round covers with custom names. Owners can create,
 * edit, and delete collections and pick which of their posts belong to one.
 */
export function ProfileHighlights({
  initial,
  posts,
  isOwner,
}: {
  initial: Highlight[];
  posts: MiniPost[];
  isOwner: boolean;
}) {
  const [highlights, setHighlights] = useState(initial);
  const [viewing, setViewing] = useState<Highlight | null>(null);
  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    cover: string | null;
    postIds: string[];
  } | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const postMap = new Map(posts.map((post) => [post.id, post]));
  const closeViewing = useBackClose(Boolean(viewing), () => setViewing(null));
  const closeEditing = useBackClose(Boolean(editing), () => setEditing(null));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !cropFile) {
        if (viewing) closeViewing();
        if (editing) closeEditing();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewing, editing, cropFile, closeViewing, closeEditing]);

  function openNew() {
    setError(null);
    setEditing({ name: "", cover: null, postIds: [] });
  }

  function openEdit(highlight: Highlight) {
    setError(null);
    setEditing({
      id: highlight.id,
      name: highlight.name,
      cover: highlight.cover,
      postIds: highlight.postIds,
    });
  }

  function togglePost(postId: string) {
    setEditing((current) => {
      if (!current) return current;
      return current.postIds.includes(postId)
        ? { ...current, postIds: current.postIds.filter((id) => id !== postId) }
        : { ...current, postIds: [...current.postIds, postId] };
    });
  }

  async function save() {
    if (!editing || busy) return;
    if (!editing.name.trim()) {
      setError("Give the highlight a name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/profile/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editing.id ? { id: editing.id } : {}),
          name: editing.name.trim(),
          cover: editing.cover,
          postIds: editing.postIds,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        highlights?: Highlight[];
      };
      if (!response.ok) {
        setError(data.error ?? "Could not save the highlight.");
        return;
      }
      if (data.highlights) setHighlights(data.highlights);
      closeEditing();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing?.id || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/profile/highlights", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editing.id }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        highlights?: Highlight[];
      };
      if (!response.ok) {
        setError(data.error ?? "Could not remove the highlight.");
        return;
      }
      if (data.highlights) setHighlights(data.highlights);
      closeEditing();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function pickCover(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isImageFile(file)) {
      setError("Use a JPG, PNG, WebP, or HEIC photo.");
      return;
    }
    if (file.size > 25_000_000) {
      setError("That photo is too large. Use one under 25 MB.");
      return;
    }
    setCropFile(file);
  }

  if (highlights.length === 0 && !isOwner) return null;

  return (
    <section aria-label="Highlights" className="px-3 pt-2 sm:px-5">
      <div className="flex items-start gap-4 overflow-x-auto pb-1 no-scrollbar">
        {isOwner ? (
          <div className="flex w-[76px] shrink-0 flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={openNew}
              aria-label="New highlight"
              className="app-add-ring grid size-[68px] place-items-center rounded-full"
            >
              <Plus size={20} aria-hidden="true" />
            </button>
            <span className="app-muted max-w-full truncate text-[11.5px]">New</span>
          </div>
        ) : null}

        {highlights.map((highlight) => (
          <div
            key={highlight.id}
            className="relative flex w-[76px] shrink-0 flex-col items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setViewing(highlight)}
              aria-label={`Open highlight ${highlight.name}`}
              className="group size-[68px] overflow-hidden rounded-full ring-2 ring-[var(--rule)] ring-offset-2 ring-offset-[var(--canvas)] transition-all hover:ring-[var(--ink)]"
            >
              {highlight.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={highlight.cover} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
              ) : (
                <span
                  className="grid size-full place-items-center text-[11px] font-semibold text-[#141414]"
                  style={{ backgroundImage: coverStyle(highlight.name) }}
                >
                  {highlight.name.slice(0, 12)}
                </span>
              )}
            </button>
            {isOwner ? (
              <button
                type="button"
                onClick={() => openEdit(highlight)}
                aria-label={`Edit highlight ${highlight.name}`}
                className="absolute right-0 top-0 grid size-6 place-items-center rounded-full border app-rule bg-[var(--paper)] text-[var(--ink)] shadow-sm transition-colors hover:bg-[var(--paper-sunken)]"
              >
                <Pencil size={11} aria-hidden="true" />
              </button>
            ) : null}
            <span className="app-ink max-w-full truncate text-[11.5px] font-medium">
              {highlight.name}
            </span>
          </div>
        ))}
      </div>

      {/* Viewer */}
      {viewing ? (
        <div
          className="app app-modal fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeViewing();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Highlight ${viewing.name}`}
            className="app-modal-panel pop-in max-h-[85vh] w-full max-w-[520px] overflow-y-auto rounded-[1.25rem] border app-rule bg-[var(--paper)] p-5 shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="size-11 overflow-hidden rounded-full ring-2 ring-[var(--rule)]">
                  {viewing.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={viewing.cover} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
                  ) : (
                    <span
                      className="grid size-full place-items-center text-[9px] font-semibold text-[#141414]"
                      style={{ backgroundImage: coverStyle(viewing.name) }}
                    >
                      {viewing.name.slice(0, 8)}
                    </span>
                  )}
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--ink)]">{viewing.name}</h2>
                  <p className="app-faint text-[11.5px]">
                    {viewing.postIds.length}{" "}
                    {viewing.postIds.length === 1 ? "post" : "posts"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeViewing()}
                aria-label="Close highlight"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={17} />
              </button>
            </div>

            {viewing.postIds.length === 0 ? (
              <p className="app-muted mt-6 text-center text-[13px]">
                No posts in this collection yet.
              </p>
            ) : (
              <ul className="mt-4 grid grid-cols-3 gap-2">
                {viewing.postIds.map((postId) => {
                  const post = postMap.get(postId);
                  if (!post) return null;
                  return (
                    <li
                      key={postId}
                      className="aspect-square overflow-hidden rounded-lg bg-[var(--paper-sunken)]"
                    >
                      {post.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.image} alt={post.body || "Highlight post"} className="size-full object-cover" loading="lazy" decoding="async" />
                      ) : (
                        <div className="flex size-full items-center justify-center p-2.5 text-center text-[11px] leading-4 app-soft">
                          {post.body}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {isOwner ? (
              <button
                type="button"
                onClick={() => {
                  openEdit(viewing);
                  closeViewing();
                }}
                className="app-btn-quiet mt-4 h-8 px-3 text-[12px]"
              >
                <Pencil size={13} aria-hidden="true" />
                Edit highlight
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Editor */}
      {editing ? (
        <div
          className="app app-modal fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditing();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing.id ? "Edit highlight" : "New highlight"}
            className="app-modal-panel pop-in max-h-[88vh] w-full max-w-[460px] overflow-y-auto rounded-[1.25rem] border app-rule bg-[var(--paper)] p-5 shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {editing.id ? "Edit highlight" : "New highlight"}
              </h2>
              <button
                type="button"
                onClick={() => closeEditing()}
                aria-label="Close highlight editor"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={17} />
              </button>
            </div>

            <label htmlFor="highlight-name" className="app-muted mt-4 block text-[12px] font-medium">
              Name
            </label>
            <input
              id="highlight-name"
              value={editing.name}
              onChange={(event) => {
                setEditing({ ...editing, name: event.target.value });
                setError(null);
              }}
              maxLength={28}
              placeholder="Season highlights"
              className="app-field mt-1.5 text-[13.5px]"
            />

            <p className="app-muted mt-4 text-[12px] font-medium">Cover</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="size-[64px] shrink-0 overflow-hidden rounded-full border app-rule bg-[var(--paper-sunken)]">
                {editing.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={editing.cover} alt="Highlight cover preview" className="size-full object-cover" loading="lazy" decoding="async" />
                ) : null}
              </span>
              <input
                ref={coverInput}
                id="highlight-cover-input"
                type="file"
                accept={PHOTO_ACCEPT}
                className="sr-only"
                onChange={pickCover}
              />
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                className="app-btn-quiet h-8 px-3 text-[12px]"
              >
                <ImagePlus size={13} aria-hidden="true" />
                {editing.cover ? "Change cover" : "Upload cover"}
              </button>
              {editing.cover ? (
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, cover: null })}
                  className="app-action h-8 text-[12px]"
                >
                  Remove
                </button>
              ) : null}
            </div>

            <p className="app-muted mt-4 text-[12px] font-medium">
              Posts in this highlight
            </p>
            {posts.length === 0 ? (
              <p className="app-faint mt-2 text-[12px]">Share a post first.</p>
            ) : (
              <ul className="mt-2 grid max-h-[220px] grid-cols-4 gap-1.5 overflow-y-auto">
                {posts.map((post) => {
                  const selected = editing.postIds.includes(post.id);
                  return (
                    <li key={post.id}>
                      <button
                        type="button"
                        onClick={() => togglePost(post.id)}
                        aria-pressed={selected}
                        aria-label={selected ? `Remove post ${post.id}` : `Add post ${post.id}`}
                        className={`relative aspect-square w-full overflow-hidden rounded-lg border-2 transition-all ${
                          selected ? "border-[var(--ink)]" : "border-transparent opacity-80"
                        }`}
                      >
                        {post.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.image} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
                        ) : (
                          <span className="flex size-full items-center justify-center bg-[var(--paper-sunken)] p-1 text-center text-[9.5px] leading-3 app-soft">
                            {post.body}
                          </span>
                        )}
                        {selected ? (
                          <span className="absolute inset-0 grid place-items-center bg-black/35 text-[11px] font-semibold text-white">
                            ✓
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {error ? (
              <p role="alert" className="mt-3 text-[12px] text-[var(--danger)]">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-between gap-2">
              {editing.id ? (
                <button
                  type="button"
                  onClick={() => void remove()}
                  disabled={busy}
                  className="app-action h-9 text-[12px] text-[var(--danger)]"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => closeEditing()}
                  className="app-btn-quiet"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={busy}
                  className="app-btn"
                >
                  {busy ? "Saving…" : "Save highlight"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {cropFile ? (
        <ImageCropDialog
          file={cropFile}
          aspect={1}
          title="Crop highlight cover"
          onCancel={() => setCropFile(null)}
          onDone={(dataUrl) => {
            setEditing((current) => (current ? { ...current, cover: dataUrl } : current));
            setCropFile(null);
          }}
        />
      ) : null}
    </section>
  );
}
