"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Heart,
  ImagePlus,
  MessageCircle,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { PHOTO_ACCEPT, prepareImageUpload } from "@/lib/upload";
import type { ShortComment } from "@/lib/shorts";
import { timeAgo } from "@/lib/time";
import { useBackClose } from "@/lib/useBackClose";

function countComments(list: ShortComment[]): number {
  return list.reduce(
    (total, comment) => total + 1 + countComments(comment.replies),
    0,
  );
}

function updateComment(
  list: ShortComment[],
  id: string,
  patch: Partial<ShortComment>,
): ShortComment[] {
  return list.map((comment) =>
    comment.id === id
      ? { ...comment, ...patch }
      : { ...comment, replies: updateComment(comment.replies, id, patch) },
  );
}

function CommentNode({
  comment,
  depth,
  onLike,
  onReply,
}: {
  comment: ShortComment;
  depth: number;
  onLike: (comment: ShortComment) => void;
  onReply: (comment: ShortComment) => void;
}) {
  return (
    <li>
      <div className="flex items-start gap-2.5">
        <Link
          href={`/profile/${comment.author.id}`}
          aria-label={`Open ${comment.author.name}'s profile`}
          className="mt-0.5 shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar person={comment.author} size={30} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <Link
              href={`/profile/${comment.author.id}`}
              className="app-ink text-[12.5px] font-semibold leading-tight hover:underline"
            >
              {comment.author.name}
            </Link>
            {comment.isAuthor ? (
              <span className="rounded-full bg-[var(--accent-wash)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--accent-strong)]">
                Author
              </span>
            ) : null}
            <span className="app-faint text-[10.5px]">
              {timeAgo(comment.createdAt)}
            </span>
          </div>

          {comment.body ? (
            <p className="mt-1 whitespace-pre-wrap break-words text-[12.5px] leading-5 app-soft">
              {comment.body}
            </p>
          ) : null}

          {comment.image ? (
            <div className="mt-2 overflow-hidden rounded-xl border app-rule-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={comment.image}
                alt={`Photo attached by ${comment.author.name}`}
                className="max-h-52 w-auto max-w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : null}

          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onLike(comment)}
              aria-pressed={comment.liked}
              aria-label={`${comment.liked ? "Unlike" : "Like"} comment by ${comment.author.name}`}
              className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                comment.liked
                  ? "text-[var(--accent-strong)]"
                  : "app-faint hover:text-[var(--ink)]"
              }`}
            >
              <Heart
                size={13}
                strokeWidth={comment.liked ? 2.2 : 1.8}
                className={comment.liked ? "fill-[var(--accent)] text-[var(--accent)]" : ""}
                aria-hidden="true"
              />
              <span className="tabular-nums">{comment.likes}</span>
            </button>
            <button
              type="button"
              onClick={() => onReply(comment)}
              className="app-faint inline-flex items-center gap-1 text-[11px] font-medium transition-colors hover:text-[var(--ink)]"
            >
              <MessageCircle size={12} strokeWidth={1.8} aria-hidden="true" />
              Reply
            </button>
          </div>

          {comment.replies.length > 0 ? (
            <ul
              className={`mt-2.5 space-y-2.5 border-l app-rule-soft ${
                depth >= 3 ? "pl-2" : "pl-3"
              }`}
            >
              {comment.replies.map((reply) => (
                <CommentNode
                  key={reply.id}
                  comment={reply}
                  depth={depth + 1}
                  onLike={onLike}
                  onReply={onReply}
                />
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/**
 * Comments drawer for a sports clip. Text and photos only (no GIFs), with
 * likes and threaded replies. The clip's creator gets an "Author" badge.
 */
export function ShortComments({
  shortId,
  open,
  onClose,
  onCountChange,
  variant = "dialog",
}: {
  shortId: string;
  open: boolean;
  onClose: () => void;
  onCountChange: (count: number) => void;
  /** Inline fills the right side of the Explore viewer instead of a dialog. */
  variant?: "dialog" | "inline";
}) {
  const [comments, setComments] = useState<ShortComment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ShortComment | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const closeDialog = useBackClose(open && variant === "dialog", onClose);

  useEffect(() => {
    if (!open) return;

    let alive = true;
    setLoading(true);
    setLoadError(null);

    fetch(`/api/shorts/${shortId}/comments`)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          comments?: ShortComment[];
          total?: number;
          error?: string;
        };
        if (!alive) return;
        if (!response.ok || !data.comments) {
          setLoadError(data.error ?? "Could not load comments.");
          return;
        }
        setComments(data.comments);
        const nextTotal =
          typeof data.total === "number"
            ? data.total
            : countComments(data.comments);
        setTotal(nextTotal);
        onCountChange(nextTotal);
      })
      .catch(() => {
        if (alive) setLoadError("Could not reach the server. Try again.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
    // Count callback identity is not a reason to reload comments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shortId]);

  useEffect(() => {
    if (!open || variant !== "dialog") return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDialog();
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, closeDialog, variant]);

  async function pickImage(file: File | undefined) {
    if (!file) return;
    const result = await prepareImageUpload(file);
    if (result.error || !result.dataUrl) {
      setError(result.error ?? "Could not read that photo. Try a different one.");
      return;
    }
    setImage(result.dataUrl);
    setError(null);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;

    const text = body.trim();
    if (!text && !image) {
      setError("Write a comment or add a photo.");
      return;
    }

    setSending(true);
    setError(null);

    try {
      const response = await fetch(`/api/shorts/${shortId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: text,
          image,
          parentId: replyTo?.id ?? null,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        comments?: ShortComment[];
        total?: number;
        error?: string;
      };

      if (!response.ok || !data.comments) {
        setError(data.error ?? "Could not post that comment.");
        return;
      }

      setComments(data.comments);
      const nextTotal =
        typeof data.total === "number"
          ? data.total
          : countComments(data.comments);
      setTotal(nextTotal);
      onCountChange(nextTotal);
      setBody("");
      setImage(null);
      setReplyTo(null);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSending(false);
    }
  }

  async function likeComment(comment: ShortComment) {
    const nextLiked = !comment.liked;
    setComments((list) =>
      updateComment(list, comment.id, {
        liked: nextLiked,
        likes: Math.max(0, comment.likes + (nextLiked ? 1 : -1)),
      }),
    );

    try {
      const response = await fetch(
        `/api/shorts/${shortId}/comments/${comment.id}/like`,
        { method: "POST" },
      );

      if (!response.ok) throw new Error("like failed");
      const data = (await response.json()) as { liked: boolean; likes: number };
      setComments((list) =>
        updateComment(list, comment.id, {
          liked: data.liked,
          likes: data.likes,
        }),
      );
    } catch {
      setComments((list) =>
        updateComment(list, comment.id, {
          liked: comment.liked,
          likes: comment.likes,
        }),
      );
    }
  }

  function startReply(comment: ShortComment) {
    setReplyTo(comment);
    setError(null);
    inputRef.current?.focus();
  }

  if (!open) return null;

  const inline = variant === "inline";

  const panel = (
    <div
      role={inline ? undefined : "dialog"}
      aria-modal={inline ? undefined : true}
      aria-label="Comments"
      className={
        inline
          ? "flex h-full min-h-0 flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]"
          : "app-modal-panel sheet-up flex max-h-[88svh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[1.75rem] bg-[var(--paper)] text-[var(--ink)] shadow-2xl sm:max-h-[min(82svh,700px)] sm:rounded-[1.5rem]"
      }
    >
      <div className="flex items-center justify-between border-b app-rule-soft px-4 py-2.5">
        <div>
          <h2 className="app-ink text-[13px] font-semibold">Comments</h2>
          <p className="app-faint text-[11px]">
            {total} {total === 1 ? "comment" : "comments"}
          </p>
        </div>
        {!inline ? (
          <button
            type="button"
            onClick={() => closeDialog()}
            aria-label="Close comments"
            className="app-icon-btn -mr-1"
          >
            <X size={18} />
          </button>
        ) : null}
      </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {loading ? (
            <p className="app-muted py-8 text-center text-[12.5px]">
              Loading comments…
            </p>
          ) : loadError ? (
            <p role="alert" className="py-8 text-center text-[12.5px] text-[var(--danger)]">
              {loadError}
            </p>
          ) : comments.length === 0 ? (
            <div className="py-10 text-center">
              <MessageCircle
                size={22}
                strokeWidth={1.6}
                className="app-faint mx-auto"
                aria-hidden="true"
              />
              <p className="app-ink mt-3 text-[13px] font-semibold">
                No comments yet
              </p>
              <p className="app-muted mt-1 text-[12px] leading-5">
                Start the thread with text or a photo.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {comments.map((comment) => (
                <CommentNode
                  key={comment.id}
                  comment={comment}
                  depth={0}
                  onLike={(item) => void likeComment(item)}
                  onReply={startReply}
                />
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={submit}
          className="border-t app-rule bg-[var(--paper)] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
        >
          {replyTo ? (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-[var(--paper-sunken)] px-3 py-1.5 text-[11.5px]">
              <span className="app-muted min-w-0 truncate">
                Replying to{" "}
                <span className="app-ink font-semibold">
                  {replyTo.author.name}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Cancel reply"
                className="app-faint shrink-0 hover:text-[var(--ink)]"
              >
                <X size={13} />
              </button>
            </div>
          ) : null}

          {image ? (
            <div className="relative mb-2 inline-block overflow-hidden rounded-xl border app-rule-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt="Photo ready to post"
                className="max-h-24 w-auto object-cover"
                loading="lazy"
                decoding="async"
              />
              <button
                type="button"
                onClick={() => setImage(null)}
                aria-label="Remove photo"
                className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/65 text-white"
              >
                <X size={12} />
              </button>
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="mb-2 px-1 text-[11.5px] text-[var(--danger)]"
            >
              {error}
            </p>
          ) : null}

          <div className="flex items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              accept={PHOTO_ACCEPT}
              className="sr-only"
              onChange={(event) => void pickImage(event.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Add a photo"
              className="app-icon-btn shrink-0"
            >
              <ImagePlus size={18} />
            </button>
            <textarea
              ref={inputRef}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                setError(null);
              }}
              maxLength={600}
              rows={1}
              placeholder={
                replyTo
                  ? `Reply to ${replyTo.author.name.split(" ")[0]}…`
                  : "Add a comment…"
              }
              aria-label="Comment text"
              className="app-field max-h-24 min-h-[2.35rem] min-w-0 flex-1 resize-none rounded-2xl py-2 text-[13px]"
            />
            <button
              type="submit"
              disabled={sending || (!body.trim() && !image)}
              aria-label="Post comment"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-opacity disabled:opacity-35"
            >
              <ArrowUp size={16} strokeWidth={2.4} />
            </button>
          </div>
          <p className="app-faint mt-2 px-1 text-[10.5px]">
            Text and photos only — no GIFs.
          </p>
        </form>
    </div>
  );

  if (inline) return panel;

  return (
    <div
      role="presentation"
      className="app-modal fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      {panel}
    </div>
  );
}
