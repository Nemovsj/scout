"use client";

import { useEffect, useState } from "react";
import { Flag, X } from "lucide-react";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";

/** Report a profile. Reports queue for human review; nobody is punished automatically. */
export function ProfileReportButton({
  userId,
  name,
}: {
  userId: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function submit() {
    if (!reason || saving) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: userId,
          targetKind: "user",
          reason,
          note: note.trim() || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not send the report.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function close() {
    setOpen(false);
    setSent(false);
    setReason("");
    setNote("");
    setError(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="app-action text-[12px]"
        aria-label={`Report ${name}`}
      >
        <Flag size={14} aria-hidden="true" />
        Report
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${name}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="app pop-in w-full max-w-[420px] rounded-[1.25rem] border app-rule bg-[var(--paper)] p-5 shadow-[var(--shadow-pop)]">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                Report {name}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close report dialog"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={17} />
              </button>
            </div>

            {sent ? (
              <div className="mt-4">
                <p role="status" className="app-ink text-[13.5px] leading-6">
                  Report sent. Our team will review this profile.
                </p>
                <button type="button" onClick={close} className="app-btn mt-4">
                  Close
                </button>
              </div>
            ) : (
              <>
                <p className="app-muted mt-1 text-[12.5px] leading-5">
                  Pick the reason that fits best.
                </p>
                <div className="mt-3 space-y-1.5">
                  {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
                    <label
                      key={key}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] transition-colors ${
                        reason === key
                          ? "border-[var(--ink)] bg-[var(--paper-sunken)] text-[var(--ink)]"
                          : "border-[var(--rule)] text-[var(--ink-soft)] hover:border-[var(--rule-strong)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        checked={reason === key}
                        onChange={() => setReason(key)}
                        className="size-3.5 accent-[var(--ink)]"
                      />
                      {REPORT_REASONS[key]}
                    </label>
                  ))}
                </div>
                <label htmlFor="report-note" className="app-muted mt-3 block text-[12px] font-medium">
                  Note (optional)
                </label>
                <textarea
                  id="report-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  maxLength={500}
                  className="app-field mt-1.5 text-[13px]"
                />
                {error ? (
                  <p role="alert" className="mt-2 text-[12px] text-[var(--danger)]">
                    {error}
                  </p>
                ) : null}
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button type="button" onClick={close} className="app-btn-quiet">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={!reason || saving}
                    className="app-btn"
                  >
                    {saving ? "Sending…" : "Send report"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
