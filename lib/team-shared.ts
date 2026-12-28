/**
 * Team messaging constants and plain types shared by server and client code.
 * No database imports here: client components import this file directly.
 */

export const TEAM_ROLES = [
  "head_coach",
  "assistant_coach",
  "parent",
  "athlete",
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export const TEAM_ROLE_LABELS: Record<TeamRole, string> = {
  head_coach: "Head coach",
  assistant_coach: "Assistant coach",
  parent: "Parent",
  athlete: "Athlete",
};

export function isTeamRole(value: unknown): value is TeamRole {
  return typeof value === "string" && (TEAM_ROLES as readonly string[]).includes(value);
}

export function isCoachRole(role: TeamRole) {
  return role === "head_coach" || role === "assistant_coach";
}

export const TEAM_CHANNELS = ["chat", "announcements"] as const;
export type TeamChannel = (typeof TEAM_CHANNELS)[number];

export function isTeamChannel(value: unknown): value is TeamChannel {
  return value === "chat" || value === "announcements";
}

export const EVENT_KINDS = ["practice", "game", "meeting"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export function isEventKind(value: unknown): value is EventKind {
  return typeof value === "string" && (EVENT_KINDS as readonly string[]).includes(value);
}

export const ATHLETE_POST_START_HOUR = 8;
export const ATHLETE_POST_END_HOUR = 20;

export type TeamSummary = {
  id: string;
  name: string;
  sport: string;
  myRole: TeamRole;
  isCoach: boolean;
  unread: number;
};

export type PendingRequest = {
  teamId: string;
  teamName: string;
  requestedRole: TeamRole;
  coachApproved: boolean;
  parentApproved: boolean;
  waitingFor: ("coach" | "parent")[];
};

export type TeamMessageView = {
  id: string;
  channel: TeamChannel;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  body: string | null;
  createdAt: string;
  removed: boolean;
  canRemove: boolean;
  mine: boolean;
};

export type TeamEventView = {
  id: string;
  title: string;
  kind: EventKind;
  date: string;
  time: string;
  timeZone: string;
  location: string;
  notes: string;
  status: "active" | "cancelled";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type TeamNotificationView = {
  id: string;
  type: "announcement" | "event_created" | "event_changed" | "event_cancelled";
  title: string;
  body: string;
  teamId: string;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
};

export type TeamMemberView = {
  /** team_members.id */
  id: string;
  userId: string;
  name: string;
  role: TeamRole;
  avatarUrl: string | null;
  isCoach: boolean;
  isMe: boolean;
  joinedAt: string;
};

export type TeamPendingView = {
  /** team_members.id */
  id: string;
  userId: string;
  name: string;
  requestedRole: TeamRole;
  coachApproved: boolean;
  parentApproved: boolean;
  parentEmail: string | null;
  /** True when the signed-in viewer is the parent linked to this athlete. */
  canApproveAsParent: boolean;
  alreadyApprovedByMe: boolean;
};

export type TeamInviteView = {
  id: string;
  code: string;
  expiresAt: string;
  createdAt: string;
  expired: boolean;
};

export type TeamViewModel = {
  team: { id: string; name: string; sport: string };
  me: {
    id: string;
    userId: string;
    name: string;
    role: TeamRole;
    isCoach: boolean;
    isHeadCoach: boolean;
    isParent: boolean;
    timeZone: string;
    localHour: number;
    canPostChat: boolean;
    athletePostingHours: { start: number; end: number } | null;
  };
  members: TeamMemberView[];
  pending: TeamPendingView[];
  invites: TeamInviteView[];
  events: TeamEventView[];
  messages: { chat: TeamMessageView[]; announcements: TeamMessageView[] };
  notifications: { items: TeamNotificationView[]; unread: number };
  prefs: { blockedUserIds: string[]; mutedUserIds: string[] };
};

export type PendingTeamPage = {
  teamName: string;
  requestedRole: TeamRole;
  coachApproved: boolean;
  parentApproved: boolean;
  waitingFor: ("coach" | "parent")[];
};

export type TeamReportView = {
  id: string;
  teamId: string;
  teamName: string;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  targetUserId: string | null;
  targetName: string | null;
  targetEmail: string | null;
  targetKind: "message" | "member";
  targetId: string;
  reason: string;
  reasonLabel: string;
  note: string | null;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
  resolvedAt: string | null;
  messageBody: string | null;
  messageChannel: TeamChannel | null;
  messageCreatedAt: string | null;
  messageRemoved: boolean;
};

export function formatHourLabel(hour: number) {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized >= 12 ? "pm" : "am";
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}${suffix}`;
}

export function formatEventDate(date: string) {
  // "2026-12-28" -> "Mon, Dec 28, 2026" without depending on the viewer's zone.
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatEventTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;
  const suffix = hours >= 12 ? "pm" : "am";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${String(minutes).padStart(2, "0")}${suffix}`;
}
