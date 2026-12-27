"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowUp,
  Bell,
  BellOff,
  ChevronLeft,
  Flag,
  MoreHorizontal,
  ShieldOff,
  UserRound,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { exploreRoleLabel } from "@/lib/explore";
import type { Person } from "@/lib/people";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import type { ChatMessage } from "@/lib/social";
import { timeAgo } from "@/lib/time";
import { useBackClose } from "@/lib/useBackClose";

const MENU_ITEM =
  "flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] outline-none transition-colors data-[highlighted]:bg-[var(--paper-sunken)] max-lg:min-h-11";

/**
 * One conversation: header with actions menu, bubbles, and the composer.
 *
 * `canSend`, `blockedReason` and `muted` come from the server, so the composer
 * only reflects a decision that was already made on the server.
 */
export function MessageThread({
  other,
  messages,
  canSend = true,
  blockedReason,
  muted = false,
}: {
  other: Person;
  messages: ChatMessage[];
  canSend?: boolean;
  blockedReason?: string;
  muted?: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(muted);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<ReportReason>("harassment");
  const [note, setNote] = useState("");
  const [acting, setActing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const closeReport = useBackClose(reporting, () => setReporting(false));

  useEffect(() => {
    setIsMuted(muted);
  }, [muted]);

  // Keep the newest message in view when the keyboard opens or closes.
  useEffect(() => {
    const vv = window.visualViewport;
    const onResize = () => {
      const node = scrollRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    };
    vv?.addEventListener("resize", onResize);
    return () => vv?.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, other.id]);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 140)}px`;
  }, [body]);

  useEffect(() => {
    if (!reporting) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeReport();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reporting, closeReport]);

  function flash(message: string) {
    setNotice(message);
    setActionError(null);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 2500);
  }

  async function sendMessage() {
    const text = body.trim();
    if (!text || sending || !canSend) return;

    setSending(true);
    setError(null);
    setActionError(null);

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: other.id, body: text }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error ?? "Could not send that message.");
        return;
      }

      setBody("");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSending(false);
    }
  }

  function onComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  }

  async function toggleMute() {
    if (acting) return;
    const next = !isMuted;
    setActing(true);
    setActionError(null);

    try {
      const response = await fetch("/api/messages/mute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: other.id, muted: next }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setActionError(data.error ?? "Could not update notifications.");
        return;
      }
      setIsMuted(next);
      flash(next ? "Conversation muted." : "Conversation unmuted.");
      router.refresh();
    } catch {
      setActionError("Could not reach the server. Try again.");
    } finally {
      setActing(false);
    }
  }

  async function block() {
    if (acting) return;

    const confirmed = window.confirm(
      `Block ${other.name}? Neither of you can message the other, and their posts are hidden from your feed.`,
    );
    if (!confirmed) return;

    setActing(true);
    setActionError(null);

    try {
      const response = await fetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: other.id }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setActionError(data.error ?? "Could not block this person.");
        return;
      }

      router.push("/messages");
      router.refresh();
    } catch {
      setActionError("Could not reach the server. Try again.");
    } finally {
      setActing(false);
    }
  }

  async function submitReport() {
    if (acting) return;

    setActing(true);
    setActionError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: other.id,
          targetKind: "user",
          reason,
          note,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setActionError(data.error ?? "Could not send that report.");
        return;
      }

      setReporting(false);
      setNote("");
      flash("Report sent for review.");
    } catch {
      setActionError("Could not reach the server. Try again.");
    } finally {
      setActing(false);
    }
  }

  const role = exploreRoleLabel(other.role);

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b app-rule px-3 py-2 sm:gap-3 sm:px-5 sm:py-3">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="app-icon-btn -ml-1 text-[var(--ink)] lg:hidden"
        >
          <ChevronLeft size={22} strokeWidth={2} />
        </Link>
        <Link
          href={`/profile/${other.id}`}
          aria-label={`Open ${other.name}'s profile`}
          className="shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar person={other} size={38} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/profile/${other.id}`}
            className="block truncate text-[14px] font-semibold leading-tight text-[var(--ink)] hover:underline hover:underline-offset-2"
          >
            {other.name}
          </Link>
          <p className="mt-0.5 truncate text-[12px] text-[var(--muted)]">
            {role}
            {other.sport ? ` · ${other.sport}` : ""}
          </p>
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label="Conversation options"
              className="app-icon-btn"
            >
              <MoreHorizontal size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              aria-label="Conversation options"
              className="z-[95] min-w-[196px] rounded-xl border app-rule bg-[var(--paper)] p-1.5 text-[var(--ink)] shadow-[var(--shadow-pop)]"
            >
              <DropdownMenu.Item
                className={MENU_ITEM}
                onSelect={() => router.push(`/profile/${other.id}`)}
              >
                <UserRound size={15} strokeWidth={1.8} aria-hidden="true" />
                View profile
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={MENU_ITEM}
                disabled={acting}
                onSelect={() => void toggleMute()}
              >
                {isMuted ? (
                  <Bell size={15} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <BellOff size={15} strokeWidth={1.8} aria-hidden="true" />
                )}
                {isMuted ? "Unmute" : "Mute"}
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-[var(--rule)]" />
              <DropdownMenu.Item
                className={MENU_ITEM}
                disabled={acting}
                onSelect={() => void block()}
              >
                <ShieldOff size={15} strokeWidth={1.8} aria-hidden="true" />
                Block
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={MENU_ITEM}
                onSelect={() => {
                  setActionError(null);
                  setReporting(true);
                }}
              >
                <Flag size={15} strokeWidth={1.8} aria-hidden="true" />
                Report
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </header>

      {notice ? (
        <p
          role="status"
          className="border-b app-rule bg-[var(--paper-sunken)] px-5 py-2 text-[12px] text-[var(--ink)]"
        >
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="border-b app-rule bg-[var(--paper-sunken)] px-5 py-2 text-[12px] text-[var(--danger)]"
        >
          {actionError}
        </p>
      ) : null}

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          canSend ? (
            <div className="flex h-full items-center justify-center px-4 text-center text-[13px] leading-5 text-[var(--muted)]">
              Say hi to {other.name.split(" ")[0]}.
            </div>
          ) : null
        ) : (
          <div className="flex flex-col gap-2.5">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.mine ? "justify-end" : "justify-start"
                }`}
              >
                <div className="max-w-[72%]">
                  <div
                    className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[13.5px] leading-5 ${
                      message.mine
                        ? "rounded-br-md bg-[var(--ink)] text-[var(--paper)]"
                        : "rounded-bl-md bg-[var(--rule)] text-[var(--ink)]"
                    }`}
                  >
                    {message.body}
                  </div>
                  <p
                    className={`mt-1 px-0.5 text-[10.5px] text-[var(--faint)] ${
                      message.mine ? "text-right" : "text-left"
                    }`}
                  >
                    {timeAgo(message.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {canSend ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
          className="shrink-0 border-t app-rule px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 lg:pb-3"
        >
          {error ? (
            <p
              role="alert"
              className="mb-2 px-1 text-[12px] text-[var(--danger)]"
            >
              {error}
            </p>
          ) : null}
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                setError(null);
              }}
              onKeyDown={onComposerKeyDown}
              maxLength={1000}
              rows={1}
              placeholder={`Message ${other.name.split(" ")[0]}…`}
              aria-label="Message text"
              className="app-field max-h-[140px] min-h-[2.6rem] min-w-0 flex-1 resize-none rounded-2xl px-4 py-2.5 text-[13.5px] leading-5"
            />
            <button
              type="submit"
              disabled={sending || !body.trim()}
              aria-label="Send message"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-25"
            >
              <ArrowUp size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </form>
      ) : (
        <div className="border-t app-rule px-5 py-4 text-[12.5px] leading-5 text-[var(--muted)]">
          {blockedReason ?? "You cannot message this person right now."}
        </div>
      )}

      {reporting ? (
        <div
          className="app-modal fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeReport();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Report ${other.name}`}
            className="app-modal-panel pop-in w-full max-w-[400px] rounded-2xl bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                Report {other.name}
              </h2>
              <button
                type="button"
                onClick={() => closeReport()}
                aria-label="Close report"
                className="app-icon-btn -mr-1.5 -mt-1.5"
              >
                <X size={17} />
              </button>
            </div>

            <label
              htmlFor="report-reason"
              className="mt-4 block text-[12px] text-[var(--muted)]"
            >
              Reason
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as ReportReason)
              }
              className="app-field mt-1.5 h-10 w-full text-[13px]"
            >
              {Object.entries(REPORT_REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <label
              htmlFor="report-note"
              className="mt-4 block text-[12px] text-[var(--muted)]"
            >
              More details (optional)
            </label>
            <textarea
              id="report-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              rows={3}
              className="app-field mt-1.5 w-full resize-none text-[13px]"
            />

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeReport()}
                className="app-btn-quiet"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submitReport()}
                disabled={acting}
                className="app-btn"
              >
                {acting ? "Sending…" : "Send report"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
