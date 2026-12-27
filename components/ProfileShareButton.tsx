"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";
import { qrSvg } from "@/lib/qr";

/** Share button for a profile: link, copy action, and a scannable QR code. */
export function ProfileShareButton({
  userId,
  name,
  handle,
  variant = "quiet",
}: {
  userId: string;
  name: string;
  handle: string;
  variant?: "quiet" | "primary" | "link";
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLink(`${window.location.origin}/profile/${userId}`);
    }
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const svg = useMemo(() => (link ? qrSvg(link) : null), [link]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      {variant === "primary" ? (
        <button type="button" onClick={() => setOpen(true)} className="app-btn gap-1.5">
          <Share2 size={14} aria-hidden="true" />
          Share profile
        </button>
      ) : variant === "link" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="app-action text-[12px]"
        >
          <Share2 size={14} aria-hidden="true" />
          Share profile
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="app-btn-quiet gap-1.5"
        >
          <Share2 size={14} aria-hidden="true" />
          Share profile
        </button>
      )}

      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Share ${name}'s profile`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="app pop-in w-full max-w-[400px] rounded-[1.25rem] border app-rule bg-[var(--paper)] p-5 shadow-[var(--shadow-pop)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  Share profile
                </h2>
                <p className="app-muted mt-0.5 text-[12.5px]">
                  {name} · @{handle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close share dialog"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border app-rule bg-[var(--canvas)] p-4">
              {svg ? (
                <div
                  className="overflow-hidden rounded-xl ring-1 ring-black/10"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              ) : (
                <div className="app-skeleton size-[164px] rounded-xl" />
              )}
              <p className="app-faint text-[11.5px]">
                Scan to open this profile
              </p>
            </div>

            <label htmlFor="share-profile-link" className="app-muted mt-4 block text-[12px] font-medium">
              Profile link
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="share-profile-link"
                readOnly
                value={link}
                onFocus={(event) => event.currentTarget.select()}
                className="app-field h-10 min-w-0 flex-1 text-[12.5px]"
              />
              <button
                type="button"
                onClick={() => void copy()}
                className="app-btn h-10 shrink-0 gap-1.5 px-3.5 text-[12.5px]"
              >
                {copied ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p role="status" className="app-faint mt-2 min-h-[16px] text-[11.5px]">
              {copied ? "Link copied to clipboard." : ""}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
