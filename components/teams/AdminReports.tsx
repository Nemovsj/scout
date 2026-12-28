"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { TeamReportView } from "@/lib/team-shared";

type Filter = "all" | "open" | "resolved" | "dismissed";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "dismissed", label: "Dismissed" },
  { key: "all", label: "All" },
];

const STATUS_LABELS: Record<TeamReportView["status"], string> = {
  open: "Open",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

function timeLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminReports({ initial }: { initial: TeamReportView[] }) {
  const router = useRouter();
  const [reports, setReports] = useState(initial);
  const [filter, setFilter] = useState<Filter>("open");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setReports(initial);
  }, [initial]);

  const visible = reports.filter((report) =>
    filter === "all" ? true : report.status === filter,
  );

  async function setStatus(report: TeamReportView, status: TeamReportView["status"]) {
    setBusyId(report.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/team-reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update the report.");
        return;
      }
      const now = new Date().toISOString();
      setReports((current) =>
        current.map((item) =>
          item.id === report.id
            ? { ...item, status, resolvedAt: status === "open" ? null : now }
            : item,
        ),
      );
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7">
      <Link href="/teams" className="app-btn-quiet mb-4">
        ← Teams
      </Link>
      <p className="app-eyebrow">Admin</p>
      <h1 className="app-h1 mt-1">Team reports</h1>
      <p className="app-muted mt-2 text-sm leading-relaxed">
        Reports from team chat and team members. Reports never remove content by
        themselves; a coach can remove a message, and you mark the report here.
      </p>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Report status">
        {FILTERS.map((item) => {
          const count =
            item.key === "all"
              ? reports.length
              : reports.filter((report) => report.status === item.key).length;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              aria-current={filter === item.key ? "true" : undefined}
              className="app-tab"
              onClick={() => setFilter(item.key)}
            >
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3 text-[13.5px] font-medium"
        >
          {error}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <p className="app-muted mt-6 text-sm">No reports in this view.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((report) => (
            <li key={report.id} className="app-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="app-chip">{report.reasonLabel}</span>
                <span className="app-chip">{STATUS_LABELS[report.status]}</span>
                <span className="app-chip">
                  {report.targetKind === "message" ? "Chat message" : "Team member"}
                </span>
              </div>

              <h2 className="mt-2 break-words text-[15.5px] font-semibold">
                {report.teamName}
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                Reported by {report.reporterName} ({report.reporterEmail}) on{" "}
                {timeLabel(report.createdAt)}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                About:{" "}
                {report.targetName
                  ? `${report.targetName} (${report.targetEmail ?? "no email"})`
                  : "unknown member"}
                {report.targetKind === "error" ? "" : ""}
              </p>

              {report.targetKind === "message" ? (
                <div className="app-panel mt-3 p-3">
                  <p className="text-[12px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    {report.messageChannel === "announcements"
                      ? "Announcement"
                      : "Team chat message"}
                    {report.messageRemoved ? " · removed by a coach" : ""}
                  </p>
                  {report.messageBody ? (
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed">
                      {report.messageBody}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[13.5px] italic text-[var(--muted)]">
                      The message no longer exists.
                    </p>
                  )}
                </div>
              ) : null}

              {report.note ? (
                <p className="mt-3 text-[13.5px] leading-relaxed">
                  <span className="font-medium">Reporter&apos;s note:</span> {report.note}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {report.status !== "resolved" ? (
                  <button
                    type="button"
                    className="app-btn"
                    disabled={busyId === report.id}
                    onClick={() => setStatus(report, "resolved")}
                  >
                    Mark resolved
                  </button>
                ) : null}
                {report.status !== "dismissed" ? (
                  <button
                    type="button"
                    className="app-btn-quiet"
                    disabled={busyId === report.id}
                    onClick={() => setStatus(report, "dismissed")}
                  >
                    Dismiss
                  </button>
                ) : null}
                {report.status !== "open" ? (
                  <button
                    type="button"
                    className="app-btn-quiet"
                    disabled={busyId === report.id}
                    onClick={() => setStatus(report, "open")}
                  >
                    Reopen
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
