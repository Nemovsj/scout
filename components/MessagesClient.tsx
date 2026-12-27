"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellOff,
  MessageCircle,
  Search,
  SquarePen,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { MessageThread } from "@/components/MessageThread";
import { exploreRoleLabel } from "@/lib/explore";
import type { Person } from "@/lib/people";
import type { ChatMessage, Conversation } from "@/lib/social";
import { timeAgo } from "@/lib/time";
import { useBackClose } from "@/lib/useBackClose";

function personMeta(person: Person) {
  const role = exploreRoleLabel(person.role);
  return person.school ? `${role} · ${person.school}` : role;
}

function NewMessageDialog({
  contacts,
  onClose,
}: {
  contacts: Person[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const closeDialog = useBackClose(true, onClose);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDialog();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeDialog]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return contacts;
    return contacts.filter((person) =>
      [person.name, person.role, person.school, person.sport]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [contacts, query]);

  function pick(person: Person) {
    onClose();
    // Replace the dialog's history entry so Back returns to the list.
    router.replace(`/messages?with=${person.id}`);
  }

  return (
    <div
      className="app-modal fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New message"
        className="app-modal-panel pop-in flex max-h-[min(72svh,560px)] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl bg-[var(--paper)] text-[var(--ink)] shadow-[var(--shadow-pop)]"
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">
            New message
          </h2>
          <button
            type="button"
            onClick={() => closeDialog()}
            aria-label="Close new message"
            className="app-icon-btn -mr-1.5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pb-3">
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--faint)]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people"
              aria-label="Search people to message"
                            autoFocus
              className="app-field h-10 pl-9 text-[13px]"
            />
          </div>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-[13px] text-[var(--muted)]">
              {contacts.length === 0
                ? "No one you can message yet."
                : "No people match your search."}
            </li>
          ) : (
            filtered.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => pick(person)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--paper-sunken)]"
                >
                  <Avatar person={person} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-[var(--ink)]">
                      {person.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-[var(--muted)]">
                      {personMeta(person)}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

export function MessagesClient({
  conversations,
  other,
  messages,
  canSend,
  blockedReason,
  muted,
  suggested,
  contacts,
}: {
  conversations: Conversation[];
  other: Person | null;
  messages: ChatMessage[];
  canSend: boolean;
  blockedReason?: string;
  muted: boolean;
  suggested: Person[];
  contacts: Person[];
}) {
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) =>
      [
        conversation.person.name,
        conversation.person.school,
        conversation.preview,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [conversations, query]);

  return (
    <div className="messages-layout flex h-full min-h-0 flex-1 bg-[var(--paper)] text-[var(--ink)]">
      <aside
        className={`${
          other ? "hidden lg:flex" : "flex"
        } messages-list-pane w-full shrink-0 flex-col border-r app-rule bg-[var(--paper)] lg:w-[340px]`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <h1 className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--ink)]">
            Messages
          </h1>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            aria-label="New message"
            title="New message"
            className="grid size-9 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <SquarePen size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 pb-3">
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--faint)]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search messages"
              aria-label="Search conversations"
              className="app-field h-10 pl-9 text-[13px]"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {conversations.length === 0 ? (
            <section aria-labelledby="suggested-heading" className="pt-1">
              <h2
                id="suggested-heading"
                className="px-3 pb-1 text-[12px] font-medium text-[var(--muted)]"
              >
                Suggested
              </h2>
              {suggested.length === 0 ? (
                <p className="px-3 py-4 text-[13px] leading-5 text-[var(--muted)]">
                  No suggested people yet. Find people on Explore.
                </p>
              ) : (
                <ul>
                  {suggested.map((person) => (
                    <li key={person.id}>
                      <Link
                        href={`/messages?with=${person.id}`}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[var(--paper-sunken)]"
                      >
                        <Avatar person={person} size={38} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium text-[var(--ink)]">
                            {person.name}
                          </span>
                          <span className="mt-0.5 block truncate text-[11.5px] text-[var(--muted)]">
                            {personMeta(person)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-6 text-[13px] text-[var(--muted)]">
              No conversations match your search.
            </p>
          ) : (
            <ul>
              {filtered.map((conversation) => {
                const current = other?.id === conversation.person.id;
                const unread = conversation.unread > 0;
                return (
                  <li key={conversation.person.id}>
                    <Link
                      href={`/messages?with=${conversation.person.id}`}
                      aria-current={current ? "true" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 transition-colors ${
                        current
                          ? "bg-[var(--paper-sunken)]"
                          : "hover:bg-[var(--paper-sunken)]"
                      }`}
                    >
                      <Avatar person={conversation.person} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13.5px] font-semibold leading-tight text-[var(--ink)]">
                            {conversation.person.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-[var(--faint)]">
                            {timeAgo(conversation.createdAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
                          <span className="truncate">
                            {exploreRoleLabel(conversation.person.role)}
                          </span>
                          {conversation.request ? (
                            <span className="shrink-0 rounded-full bg-[var(--paper-sunken)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                              Request
                            </span>
                          ) : null}
                          {conversation.muted ? (
                            <BellOff
                              size={11}
                              aria-label="Muted"
                              className="shrink-0 text-[var(--faint)]"
                            />
                          ) : null}
                        </span>
                        <span
                          className={`mt-0.5 block truncate text-[12.5px] leading-5 ${
                            unread
                              ? "font-medium text-[var(--ink)]"
                              : "text-[var(--muted)]"
                          }`}
                        >
                          {conversation.mine ? "You: " : ""}
                          {conversation.preview}
                        </span>
                      </span>
                      {unread ? (
                        <span
                          aria-label={`${conversation.unread} unread ${
                            conversation.unread === 1
                              ? "message"
                              : "messages"
                          }`}
                          className="size-2.5 shrink-0 rounded-full bg-[var(--ink)]"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      <section
        className={`messages-thread-pane ${
          other ? "is-open flex" : "hidden lg:flex"
        } min-h-0 min-w-0 flex-1 flex-col bg-[var(--paper)]`}
      >
        {other ? (
          <MessageThread
            key={other.id}
            other={other}
            messages={messages}
            canSend={canSend}
            blockedReason={blockedReason}
            muted={muted}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="text-[14px] text-[var(--muted)]">
              Pick a conversation, or start a new one.
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="app-btn gap-1.5"
            >
              <MessageCircle size={15} aria-hidden="true" />
              New message
            </button>
          </div>
        )}
      </section>

      {dialogOpen ? (
        <NewMessageDialog
          contacts={contacts}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </div>
  );
}
