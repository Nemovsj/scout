"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { REPORT_REASONS } from "@/lib/report-reasons";
import {
  EVENT_KINDS,
  formatEventDate,
  formatEventTime,
  formatHourLabel,
  TEAM_ROLE_LABELS,
  TEAM_ROLES,
  type EventKind,
  type PendingTeamPage,
  type TeamChannel,
  type TeamEventView,
  type TeamMemberView,
  type TeamMessageView,
  type TeamNotificationView,
  type TeamPendingView,
  type TeamRole,
  type TeamViewModel,
} from "@/lib/team-shared";
import { PushOptIn } from "@/components/teams/PushOptIn";

type Tab = "chat" | "announcements" | "events" | "members" | "invites" | "alerts";

type ReportTarget = {
  kind: "message" | "member";
  id: string;
  label: string;
};

type EventForm = {
  title: string;
  kind: EventKind;
  date: string;
  time: string;
  timeZone: string;
  location: string;
  notes: string;
};

const EVENT_KIND_LABELS: Record<EventKind, string> = {
  practice: "Practice",
  game: "Game",
  meeting: "Meeting",
};

const TIME_ZONE_SUGGESTIONS = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
];

function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function blankEventForm(): EventForm {
  return {
    title: "",
    kind: "practice",
    date: "",
    time: "",
    timeZone: "",
    location: "",
    notes: "",
  };
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function timeLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function AvatarBubble({ name }: { name: string }) {
  return (
    <span
      className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent-wash)] text-[11px] font-bold text-[var(--accent-strong)]"
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Member row (own state for the role picker)                          */
/* ------------------------------------------------------------------ */

function MemberRow({
  member,
  viewerIsCoach,
  blocked,
  muted,
  onRoleChange,
  onRemove,
  onBlock,
  onMute,
  onReport,
}: {
  member: TeamMemberView;
  viewerIsCoach: boolean;
  blocked: boolean;
  muted: boolean;
  onRoleChange: (memberId: string, role: TeamRole) => Promise<boolean>;
  onRemove: (memberId: string, name: string) => Promise<void>;
  onBlock: (userId: string, next: boolean) => Promise<void>;
  onMute: (userId: string, next: boolean) => Promise<void>;
  onReport: (target: ReportTarget) => void;
}) {
  const [role, setRole] = useState<TeamRole>(member.role);
  const [savingRole, setSavingRole] = useState(false);

  useEffect(() => {
    setRole(member.role);
  }, [member.role]);

  async function saveRole() {
    setSavingRole(true);
    try {
      const ok = await onRoleChange(member.id, role);
      if (!ok) setRole(member.role);
    } finally {
      setSavingRole(false);
    }
  }

  return (
    <li className="app-panel p-3.5">
      <div className="flex items-start gap-3">
        <AvatarBubble name={member.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14.5px] font-semibold">
              {member.name}
              {member.isMe ? " (you)" : ""}
            </span>
            <span className="app-chip">{TEAM_ROLE_LABELS[member.role]}</span>
            {blocked ? <span className="app-chip">Blocked</span> : null}
            {muted ? <span className="app-chip">Muted</span> : null}
          </div>

          {!member.isMe ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="app-btn-quiet"
                onClick={() => onBlock(member.userId, !blocked)}
              >
                {blocked ? "Unblock" : "Block"}
              </button>
              <button
                type="button"
                className="app-btn-quiet"
                onClick={() => onMute(member.userId, !muted)}
              >
                {muted ? "Unmute" : "Mute alerts"}
              </button>
              <button
                type="button"
                className="app-btn-quiet"
                onClick={() =>
                  onReport({
                    kind: "member",
                    id: member.userId,
                    label: member.name,
                  })
                }
              >
                Report
              </button>
              {viewerIsCoach ? (
                <button
                  type="button"
                  className="app-btn-quiet"
                  onClick={() => onRemove(member.id, member.name)}
                >
                  Remove from team
                </button>
              ) : null}
            </div>
          ) : null}

          {viewerIsCoach && !member.isMe ? (
            <div className="mt-3 flex flex-wrap items-end gap-2 border-t app-rule-soft pt-3">
              <div className="min-w-[150px] flex-1">
                <label
                  htmlFor={`role-${member.id}`}
                  className="text-[12px] font-medium text-[var(--muted)]"
                >
                  Role
                </label>
                <select
                  id={`role-${member.id}`}
                  className="app-field mt-1"
                  value={role}
                  onChange={(event) => setRole(event.target.value as TeamRole)}
                >
                  {TEAM_ROLES.map((option) => (
                    <option key={option} value={option}>
                      {TEAM_ROLE_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="app-btn-quiet"
                disabled={savingRole || role === member.role}
                onClick={saveRole}
              >
                {savingRole ? "Saving…" : "Change role"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Pending row (coach approves; parent approves)                       */
/* ------------------------------------------------------------------ */

function PendingRow({
  entry,
  viewerIsCoach,
  busyKey,
  onApprove,
  onParentDecision,
}: {
  entry: TeamPendingView;
  viewerIsCoach: boolean;
  busyKey: string;
  onApprove: (memberId: string, role: TeamRole) => Promise<boolean>;
  onParentDecision: (memberId: string, approve: boolean) => Promise<void>;
}) {
  const [role, setRole] = useState<TeamRole>(entry.requestedRole);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRole(entry.requestedRole);
  }, [entry.requestedRole]);

  const waitingCoach = !entry.coachApproved && viewerIsCoach;
  const waitingParent = entry.canApproveAsParent && !entry.alreadyApprovedByMe;

  return (
    <li className="app-panel p-3.5">
      <div className="flex items-start gap-3">
        <AvatarBubble name={entry.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14.5px] font-semibold">{entry.name}</span>
            <span className="app-chip">{TEAM_ROLE_LABELS[entry.requestedRole]}</span>
            {entry.coachApproved ? (
              <span className="app-chip">Coach approved</span>
            ) : (
              <span className="app-chip">Needs coach</span>
            )}
            {entry.requestedRole === "athlete" ? (
              entry.parentApproved ? (
                <span className="app-chip">Parent approved</span>
              ) : (
                <span className="app-chip">Needs parent</span>
              )
            ) : null}
          </div>
          {entry.parentEmail ? (
            <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">
              Parent email listed: {entry.parentEmail}
            </p>
          ) : null}
          {!entry.coachApproved && !viewerIsCoach ? (
            <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">
              Waiting for a coach to approve this athlete before parent approval can
              finish.
            </p>
          ) : null}

          {waitingCoach ? (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="min-w-[150px] flex-1">
                <label
                  htmlFor={`approve-role-${entry.id}`}
                  className="text-[12px] font-medium text-[var(--muted)]"
                >
                  Approve as
                </label>
                <select
                  id={`approve-role-${entry.id}`}
                  className="app-field mt-1"
                  value={role}
                  onChange={(event) => setRole(event.target.value as TeamRole)}
                >
                  {TEAM_ROLES.map((option) => (
                    <option key={option} value={option}>
                      {TEAM_ROLE_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="app-btn"
                disabled={busy || busyKey === `approve-${entry.id}`}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const ok = await onApprove(entry.id, role);
                    if (!ok) setRole(entry.requestedRole);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Approving…" : "Approve"}
              </button>
            </div>
          ) : null}

          {entry.canApproveAsParent ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={entry.alreadyApprovedByMe ? "app-btn-quiet" : "app-btn"}
                disabled={busyKey === `parent-${entry.id}`}
                onClick={() => onParentDecision(entry.id, !entry.alreadyApprovedByMe)}
              >
                {entry.alreadyApprovedByMe
                  ? "Revoke my approval"
                  : "Approve as parent"}
              </button>
              {!entry.coachApproved ? (
                <span className="text-[12.5px] text-[var(--muted)]">
                  You can approve now; access starts after a coach approves too.
                </span>
              ) : null}
            </div>
          ) : null}

          {entry.canApproveAsParent && !entry.alreadyApprovedByMe && !waitingParent ? null : null}
        </div>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Main team room                                                      */
/* ------------------------------------------------------------------ */

export function TeamView({ initial }: { initial: TeamViewModel }) {
  const router = useRouter();
  const teamId = initial.team.id;
  const [data, setData] = useState<TeamViewModel>(initial);
  const [tab, setTab] = useState<Tab>("chat");
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  useEffect(() => {
    setData(initial);
  }, [initial]);

  // Chat / announcements composer
  const [chatDraft, setChatDraft] = useState("");
  const [announcementDraft, setAnnouncementDraft] = useState("");
  const listEndRef = useRef<HTMLDivElement | null>(null);

  // Events
  const [eventForm, setEventForm] = useState<EventForm>(blankEventForm);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const eventFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    setEventForm((current) =>
      current.timeZone ? current : { ...current, timeZone: localTimeZone() },
    );
  }, []);

  useEffect(() => {
    if (tab === "chat" || tab === "announcements") {
      listEndRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [tab, data.messages.chat.length, data.messages.announcements.length]);

  // Invites
  const [inviteHours, setInviteHours] = useState(24);
  const [copiedCode, setCopiedCode] = useState("");

  async function apiCall(
    key: string,
    url: string,
    method: string,
    body?: unknown,
  ): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    setBusyKey(key);
    setError("");
    setFlash("");
    try {
      const response = await fetch(url, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const result = (await response.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!response.ok) {
        setError(
          typeof result.error === "string" ? result.error : "Something went wrong.",
        );
        return { ok: false, data: result };
      }
      return { ok: true, data: result };
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      return { ok: false, data: {} };
    } finally {
      setBusyKey("");
    }
  }

  async function refresh() {
    router.refresh();
  }

  function selectTab(next: Tab) {
    setTab(next);
    setError("");
    setFlash("");
    if (next === "alerts" && data.notifications.unread > 0) {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        notifications: {
          items: prev.notifications.items.map((item) =>
            item.readAt ? item : { ...item, readAt: now },
          ),
          unread: 0,
        },
      }));
      fetch(`/api/teams/${teamId}/notifications`, { method: "POST" })
        .then(() => refresh())
        .catch(() => null);
    }
  }

  /* ---------------- chat & announcements ---------------- */

  async function sendMessage(channel: TeamChannel) {
    const body = channel === "chat" ? chatDraft : announcementDraft;
    if (!body.trim()) return;
    const result = await apiCall(
      `${channel}-send`,
      `/api/teams/${teamId}/messages`,
      "POST",
      { channel, body },
    );
    if (!result.ok) return;
    if (channel === "chat") setChatDraft("");
    else setAnnouncementDraft("");
    await refresh();
  }

  async function removeMessage(messageId: string) {
    if (!window.confirm("Remove this message? Members will see that a coach removed it.")) {
      return;
    }
    const result = await apiCall(
      `remove-${messageId}`,
      `/api/teams/${teamId}/messages/${messageId}`,
      "DELETE",
    );
    if (result.ok) {
      setFlash("Message removed.");
      await refresh();
    }
  }

  /* ---------------- events ---------------- */

  function resetEventForm() {
    setEditingEventId(null);
    setEventForm({ ...blankEventForm(), timeZone: localTimeZone() });
  }

  async function submitEvent(event: FormEvent) {
    event.preventDefault();
    const payload = {
      title: eventForm.title,
      kind: eventForm.kind,
      date: eventForm.date,
      time: eventForm.time,
      timeZone: eventForm.timeZone,
      location: eventForm.location,
      notes: eventForm.notes,
    };
    const result = editingEventId
      ? await apiCall(`event-${editingEventId}`, `/api/teams/${teamId}/events/${editingEventId}`, "PATCH", payload)
      : await apiCall("event-new", `/api/teams/${teamId}/events`, "POST", payload);
    if (!result.ok) return;
    setFlash(editingEventId ? "Event updated. Members were notified." : "Event added. Members were notified.");
    resetEventForm();
    await refresh();
  }

  function startEditEvent(item: TeamEventView) {
    setEditingEventId(item.id);
    setEventForm({
      title: item.title,
      kind: item.kind,
      date: item.date,
      time: item.time,
      timeZone: item.timeZone,
      location: item.location,
      notes: item.notes,
    });
    setError("");
    setFlash("");
    window.setTimeout(() => {
      eventFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  async function cancelEvent(item: TeamEventView) {
    if (!window.confirm(`Cancel "${item.title}"? Everyone on the team will be notified.`)) {
      return;
    }
    const result = await apiCall(
      `cancel-${item.id}`,
      `/api/teams/${teamId}/events/${item.id}/cancel`,
      "POST",
    );
    if (result.ok) {
      setFlash("Event cancelled. Members were notified.");
      if (editingEventId === item.id) resetEventForm();
      await refresh();
    }
  }

  /* ---------------- members ---------------- */

  async function changeRole(memberId: string, role: TeamRole) {
    const result = await apiCall(
      `role-${memberId}`,
      `/api/teams/${teamId}/members/${memberId}`,
      "PATCH",
      { role },
    );
    if (result.ok) {
      setFlash("Role updated.");
      await refresh();
    }
    return result.ok;
  }

  async function approveMember(memberId: string, role: TeamRole) {
    const result = await apiCall(
      `approve-${memberId}`,
      `/api/teams/${teamId}/members/${memberId}/approve`,
      "POST",
      { role },
    );
    if (result.ok) {
      setFlash(
        role === "athlete"
          ? "Approved. The athlete can join once a linked parent approves too."
          : "Approved. They can open the team now.",
      );
      await refresh();
    }
    return result.ok;
  }

  async function parentDecision(memberId: string, approve: boolean) {
    const result = await apiCall(
      `parent-${memberId}`,
      `/api/teams/${teamId}/members/${memberId}/parent-approval`,
      "POST",
      { approve },
    );
    if (result.ok) {
      setFlash(
        approve
          ? "Approved as parent. The athlete can join once a coach has approved too."
          : "Parent approval revoked. The athlete no longer has team access.",
      );
      await refresh();
    }
  }

  async function removeMember(memberId: string, name: string) {
    if (
      !window.confirm(
        `Remove ${name} from the team? They will lose access right away.`,
      )
    ) {
      return;
    }
    const result = await apiCall(
      `remove-member-${memberId}`,
      `/api/teams/${teamId}/members/${memberId}`,
      "DELETE",
    );
    if (result.ok) {
      setFlash(`${name} was removed from the team.`);
      await refresh();
    }
  }

  async function toggleBlock(userId: string, blocked: boolean) {
    const result = await apiCall(
      `block-${userId}`,
      `/api/teams/${teamId}/blocks`,
      "POST",
      { userId, blocked },
    );
    if (result.ok) {
      setFlash(
        blocked
          ? "Blocked. You won't see each other's messages, and neither of you gets alerts from the other."
          : "Unblocked.",
      );
      await refresh();
    }
  }

  async function toggleMute(userId: string, muted: boolean) {
    const result = await apiCall(
      `mute-${userId}`,
      `/api/teams/${teamId}/mutes`,
      "POST",
      { userId, muted },
    );
    if (result.ok) {
      setFlash(muted ? "Muted. Their alerts won't notify you." : "Unmuted. Their alerts will notify you again.");
      await refresh();
    }
  }

  /* ---------------- invites ---------------- */

  async function createInvite() {
    const result = await apiCall(
      "invite-new",
      `/api/teams/${teamId}/invites`,
      "POST",
      { expiresInHours: inviteHours },
    );
    if (result.ok) {
      const invite = result.data.invite as { code?: string } | undefined;
      setFlash(`New invite code: ${invite?.code ?? "created"}. Share it only with your team.`);
      await refresh();
    }
  }

  async function revokeInvite(inviteId: string) {
    const result = await apiCall(
      `revoke-${inviteId}`,
      `/api/teams/${teamId}/invites/${inviteId}`,
      "DELETE",
    );
    if (result.ok) {
      setFlash("Invite code revoked.");
      await refresh();
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((current) => (current === code ? "" : current)), 1800);
    } catch {
      setError("Could not copy automatically. Select the code and copy it manually.");
    }
  }

  /* ---------------- render helpers ---------------- */

  const tabs: { key: Tab; label: string }[] = [
    { key: "chat", label: "Team chat" },
    { key: "announcements", label: "Announcements" },
    { key: "events", label: "Calendar" },
    { key: "members", label: "Members" },
    ...(data.me.isCoach ? [{ key: "invites" as Tab, label: "Invites" }] : []),
    {
      key: "alerts",
      label: data.notifications.unread > 0 ? `Alerts (${data.notifications.unread})` : "Alerts",
    },
  ];

  const membershipByUserId = new Map(data.members.map((m) => [m.userId, m]));
  const needsAction = data.pending.filter(
    (entry) =>
      (data.me.isCoach && !entry.coachApproved) ||
      (entry.canApproveAsParent && !entry.alreadyApprovedByMe),
  ).length;

  function renderMessage(message: TeamMessageView, channel: TeamChannel) {
    const author = membershipByUserId.get(message.authorId);
    const authorIsCoach = author?.isCoach ?? false;
    return (
      <article key={message.id} className="flex gap-3">
        <AvatarBubble name={message.authorName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[13.5px] font-semibold">
              {message.authorName}
              {message.mine ? " (you)" : ""}
            </span>
            {authorIsCoach ? <span className="app-chip">Coach</span> : null}
            <time className="text-[11.5px] text-[var(--muted)]" dateTime={message.createdAt}>
              {timeLabel(message.createdAt)}
            </time>
          </div>
          {message.removed ? (
            <p className="mt-1 text-[13.5px] italic text-[var(--muted)]">
              Message removed by a coach.
            </p>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
              {message.body}
            </p>
          )}
          {!message.removed && (!message.mine || message.canRemove) ? (
            <details className="mt-1">
              <summary className="app-btn-quiet mt-1">Options</summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {!message.mine ? (
                  <button
                    type="button"
                    className="app-btn-quiet"
                    onClick={() =>
                      setReportTarget({
                        kind: "message",
                        id: message.id,
                        label: `message from ${message.authorName}`,
                      })
                    }
                  >
                    Report message
                  </button>
                ) : null}
                {message.canRemove ? (
                  <button
                    type="button"
                    className="app-btn-quiet"
                    disabled={busyKey === `remove-${message.id}`}
                    onClick={() => removeMessage(message.id)}
                  >
                    {busyKey === `remove-${message.id}` ? "Removing…" : "Remove message"}
                  </button>
                ) : null}
              </div>
            </details>
          ) : null}
        </div>
      </article>
    );
  }

  function renderChannel(channel: TeamChannel) {
    const messages = data.messages[channel];
    const isCoachChannel = channel === "announcements";
    const draft = isCoachChannel ? announcementDraft : chatDraft;
    const setDraft = isCoachChannel ? setAnnouncementDraft : setChatDraft;
    const athleteBlocked =
      !isCoachChannel && data.me.role === "athlete" && !data.me.canPostChat;
    const canPost = isCoachChannel ? data.me.isCoach : data.me.canPostChat;

    return (
      <div>
        {isCoachChannel ? (
          <p className="app-muted mb-3 text-[13px] leading-relaxed">
            Coaches-only announcements channel. Everyone on the team can read it; only
            coaches can post. New announcements send in-app and push alerts.
          </p>
        ) : (
          <p className="app-muted mb-3 text-[13px] leading-relaxed">
            Team group chat for everyone on this team. No direct messages.{" "}
            {data.me.role === "athlete" ? (
              <>
                Athletes can post between 8am and 8pm local time. Your time zone is{" "}
                {data.me.timeZone} and it&apos;s {formatHourLabel(data.me.localHour)} for
                you now.
              </>
            ) : null}
          </p>
        )}

        <div className="app-panel max-h-[55svh] overflow-y-auto p-3 sm:p-4">
          {messages.length === 0 ? (
            <p className="app-muted px-1 py-4 text-center text-[13.5px]">
              {isCoachChannel
                ? "No announcements yet."
                : "No messages yet. Say hello to your team."}
            </p>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => renderMessage(message, channel))}
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {canPost ? (
          <form
            className="app-panel mt-3 flex items-end gap-2 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(channel);
            }}
          >
            <label htmlFor={`composer-${channel}`} className="sr-only">
              {isCoachChannel ? "Write an announcement" : "Write a team message"}
            </label>
            <textarea
              id={`composer-${channel}`}
              className="app-field min-h-11 flex-1 resize-none"
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={isCoachChannel ? "Write an announcement…" : "Message your team…"}
              disabled={busyKey === `${channel}-send`}
            />
            <button
              type="submit"
              className="app-btn"
              disabled={
                busyKey === `${channel}-send` ||
                (!isCoachChannel && athleteBlocked) ||
                !draft.trim()
              }
            >
              {busyKey === `${channel}-send`
                ? "Sending…"
                : isCoachChannel
                  ? "Post"
                  : "Send"}
            </button>
          </form>
        ) : (
          <p className="app-panel mt-3 p-3 text-[13px] leading-relaxed text-[var(--muted)]">
            {athleteBlocked
              ? "Posting is off for now. Team chat opens for athletes at 8am local time."
              : "Only coaches can post announcements. You can still read them here."}
          </p>
        )}
      </div>
    );
  }

  function renderEvents() {
    const upcoming = data.events;
    return (
      <div>
        {data.me.isCoach ? (
          <form
            ref={eventFormRef}
            onSubmit={submitEvent}
            className="app-card scroll-mt-4 p-4 sm:p-5"
            aria-label={editingEventId ? "Edit event" : "New event"}
          >
            <h2 className="app-h2">
              {editingEventId ? "Edit event" : "Add an event"}
            </h2>
            <p className="app-muted mt-1 text-[13px] leading-relaxed">
              Only coaches can create, edit, or cancel events. Every change notifies all
              active members in-app and by push.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="event-title" className="text-[13px] font-medium">
                  Title
                </label>
                <input
                  id="event-title"
                  className="app-field mt-1.5"
                  value={eventForm.title}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, title: event.target.value }))
                  }
                  placeholder="e.g. Tuesday practice"
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <label htmlFor="event-kind" className="text-[13px] font-medium">
                  Type
                </label>
                <select
                  id="event-kind"
                  className="app-field mt-1.5"
                  value={eventForm.kind}
                  onChange={(event) =>
                    setEventForm((form) => ({
                      ...form,
                      kind: event.target.value as EventKind,
                    }))
                  }
                >
                  {EVENT_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {EVENT_KIND_LABELS[kind]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="event-location" className="text-[13px] font-medium">
                  Location
                </label>
                <input
                  id="event-location"
                  className="app-field mt-1.5"
                  value={eventForm.location}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, location: event.target.value }))
                  }
                  placeholder="e.g. North Gym"
                  maxLength={120}
                  required
                />
              </div>
              <div>
                <label htmlFor="event-date" className="text-[13px] font-medium">
                  Date
                </label>
                <input
                  id="event-date"
                  type="date"
                  className="app-field mt-1.5"
                  value={eventForm.date}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, date: event.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label htmlFor="event-time" className="text-[13px] font-medium">
                  Start time
                </label>
                <input
                  id="event-time"
                  type="time"
                  className="app-field mt-1.5"
                  value={eventForm.time}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, time: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="event-timezone" className="text-[13px] font-medium">
                  Time zone
                </label>
                <input
                  id="event-timezone"
                  className="app-field mt-1.5"
                  list="team-time-zones"
                  value={eventForm.timeZone}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, timeZone: event.target.value }))
                  }
                  placeholder="America/Los_Angeles"
                  maxLength={64}
                  required
                />
                <datalist id="team-time-zones">
                  {Array.from(
                    new Set([eventForm.timeZone, ...TIME_ZONE_SUGGESTIONS].filter(Boolean)),
                  ).map((zone) => (
                    <option key={zone} value={zone} />
                  ))}
                </datalist>
                <p className="mt-1 text-[12.5px] text-[var(--muted)]">
                  Use an IANA name like America/Los_Angeles. Empty by default = your
                  device time zone.
                </p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="event-notes" className="text-[13px] font-medium">
                  Notes (optional)
                </label>
                <textarea
                  id="event-notes"
                  className="app-field mt-1.5"
                  rows={2}
                  maxLength={1000}
                  value={eventForm.notes}
                  onChange={(event) =>
                    setEventForm((form) => ({ ...form, notes: event.target.value }))
                  }
                  placeholder="Bring water, arrive 10 minutes early…"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" className="app-btn" disabled={busyKey.startsWith("event")}>
                {busyKey === "event-new" || busyKey.startsWith("event-")
                  ? "Saving…"
                  : editingEventId
                    ? "Save changes"
                    : "Add event"}
              </button>
              {editingEventId ? (
                <button
                  type="button"
                  className="app-btn-quiet"
                  onClick={resetEventForm}
                >
                  Cancel edit
                </button>
              ) : null}
            </div>
          </form>
        ) : (
          <p className="app-panel p-3 text-[13px] leading-relaxed text-[var(--muted)]">
            Only coaches can create, edit, or cancel events. Everyone on the team can see
            the calendar.
          </p>
        )}

        <h2 className="app-h2 mt-6">Calendar</h2>
        {upcoming.length === 0 ? (
          <p className="app-muted mt-2 text-sm">No events yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {upcoming.map((item) => (
              <li
                key={item.id}
                className={`app-card p-4${item.status === "cancelled" ? " opacity-75" : ""}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="app-chip">{EVENT_KIND_LABELS[item.kind]}</span>
                  {item.status === "cancelled" ? (
                    <span className="app-chip">Cancelled</span>
                  ) : null}
                </div>
                <h3
                  className={`mt-2 text-[15.5px] font-semibold${
                    item.status === "cancelled" ? " line-through" : ""
                  }`}
                >
                  {item.title}
                </h3>
                <p className="mt-1 text-[13.5px] text-[var(--ink)]">
                  {formatEventDate(item.date)} · {formatEventTime(item.time)} ·{" "}
                  {item.timeZone}
                </p>
                <p className="mt-1 text-[13.5px] text-[var(--muted)]">
                  {item.location}
                </p>
                {item.notes ? (
                  <p className="mt-2 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-[var(--muted)]">
                    {item.notes}
                  </p>
                ) : null}
                {data.me.isCoach && item.status === "active" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="app-btn-quiet"
                      onClick={() => startEditEvent(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="app-btn-quiet"
                      disabled={busyKey === `cancel-${item.id}`}
                      onClick={() => cancelEvent(item)}
                    >
                      {busyKey === `cancel-${item.id}` ? "Cancelling…" : "Cancel event"}
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  function renderMembers() {
    return (
      <div>
        <p className="app-muted text-[13px] leading-relaxed">
          Block: you stop seeing each other&apos;s messages and alerts. Mute: you still
          see their messages, but their alerts don&apos;t notify you. Reports go to the
          Scout admin queue.
        </p>

        <h2 className="app-h2 mt-5">People on this team</h2>
        <ul className="mt-3 space-y-2">
          {data.members.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              viewerIsCoach={data.me.isCoach}
              blocked={data.prefs.blockedUserIds.includes(member.userId)}
              muted={data.prefs.mutedUserIds.includes(member.userId)}
              onRoleChange={changeRole}
              onRemove={removeMember}
              onBlock={toggleBlock}
              onMute={toggleMute}
              onReport={setReportTarget}
            />
          ))}
        </ul>

        {data.pending.length > 0 ? (
          <>
            <h2 className="app-h2 mt-6">
              {data.me.isCoach ? "Waiting for approval" : "Athletes linked to you"}
            </h2>
            <p className="app-muted mt-1 text-[13px] leading-relaxed">
              {data.me.isCoach
                ? "Coaches approve each person and their role. Athletes also need a linked parent to approve before they can see the team."
                : "Athletes can only see the team after both you and a coach have approved them. Revoking your approval removes their access right away."}
            </p>
            <ul className="mt-3 space-y-2">
              {data.pending.map((entry) => (
                <PendingRow
                  key={entry.id}
                  entry={entry}
                  viewerIsCoach={data.me.isCoach}
                  busyKey={busyKey}
                  onApprove={approveMember}
                  onParentDecision={parentDecision}
                />
              ))}
            </ul>
          </>
        ) : null}
      </div>
    );
  }

  function renderInvites() {
    return (
      <div>
        <form
          className="app-card p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void createInvite();
          }}
        >
          <h2 className="app-h2">New invite code</h2>
          <p className="app-muted mt-1 text-[13px] leading-relaxed">
            Codes expire. Anyone with a code can request to join, but a coach still
            approves each person and their role. A code does not reveal the team until
            you approve.
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <div className="min-w-[160px] flex-1">
              <label htmlFor="invite-hours" className="text-[13px] font-medium">
                Expires after
              </label>
              <select
                id="invite-hours"
                className="app-field mt-1.5"
                value={inviteHours}
                onChange={(event) => setInviteHours(Number(event.target.value))}
              >
                <option value={1}>1 hour</option>
                <option value={6}>6 hours</option>
                <option value={24}>24 hours</option>
                <option value={72}>3 days</option>
                <option value={168}>7 days</option>
              </select>
            </div>
            <button
              type="submit"
              className="app-btn"
              disabled={busyKey === "invite-new"}
            >
              {busyKey === "invite-new" ? "Creating…" : "Create invite code"}
            </button>
          </div>
        </form>

        <h2 className="app-h2 mt-6">Invite codes</h2>
        {data.invites.length === 0 ? (
          <p className="app-muted mt-2 text-sm">No active invite codes.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.invites.map((invite) => (
              <li key={invite.id} className="app-panel flex flex-wrap items-center gap-3 p-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[17px] font-semibold tracking-[0.12em]">
                    {invite.code}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                    {invite.expired
                      ? "Expired"
                      : `Expires ${timeLabel(invite.expiresAt)} (${new Date(invite.expiresAt).toLocaleString()})`}
                  </p>
                </div>
                {invite.expired ? (
                  <span className="app-chip">Expired</span>
                ) : (
                  <button
                    type="button"
                    className="app-btn-quiet"
                    onClick={() => copyCode(invite.code)}
                  >
                    {copiedCode === invite.code ? "Copied" : "Copy"}
                  </button>
                )}
                <button
                  type="button"
                  className="app-btn-quiet"
                  disabled={busyKey === `revoke-${invite.id}`}
                  onClick={() => revokeInvite(invite.id)}
                >
                  {invite.expired ? "Remove" : "Revoke"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  function renderAlerts() {
    const items = data.notifications.items;
    return (
      <div className="space-y-4">
        <PushOptIn />
        <h2 className="app-h2">In-app alerts</h2>
        <p className="app-muted text-[13px] leading-relaxed">
          Alerts are sent for new announcements and for new, changed, or cancelled
          events. Pending or removed members don&apos;t get alerts.
        </p>
        {items.length === 0 ? (
          <p className="app-muted text-sm">No alerts yet.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item: TeamNotificationView) => (
              <li key={item.id} className="app-panel p-3.5">
                <p className="text-[14px] font-semibold">{item.title}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-[var(--muted)]">
                  {item.body}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[var(--muted)]">
                  {timeLabel(item.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7">
      <Link href="/teams" className="app-btn-quiet mb-4">
        ← All teams
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="app-eyebrow">Team</p>
          <h1 className="app-h1 mt-1 break-words">{data.team.name}</h1>
          <p className="app-muted mt-1 text-[13.5px]">
            {data.team.sport || "Team"} · You are {TEAM_ROLE_LABELS[data.me.role].toLowerCase()}
            {data.me.role === "athlete" ? ` · time zone ${data.me.timeZone}` : ""}
          </p>
        </div>
      </div>

      {needsAction > 0 ? (
        <div className="app-panel mt-4 flex flex-wrap items-center justify-between gap-3 p-3.5">
          <p className="text-[13.5px] font-medium">
            {needsAction === 1
              ? "1 person needs your approval."
              : `${needsAction} people need your approval.`}
          </p>
          <button type="button" className="app-btn" onClick={() => selectTab("members")}>
            Review
          </button>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Team sections"
        className="mt-5 flex flex-wrap gap-2"
      >
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`team-tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls="team-panel"
            aria-current={tab === item.key ? "true" : undefined}
            className="app-tab"
            onClick={() => selectTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3 text-[13.5px] font-medium text-[var(--ink)]"
        >
          {error}
        </p>
      ) : null}
      {flash ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3 text-[13.5px] text-[var(--ink)]"
        >
          {flash}
        </p>
      ) : null}

      <div
        id="team-panel"
        role="tabpanel"
        aria-labelledby={`team-tab-${tab}`}
        className="mt-4"
      >
        {tab === "chat" ? renderChannel("chat") : null}
        {tab === "announcements" ? renderChannel("announcements") : null}
        {tab === "events" ? renderEvents() : null}
        {tab === "members" ? renderMembers() : null}
        {tab === "invites" && data.me.isCoach ? renderInvites() : null}
        {tab === "alerts" ? renderAlerts() : null}
      </div>

      {reportTarget ? (
        <ReportDialog
          teamId={teamId}
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onReported={() => {
            setReportTarget(null);
            setFlash("Report sent to admins.");
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Report dialog                                                       */
/* ------------------------------------------------------------------ */

function ReportDialog({
  teamId,
  target,
  onClose,
  onReported,
}: {
  teamId: string;
  target: ReportTarget;
  onClose: () => void;
  onReported: () => void;
}) {
  const [reason, setReason] = useState<string>("harassment");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/teams/${teamId}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: target.kind,
          targetId: target.id,
          reason,
          note,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not send the report.");
        return;
      }
      onReported();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="app-modal fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Report ${target.label}`}
        className="app-modal-panel pop-in w-full max-w-[400px] rounded-2xl bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[var(--shadow-pop)]"
      >
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          Report {target.label}
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Reports go to the Scout admin queue. Nothing is removed automatically.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="report-reason" className="text-[13px] font-medium">
              Reason
            </label>
            <select
              id="report-reason"
              className="app-field mt-1.5"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            >
              {Object.entries(REPORT_REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="report-note" className="text-[13px] font-medium">
              Note for the admin (optional)
            </label>
            <textarea
              id="report-note"
              className="app-field mt-1.5"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          {error ? (
            <p role="alert" className="text-[13px] text-[var(--ink)]">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="app-btn-quiet" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="app-btn" disabled={busy}>
              {busy ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pending page shown to a member who is waiting for approval          */
/* ------------------------------------------------------------------ */

export function TeamPendingNotice({ pending }: { pending: PendingTeamPage }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:px-6">
      <Link href="/teams" className="app-btn-quiet">
        ← All teams
      </Link>
      <div className="app-card mt-4 p-5 sm:p-6">
        <p className="app-eyebrow">Waiting for approval</p>
        <h1 className="app-h1 mt-1 break-words">{pending.teamName}</h1>
        <p className="app-muted mt-2 text-sm leading-relaxed">
          You asked to join as {TEAM_ROLE_LABELS[pending.requestedRole].toLowerCase()}.
          You can&apos;t see the team chat, calendar, or members until approval is
          complete.
        </p>
        <ul className="mt-5 space-y-3">
          <li className="app-panel flex items-center justify-between gap-3 p-3.5">
            <span className="text-[14px] font-medium">Coach approval</span>
            <span className="app-chip">
              {pending.coachApproved ? "Approved" : "Waiting"}
            </span>
          </li>
          {pending.requestedRole === "athlete" ? (
            <li className="app-panel flex items-center justify-between gap-3 p-3.5">
              <span className="text-[14px] font-medium">Linked parent approval</span>
              <span className="app-chip">
                {pending.parentApproved ? "Approved" : "Waiting"}
              </span>
            </li>
          ) : null}
        </ul>
        {pending.requestedRole === "athlete" ? (
          <p className="app-muted mt-4 text-[13px] leading-relaxed">
            Your parent needs their own Scout account, must join this team as a parent
            using an invite code, be approved by a coach, and then approve you.
          </p>
        ) : null}
      </div>
    </div>
  );
}
