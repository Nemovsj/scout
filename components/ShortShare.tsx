"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Search, Send, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import type { Person } from "@/lib/people";
import { useBackClose } from "@/lib/useBackClose";

/**
 * Share control for a clip. Desktop opens a small popover directly above the
 * button; phones open a sheet from the bottom of the screen. People are
 * scrollable and searchable, and each send is recorded on the server.
 */
export function ShortShare({
  shortId,
  people,
  shares,
  onSharesChange,
  tone = "dark",
  layout = "stacked",
}: {
  shortId: string;
  people: Person[];
  shares: number;
  onSharesChange: (shares: number) => void;
  /** "light" fits the near-white Explore viewer; "dark" sits on video tiles. */
  tone?: "dark" | "light";
  layout?: "stacked" | "inline";
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeSheet = useBackClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function onPointerDown(event: MouseEvent) {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  async function shareWith(person: Person) {
    if (pending || sent.has(person.id)) return;

    setPending(person.id);
    setError(null);

    try {
      const response = await fetch(`/api/shorts/${shortId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: person.id }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        shares?: number;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Could not share that clip.");
        return;
      }

      setSent((previous) => new Set(previous).add(person.id));
      if (typeof data.shares === "number") onSharesChange(data.shares);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(null);
    }
  }

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? people.filter((person) =>
        `${person.name} ${person.handle} ${person.sport}`
          .toLowerCase()
          .includes(needle),
      )
    : people;

  function shareList() {
    return (
      <div className="p-3">
        <label className="relative block">
          <span className="sr-only">Search people to share with</span>
          <Search
            size={14}
            className="app-faint pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people"
            className="app-field h-9 rounded-full pl-8 text-[12px]"
          />
        </label>

        {error ? (
          <p role="alert" className="mt-2 px-1 text-[11.5px] text-[var(--danger)]">
            {error}
          </p>
        ) : null}

        {filtered.length === 0 ? (
          <p className="app-muted px-1 py-5 text-center text-[12px]">
            {people.length === 0
              ? "No one to share with yet."
              : "No one matches that name."}
          </p>
        ) : (
          <ul className="mt-2 max-h-[42svh] min-h-0 flex-1 space-y-0.5 overflow-y-auto sm:max-h-60">
            {filtered.map((person) => {
              const isSent = sent.has(person.id);
              return (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => void shareWith(person)}
                    disabled={isSent || pending === person.id}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-black/[0.045] disabled:cursor-default disabled:opacity-70"
                  >
                    <Avatar person={person} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="app-ink block truncate text-[13px] font-semibold leading-tight">
                        {person.name}
                      </span>
                      <span className="app-faint mt-0.5 block truncate text-[11.5px]">
                        @{person.handle} · {person.sport}
                      </span>
                    </span>
                    {isSent ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-[var(--accent-strong)]">
                        <Check size={14} aria-hidden="true" />
                        Sent
                      </span>
                    ) : pending === person.id ? (
                      <span className="app-faint shrink-0 text-[11.5px]">
                        Sending…
                      </span>
                    ) : (
                      <Send
                        size={14}
                        className="app-faint shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          if (open) closeSheet();
          else setOpen(true);
          setError(null);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Share clip · ${shares} ${shares === 1 ? "share" : "shares"}`}
        className={
          layout === "inline"
            ? `inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[13px] font-medium transition-colors ${
                tone === "light"
                  ? "text-[var(--ink)] hover:bg-black/[0.05]"
                  : "text-white drop-shadow hover:bg-white/10"
              }`
            : `flex flex-col items-center gap-1 ${
                tone === "light"
                  ? "text-[var(--ink)] hover:text-[var(--accent-strong)]"
                  : "text-white drop-shadow"
              }`
        }
      >
        <Send size={layout === "inline" ? 19 : 23} strokeWidth={1.9} aria-hidden="true" />
        <span className="text-[10.5px] font-semibold tabular-nums">
          {shares}
        </span>
      </button>

      {open ? (
        <>
          {/* Desktop: small popover anchored just above the button. */}
          <div
            role="dialog"
            aria-label="Share clip"
            className="pop-in absolute bottom-full right-0 z-40 mb-2.5 hidden w-64 overflow-hidden rounded-2xl border app-rule bg-[var(--paper)] text-[var(--ink)] shadow-[var(--shadow-pop)] sm:block"
          >
            <div className="flex items-center justify-between border-b app-rule-soft px-3.5 py-2.5">
              <div>
                <p className="app-ink text-[12.5px] font-semibold">Share clip</p>
                <p className="app-faint text-[10.5px]">
                  {shares} {shares === 1 ? "share" : "shares"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close share menu"
                className="app-icon-btn size-7"
              >
                <X size={15} />
              </button>
            </div>
            {shareList()}
          </div>

          {/* Mobile: sheet that rises from the bottom of the screen. */}
          {typeof document !== "undefined"
            ? createPortal(
                <div
                  className="app-portal app-modal fixed inset-0 z-[90] flex items-end bg-black/50 sm:hidden"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeSheet();
                  }}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Share clip"
                    className="app-modal-panel sheet-up flex max-h-[72svh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-[var(--paper)] text-[var(--ink)] shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b app-rule-soft px-4 py-3.5">
                      <div>
                        <p className="app-ink text-[14px] font-semibold">
                          Share clip
                        </p>
                        <p className="app-faint text-[11.5px]">
                          {shares} {shares === 1 ? "share" : "shares"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => closeSheet()}
                        aria-label="Close share sheet"
                        className="app-icon-btn -mr-1"
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                      {shareList()}
                    </div>
                  </div>
                </div>,
                document.body,
              )
            : null}
        </>
      ) : null}
    </div>
  );
}
