import { randomBytes, randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { sendPushToUsers } from "@/lib/push";
import { isReportReason, REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import {
  ATHLETE_POST_END_HOUR,
  ATHLETE_POST_START_HOUR,
  EVENT_KINDS,
  formatHourLabel,
  isCoachRole,
  isEventKind,
  isTeamChannel,
  isTeamRole,
  TEAM_ROLES,
  type EventKind,
  type PendingRequest,
  type PendingTeamPage,
  type TeamChannel,
  type TeamEventView,
  type TeamInviteView,
  type TeamMemberView,
  type TeamMessageView,
  type TeamNotificationView,
  type TeamPendingView,
  type TeamReportView,
  type TeamRole,
  type TeamSummary,
  type TeamViewModel,
} from "@/lib/team-shared";

/**
 * Team messaging (test version): all business rules live here.
 *
 * Rules enforced here, never in the UI alone:
 *  - Every read/write needs an ACTIVE membership of that team. Active means:
 *    coach-approved, and if the role is athlete, also approved by a linked
 *    parent who is an approved parent member of the same team.
 *  - Only coaches create/edit/cancel events, post announcements, approve
 *    people and roles, remove messages and remove members.
 *  - Invite codes expire and can be revoked.
 *  - Athletes can post in team chat only between 8am and 8pm in the time zone
 *    saved on their membership when they joined (not a value the client sends
 *    with each message).
 *  - There are no direct-message endpoints for teams.
 *  - Block/mute/report are per team; reports go to the admin queue.
 */

export class TeamError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "TeamError";
    this.status = status;
  }
}

export type SessionLike = { id: string; email: string };

type TeamRow = {
  id: string;
  name: string;
  sport: string;
  createdBy: string;
  createdAt: string;
};

type MemberRow = {
  id: string;
  teamId: string;
  userId: string;
  role: TeamRole;
  status: "pending" | "approved" | "removed";
  parentEmail: string | null;
  parentUserId: string | null;
  parentApprovedAt: string | null;
  timeZone: string;
  approvedBy: string | null;
  approvedAt: string | null;
  removedBy: string | null;
  removedAt: string | null;
  createdAt: string;
  name: string;
  email: string;
  avatarUrl: string | null;
};

type TeamContext = {
  team: TeamRow;
  me: MemberRow;
  members: MemberRow[];
  isCoach: boolean;
  isHeadCoach: boolean;
};

type EventRow = TeamEventView & { createdBy: string };

const MEMBER_SELECT = `
  select
    m.id as id,
    m.team_id as teamId,
    m.user_id as userId,
    m.role as role,
    m.status as status,
    m.parent_email as parentEmail,
    m.parent_user_id as parentUserId,
    m.parent_approved_at as parentApprovedAt,
    m.time_zone as timeZone,
    m.approved_by as approvedBy,
    m.approved_at as approvedAt,
    m.removed_by as removedBy,
    m.removed_at as removedAt,
    m.created_at as createdAt,
    coalesce(nullif(trim(p.name), ''), substr(u.email, 1, instr(u.email, '@') - 1)) as name,
    u.email as email,
    p.avatar_url as avatarUrl
  from team_members m
  join users u on u.id = m.user_id
  left join profiles p on p.user_id = m.user_id
`;

function nowIso() {
  return new Date().toISOString();
}

function newId(prefix: string) {
  return `${prefix}_${randomUUID()}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isEmailLike(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/* ------------------------------------------------------------------ */
/* Time helpers                                                        */
/* ------------------------------------------------------------------ */

export function isValidTimeZone(timeZone: string) {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/** Hour (0-23) of `date` in the given IANA time zone. */
export function hourInTimeZone(timeZone: string, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === "hour")?.value);
    return Number.isFinite(hour) ? hour % 24 : 12;
  } catch {
    return 12;
  }
}

export function athleteMayPostNow(timeZone: string, date = new Date()) {
  const hour = hourInTimeZone(timeZone, date);
  return hour >= ATHLETE_POST_START_HOUR && hour < ATHLETE_POST_END_HOUR;
}

/* ------------------------------------------------------------------ */
/* Access rules                                                        */
/* ------------------------------------------------------------------ */

function getTeamRow(teamId: string): TeamRow | null {
  const row = getDb()
    .prepare(
      `select id, name, sport, created_by as createdBy, created_at as createdAt
       from teams where id = ?`,
    )
    .get(teamId) as TeamRow | undefined;
  return row ?? null;
}

function loadMembers(teamId: string): MemberRow[] {
  return getDb()
    .prepare(`${MEMBER_SELECT} where m.team_id = ? order by m.created_at asc, m.id asc`)
    .all(teamId) as MemberRow[];
}

/**
 * True when the athlete has a parent approval AND that parent is still an
 * approved parent member of the same team with the email the athlete listed.
 * Removing the parent therefore removes the athlete's access too.
 */
function parentLinkActive(athlete: MemberRow, members: MemberRow[]) {
  if (!athlete.parentEmail || !athlete.parentUserId || !athlete.parentApprovedAt) {
    return false;
  }
  const parent = members.find((m) => m.userId === athlete.parentUserId);
  return Boolean(
    parent &&
      parent.status === "approved" &&
      parent.role === "parent" &&
      parent.email.toLowerCase() === athlete.parentEmail.toLowerCase(),
  );
}

/** Pure access check over the team's membership list. */
export function isActiveMember(member: MemberRow | undefined, members: MemberRow[]) {
  if (!member || member.status !== "approved") return false;
  if (member.role !== "athlete") return true;
  return parentLinkActive(member, members);
}

/**
 * Loads the team and the caller's membership and throws unless the caller is
 * an active member. Every team API calls this first with the session user id.
 */
function getTeamContext(teamId: string, userId: string): TeamContext {
  const team = getTeamRow(teamId);
  if (!team) throw new TeamError("Team not found.", 404);

  const members = loadMembers(teamId);
  const me = members.find((m) => m.userId === userId);
  if (!me) throw new TeamError("You don't have access to this team.", 403);

  if (!isActiveMember(me, members)) {
    if (me.status === "removed") {
      throw new TeamError("You were removed from this team.", 403);
    }
    if (me.status === "pending") {
      throw new TeamError("Your membership is waiting for approval.", 403);
    }
    if (me.role === "athlete") {
      throw new TeamError(
        "A linked parent must approve your membership before you can access this team.",
        403,
      );
    }
    throw new TeamError("You don't have access to this team.", 403);
  }

  return {
    team,
    me,
    members,
    isCoach: isCoachRole(me.role),
    isHeadCoach: me.role === "head_coach",
  };
}

function requireCoach(ctx: TeamContext) {
  if (!ctx.isCoach) {
    throw new TeamError("Only coaches can do that.", 403);
  }
}

function requireHeadCoach(ctx: TeamContext, message = "Only the head coach can do that.") {
  if (!ctx.isHeadCoach) throw new TeamError(message, 403);
}

function activeMember(ctx: TeamContext, userId: string) {
  const member = ctx.members.find((m) => m.userId === userId);
  return isActiveMember(member, ctx.members) ? member! : null;
}

/* ------------------------------------------------------------------ */
/* Teams, memberships, invites                                         */
/* ------------------------------------------------------------------ */

export function createTeam(userId: string, input: unknown) {
  const body = asRecord(input);
  const name = cleanText(body.name, 60);
  const sport = cleanText(body.sport, 40);
  if (name.length < 2) throw new TeamError("Enter a team name (at least 2 characters).", 400);

  const teamId = newId("team");
  const now = nowIso();
  const database = getDb();
  database.transaction(() => {
    database
      .prepare(
        `insert into teams (id, name, sport, created_by, created_at)
         values (?, ?, ?, ?, ?)`,
      )
      .run(teamId, name, sport, userId, now);
    database
      .prepare(
        `insert into team_members
           (id, team_id, user_id, role, status, time_zone, approved_by, approved_at, created_at)
         values (?, ?, ?, 'head_coach', 'approved', 'UTC', ?, ?, ?)`,
      )
      .run(newId("tm"), teamId, userId, userId, now, now);
  })();

  return { id: teamId, name, sport, myRole: "head_coach" as TeamRole };
}

export function listTeamsForUser(userId: string): {
  teams: TeamSummary[];
  pending: PendingRequest[];
} {
  const database = getDb();
  const rows = database
    .prepare(
      `select m.id as membershipId, m.team_id as teamId, m.role as role, m.status as status,
              m.parent_user_id as parentUserId, m.parent_approved_at as parentApprovedAt,
              t.name as teamName, t.sport as teamSport
       from team_members m
       join teams t on t.id = m.team_id
       where m.user_id = ? and m.status != 'removed'
       order by m.created_at asc`,
    )
    .all(userId) as {
    membershipId: string;
    teamId: string;
    role: TeamRole;
    status: "pending" | "approved";
    parentUserId: string | null;
    parentApprovedAt: string | null;
    teamName: string;
    teamSport: string;
  }[];

  const teams: TeamSummary[] = [];
  const pending: PendingRequest[] = [];

  for (const row of rows) {
    const members = loadMembers(row.teamId);
    const membership = members.find((m) => m.id === row.membershipId);
    if (membership && isActiveMember(membership, members)) {
      const unread = (
        database
          .prepare(
            `select count(*) as count from team_notifications
             where user_id = ? and team_id = ? and read_at is null`,
          )
          .get(userId, row.teamId) as { count: number }
      ).count;
      teams.push({
        id: row.teamId,
        name: row.teamName,
        sport: row.teamSport,
        myRole: row.role,
        isCoach: isCoachRole(row.role),
        unread,
      });
    } else {
      const coachApproved = row.status === "approved";
      const parentApproved = Boolean(
        membership?.parentUserId && membership.parentApprovedAt && parentLinkActive(membership, members),
      );
      const waitingFor: ("coach" | "parent")[] = [];
      if (!coachApproved) waitingFor.push("coach");
      if (row.role === "athlete" && !parentApproved) waitingFor.push("parent");
      if (!waitingFor.length) waitingFor.push("coach");
      pending.push({
        teamId: row.teamId,
        teamName: row.teamName,
        requestedRole: row.role,
        coachApproved,
        parentApproved,
        waitingFor,
      });
    }
  }

  return { teams, pending };
}

/**
 * Minimal status for a waiting page. Returns null when the caller is already
 * active, removed or not a member (the page decides what to render then).
 */
export function getPendingTeamPage(teamId: string, userId: string): PendingTeamPage | null {
  const team = getTeamRow(teamId);
  if (!team) return null;
  const members = loadMembers(teamId);
  const me = members.find((m) => m.userId === userId);
  if (!me || me.status === "removed" || isActiveMember(me, members)) return null;

  const coachApproved = me.status === "approved";
  const parentApproved = Boolean(
    me.parentUserId && me.parentApprovedAt && parentLinkActive(me, members),
  );
  const waitingFor: ("coach" | "parent")[] = [];
  if (!coachApproved) waitingFor.push("coach");
  if (me.role === "athlete" && !parentApproved) waitingFor.push("parent");
  return {
    teamName: team.name,
    requestedRole: me.role,
    coachApproved,
    parentApproved,
    waitingFor,
  };
}

function generateInviteCode() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = randomBytes(4).toString("hex").toUpperCase();
    const exists = getDb()
      .prepare("select 1 as hit from team_invites where code = ?")
      .get(code);
    if (!exists) return code;
  }
  throw new TeamError("Could not create a code. Try again.", 500);
}

export function createInvite(teamId: string, actorId: string, input: unknown) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);

  const body = asRecord(input);
  let hours = 24;
  if (body.expiresInHours !== undefined) {
    const parsed = Number(body.expiresInHours);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 168) {
      throw new TeamError("Expiry must be between 1 and 168 hours.", 400);
    }
    hours = Math.round(parsed);
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + hours * 3600 * 1000).toISOString();
  const id = newId("invite");
  const code = generateInviteCode();

  getDb()
    .prepare(
      `insert into team_invites (id, team_id, code, created_by, expires_at, created_at)
       values (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, teamId, code, actorId, expiresAt, now.toISOString());

  return { id, code, expiresAt, createdAt: now.toISOString(), expired: false };
}

function listInviteRows(teamId: string): TeamInviteView[] {
  const now = nowIso();
  const rows = getDb()
    .prepare(
      `select id, code, expires_at as expiresAt, created_at as createdAt
       from team_invites
       where team_id = ? and revoked_at is null
       order by created_at desc
       limit 30`,
    )
    .all(teamId) as { id: string; code: string; expiresAt: string; createdAt: string }[];
  return rows.map((row) => ({ ...row, expired: row.expiresAt <= now }));
}

export function listInvites(teamId: string, actorId: string) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);
  return listInviteRows(teamId);
}

export function revokeInvite(teamId: string, actorId: string, inviteId: string) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);
  const result = getDb()
    .prepare(
      `update team_invites set revoked_at = ?
       where id = ? and team_id = ? and revoked_at is null`,
    )
    .run(nowIso(), inviteId, teamId);
  if (result.changes === 0) throw new TeamError("Invite not found.", 404);
  return { ok: true };
}

export function joinTeam(
  user: SessionLike,
  input: unknown,
): { teamId: string; teamName: string; status: "pending" } {
  const body = asRecord(input);
  const code = cleanText(body.code, 32).toUpperCase();
  if (!code) throw new TeamError("Enter an invite code.", 400);

  const role = body.requestedRole;
  if (!isTeamRole(role)) throw new TeamError("Choose a role.", 400);

  let parentEmail: string | null = null;
  if (role === "athlete") {
    const email = cleanText(body.parentEmail, 254).toLowerCase();
    if (!isEmailLike(email)) {
      throw new TeamError(
        "Athletes need a linked parent. Enter your parent's email.",
        400,
      );
    }
    if (email === user.email.toLowerCase()) {
      throw new TeamError("Enter your parent's email, not your own.", 400);
    }
    parentEmail = email;
  }

  const timeZone = body.timeZone === undefined ? "UTC" : String(body.timeZone).trim();
  if (!isValidTimeZone(timeZone)) {
    throw new TeamError("Choose a valid time zone.", 400);
  }

  const database = getDb();
  const invite = database
    .prepare(
      `select id, team_id as teamId, revoked_at as revokedAt, expires_at as expiresAt
       from team_invites where code = ?`,
    )
    .get(code) as
    | { id: string; teamId: string; revokedAt: string | null; expiresAt: string }
    | undefined;

  if (!invite) throw new TeamError("That invite code isn't valid.", 404);
  if (invite.revokedAt || invite.expiresAt <= nowIso()) {
    throw new TeamError("This invite code has expired. Ask a coach for a new one.", 410);
  }

  const team = getTeamRow(invite.teamId);
  if (!team) throw new TeamError("That invite code isn't valid.", 404);

  const members = loadMembers(team.id);
  const existing = members.find((m) => m.userId === user.id);
  if (existing) {
    if (existing.status === "removed") {
      throw new TeamError("Ask a coach to add you back to this team.", 403);
    }
    if (existing.status === "pending") {
      throw new TeamError("Your request is already waiting for approval.", 409);
    }
    if (isActiveMember(existing, members)) {
      throw new TeamError("You're already on this team.", 409);
    }
    throw new TeamError(
      "Your membership is waiting for a linked parent to approve.",
      409,
    );
  }

  database
    .prepare(
      `insert into team_members
         (id, team_id, user_id, role, status, parent_email, time_zone, created_at)
       values (?, ?, ?, ?, 'pending', ?, ?, ?)`,
    )
    .run(
      newId("tm"),
      team.id,
      user.id,
      role,
      parentEmail,
      timeZone,
      nowIso(),
    );

  return { teamId: team.id, teamName: team.name, status: "pending" };
}

function requirePendingTarget(ctx: TeamContext, memberId: string) {
  const target = ctx.members.find((m) => m.id === memberId);
  if (!target) throw new TeamError("Member not found.", 404);
  return target;
}

/** Coach approves a waiting person and chooses their role. */
export function approveMember(
  teamId: string,
  actorId: string,
  memberId: string,
  input: unknown,
) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);
  const target = requirePendingTarget(ctx, memberId);
  const body = asRecord(input);
  const role = body.role;
  if (!isTeamRole(role)) throw new TeamError("Choose a valid role.", 400);
  if (target.status !== "pending") {
    throw new TeamError("That person is not waiting for approval.", 409);
  }
  if (role === "head_coach" && !ctx.isHeadCoach) {
    throw new TeamError("Only the head coach can approve a head coach.", 403);
  }

  const now = nowIso();
  getDb()
    .prepare(
      `update team_members
       set role = ?, status = 'approved', approved_by = ?, approved_at = ?,
           parent_email = case when ? = 'athlete' then parent_email else null end,
           parent_user_id = case when ? = 'athlete' then parent_user_id else null end,
           parent_approved_at = case when ? = 'athlete' then parent_approved_at else null end
       where id = ? and team_id = ? and status = 'pending'`,
    )
    .run(role, actorId, now, role, role, role, target.id, teamId);

  return { ok: true, id: target.id, role };
}

/** Coach changes the role of an already approved member. */
export function changeMemberRole(
  teamId: string,
  actorId: string,
  memberId: string,
  input: unknown,
) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);
  const target = requirePendingTarget(ctx, memberId);
  const body = asRecord(input);
  const role = body.role;
  if (!isTeamRole(role)) throw new TeamError("Choose a valid role.", 400);
  if (target.status !== "approved") {
    throw new TeamError("Approve this person first.", 409);
  }
  if (target.userId === actorId) {
    throw new TeamError("You can't change your own role.", 409);
  }
  if (target.role === role) return { ok: true, id: target.id, role };

  if ((target.role === "head_coach" || role === "head_coach") && !ctx.isHeadCoach) {
    throw new TeamError("Only the head coach can change a head coach role.", 403);
  }
  if (target.role === "head_coach") {
    const otherHeads = ctx.members.filter(
      (m) =>
        m.userId !== target.userId &&
        m.role === "head_coach" &&
        isActiveMember(m, ctx.members),
    );
    if (!otherHeads.length) {
      throw new TeamError("A team needs at least one head coach.", 409);
    }
  }

  getDb()
    .prepare(
      `update team_members
       set role = ?,
           parent_email = case when ? = 'athlete' then parent_email else null end,
           parent_user_id = case when ? = 'athlete' then parent_user_id else null end,
           parent_approved_at = case when ? = 'athlete' then parent_approved_at else null end
       where id = ? and team_id = ?`,
    )
    .run(role, role, role, role, target.id, teamId);

  return { ok: true, id: target.id, role };
}

/**
 * A linked parent approves (or revokes approval for) an athlete.
 * The parent must be an approved parent member of this team and their account
 * email must match the parent email the athlete listed when joining.
 */
export function setParentApproval(
  teamId: string,
  actorId: string,
  memberId: string,
  input: unknown,
) {
  const ctx = getTeamContext(teamId, actorId);
  if (ctx.me.role !== "parent") {
    throw new TeamError("Only a linked parent can approve an athlete.", 403);
  }
  const target = requirePendingTarget(ctx, memberId);
  if (target.role !== "athlete" || target.status === "removed") {
    throw new TeamError("Athlete not found.", 404);
  }
  if (
    !target.parentEmail ||
    target.parentEmail.toLowerCase() !== ctx.me.email.toLowerCase()
  ) {
    throw new TeamError(
      "You can only approve an athlete who listed your email as their parent.",
      403,
    );
  }

  const body = asRecord(input);
  const approve = body.approve === true;
  const now = nowIso();
  getDb()
    .prepare(
      `update team_members
       set parent_user_id = ?, parent_approved_at = ?
       where id = ? and team_id = ? and role = 'athlete'`,
    )
    .run(approve ? actorId : null, approve ? now : null, target.id, teamId);

  return { ok: true, id: target.id, approved: approve };
}

export function removeMember(teamId: string, actorId: string, memberId: string) {
  const ctx = getTeamContext(teamId, actorId);
  requireCoach(ctx);
  const target = requirePendingTarget(ctx, memberId);
  if (target.userId === actorId) {
    throw new TeamError("You can't remove yourself.", 409);
  }
  if (target.status === "removed") {
    throw new TeamError("That person was already removed.", 409);
  }
  if (isCoachRole(target.role)) {
    requireHeadCoach(ctx, "Only the head coach can remove a coach.");
  }
  if (target.role === "head_coach") {
    const otherHeads = ctx.members.filter(
      (m) =>
        m.userId !== target.userId &&
        m.role === "head_coach" &&
        isActiveMember(m, ctx.members),
    );
    if (!otherHeads.length) {
      throw new TeamError("A team needs at least one head coach.", 409);
    }
  }

  const now = nowIso();
  getDb()
    .prepare(
      `update team_members
       set status = 'removed', removed_by = ?, removed_at = ?
       where id = ? and team_id = ?`,
    )
    .run(actorId, now, target.id, teamId);

  return { ok: true, id: target.id };
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

function hiddenAuthors(teamId: string, viewerId: string) {
  const rows = getDb()
    .prepare(
      `select blocker_id as blockerId, blocked_id as blockedId
       from team_blocks where team_id = ? and (blocker_id = ? or blocked_id = ?)`,
    )
    .all(teamId, viewerId, viewerId) as { blockerId: string; blockedId: string }[];
  const hidden = new Set<string>();
  for (const row of rows) {
    if (row.blockerId === viewerId) hidden.add(row.blockedId);
    else hidden.add(row.blockerId);
  }
  return hidden;
}

function buildMessages(ctx: TeamContext, channel: TeamChannel): TeamMessageView[] {
  const hidden = hiddenAuthors(ctx.team.id, ctx.me.userId);
  const rows = getDb()
    .prepare(
      `select m.id as id, m.channel as channel, m.author_id as authorId, m.body as body,
              m.created_at as createdAt, m.removed_at as removedAt,
              coalesce(nullif(trim(p.name), ''), substr(u.email, 1, instr(u.email, '@') - 1)) as authorName,
              p.avatar_url as authorAvatarUrl
       from team_messages m
       join users u on u.id = m.author_id
       left join profiles p on p.user_id = m.author_id
       where m.team_id = ? and m.channel = ?
       order by m.created_at desc, m.rowid desc
       limit 100`,
    )
    .all(ctx.team.id, channel) as {
    id: string;
    channel: TeamChannel;
    authorId: string;
    body: string;
    createdAt: string;
    removedAt: string | null;
    authorName: string;
    authorAvatarUrl: string | null;
  }[];

  return rows
    .reverse()
    .filter((row) => !hidden.has(row.authorId))
    .map((row) => {
      const removed = Boolean(row.removedAt);
      return {
        id: row.id,
        channel: row.channel,
        authorId: row.authorId,
        authorName: row.authorName,
        authorAvatarUrl: row.authorAvatarUrl,
        body: removed ? null : row.body,
        createdAt: row.createdAt,
        removed,
        canRemove: ctx.isCoach && !removed,
        mine: row.authorId === ctx.me.userId,
      };
    });
}

export function listMessages(teamId: string, userId: string, channel: string) {
  const ctx = getTeamContext(teamId, userId);
  if (!isTeamChannel(channel)) throw new TeamError("Unknown channel.", 400);
  return buildMessages(ctx, channel);
}

export async function postMessage(teamId: string, userId: string, input: unknown) {
  const ctx = getTeamContext(teamId, userId);
  const body = asRecord(input);
  const channel = body.channel;
  if (!isTeamChannel(channel)) throw new TeamError("Unknown channel.", 400);

  if (typeof body.body === "string" && body.body.trim().length > 2000) {
    throw new TeamError("Messages can be up to 2,000 characters.", 400);
  }
  const text = cleanText(body.body, 2000);
  if (!text) throw new TeamError("Write a message first.", 400);

  if (channel === "announcements") {
    requireCoach(ctx);
  } else if (ctx.me.role === "athlete") {
    if (!athleteMayPostNow(ctx.me.timeZone)) {
      const hour = hourInTimeZone(ctx.me.timeZone);
      throw new TeamError(
        `Athletes can post in team chat only between 8am and 8pm local time. It is ${formatHourLabel(hour)} for you now.`,
        403,
      );
    }
  }

  const message = {
    id: newId("tmsg"),
    teamId,
    channel,
    authorId: userId,
    body: text,
    createdAt: nowIso(),
  };

  getDb()
    .prepare(
      `insert into team_messages (id, team_id, channel, author_id, body, created_at)
       values (?, ?, ?, ?, ?, ?)`,
    )
    .run(message.id, teamId, channel, userId, text, message.createdAt);

  if (channel === "announcements") {
    const preview = text.length > 160 ? `${text.slice(0, 157)}...` : text;
    await notifyTeam(teamId, userId, {
      type: "announcement",
      entityId: message.id,
      title: `Announcement from ${ctx.me.name}`,
      body: preview,
    });
  }

  return {
    id: message.id,
    channel,
    authorId: userId,
    authorName: ctx.me.name,
    authorAvatarUrl: ctx.me.avatarUrl,
    body: text,
    createdAt: message.createdAt,
    removed: false,
    canRemove: false,
    mine: true,
  } satisfies TeamMessageView;
}

export function removeMessage(teamId: string, userId: string, messageId: string) {
  const ctx = getTeamContext(teamId, userId);
  requireCoach(ctx);
  const message = getDb()
    .prepare("select id from team_messages where id = ? and team_id = ?")
    .get(messageId, teamId) as { id: string } | undefined;
  if (!message) throw new TeamError("Message not found.", 404);

  getDb()
    .prepare(
      `update team_messages set removed_at = ?, removed_by = ?
       where id = ? and team_id = ? and removed_at is null`,
    )
    .run(nowIso(), userId, messageId, teamId);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Block, mute, reports                                                */
/* ------------------------------------------------------------------ */

export function setBlock(
  teamId: string,
  userId: string,
  input: unknown,
): { ok: true; blocked: boolean } {
  const ctx = getTeamContext(teamId, userId);
  const body = asRecord(input);
  const targetUserId = cleanText(body.userId, 80);
  if (!targetUserId) throw new TeamError("Choose a member.", 400);
  if (targetUserId === userId) throw new TeamError("You can't block yourself.", 400);
  if (!activeMember(ctx, targetUserId)) throw new TeamError("Member not found.", 404);

  const blocked = body.blocked !== false;
  if (blocked) {
    getDb()
      .prepare(
        `insert or ignore into team_blocks (team_id, blocker_id, blocked_id, created_at)
         values (?, ?, ?, ?)`,
      )
      .run(teamId, userId, targetUserId, nowIso());
  } else {
    getDb()
      .prepare(
        "delete from team_blocks where team_id = ? and blocker_id = ? and blocked_id = ?",
      )
      .run(teamId, userId, targetUserId);
  }
  return { ok: true, blocked };
}

export function setMute(
  teamId: string,
  userId: string,
  input: unknown,
): { ok: true; muted: boolean } {
  const ctx = getTeamContext(teamId, userId);
  const body = asRecord(input);
  const targetUserId = cleanText(body.userId, 80);
  if (!targetUserId) throw new TeamError("Choose a member.", 400);
  if (targetUserId === userId) throw new TeamError("You can't mute yourself.", 400);
  if (!activeMember(ctx, targetUserId)) throw new TeamError("Member not found.", 404);

  const muted = body.muted !== false;
  if (muted) {
    getDb()
      .prepare(
        `insert or ignore into team_mutes (team_id, user_id, muted_user_id, created_at)
         values (?, ?, ?, ?)`,
      )
      .run(teamId, userId, targetUserId, nowIso());
  } else {
    getDb()
      .prepare(
        "delete from team_mutes where team_id = ? and user_id = ? and muted_user_id = ?",
      )
      .run(teamId, userId, targetUserId);
  }
  return { ok: true, muted };
}

export function createTeamReport(teamId: string, userId: string, input: unknown) {
  const ctx = getTeamContext(teamId, userId);
  const body = asRecord(input);
  const reason = body.reason;
  if (!isReportReason(reason)) {
    throw new TeamError(`Choose a reason: ${Object.keys(REPORT_REASONS).join(", ")}.`, 400);
  }

  const targetKind = body.targetKind;
  if (targetKind !== "message" && targetKind !== "member") {
    throw new TeamError("targetKind must be message or member.", 400);
  }
  const targetId = cleanText(body.targetId, 80);
  if (!targetId) throw new TeamError("Choose what to report.", 400);

  let targetUserId: string | null = null;
  if (targetKind === "message") {
    const message = getDb()
      .prepare(
        "select author_id as authorId from team_messages where id = ? and team_id = ?",
      )
      .get(targetId, teamId) as { authorId: string } | undefined;
    if (!message) throw new TeamError("Message not found.", 404);
    targetUserId = message.authorId;
  } else {
    const target = activeMember(ctx, targetId);
    if (!target) throw new TeamError("Member not found.", 404);
    if (target.userId === userId) {
      throw new TeamError("You can't report yourself.", 400);
    }
    targetUserId = target.userId;
  }

  const database = getDb();
  const duplicate = database
    .prepare(
      `select id from team_reports
       where team_id = ? and reporter_id = ? and target_kind = ? and target_id = ?
         and status = 'open'`,
    )
    .get(teamId, userId, targetKind, targetId) as { id: string } | undefined;
  if (duplicate) {
    throw new TeamError("You already reported this. An admin will review it.", 409);
  }

  const note = cleanText(body.note, 500) || null;
  const id = newId("treport");
  database
    .prepare(
      `insert into team_reports
         (id, team_id, reporter_id, target_user_id, target_kind, target_id, reason, note, status, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
    )
    .run(id, teamId, userId, targetUserId, targetKind, targetId, reason, note, nowIso());

  return { ok: true, id };
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function validDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseEventInput(input: unknown) {
  const body = asRecord(input);
  const title = cleanText(body.title, 80);
  const kind = body.kind;
  const date = cleanText(body.date, 10);
  const time = cleanText(body.time, 5);
  const timeZone = cleanText(body.timeZone, 64);
  const location = cleanText(body.location, 120);
  const notes = cleanText(body.notes, 1000);

  if (title.length < 2) throw new TeamError("Enter an event title.", 400);
  if (!isEventKind(kind)) {
    throw new TeamError("Event type must be practice, game, or meeting.", 400);
  }
  if (!validDate(date)) throw new TeamError("Enter a valid date (YYYY-MM-DD).", 400);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new TeamError("Enter a valid time (HH:MM).", 400);
  }
  if (!isValidTimeZone(timeZone)) throw new TeamError("Choose a valid time zone.", 400);
  if (!location) throw new TeamError("Enter a location.", 400);

  return { title, kind: kind as EventKind, date, time, timeZone, location, notes };
}

function getEventRow(teamId: string, eventId: string): EventRow | null {
  const row = getDb()
    .prepare(
      `select id, title, kind, event_date as date, start_time as time,
              time_zone as timeZone, location, notes, status,
              created_by as createdBy, created_at as createdAt, updated_at as updatedAt
       from team_events where id = ? and team_id = ?`,
    )
    .get(eventId, teamId) as EventRow | undefined;
  return row ?? null;
}

function listEventRows(teamId: string): TeamEventView[] {
  return getDb()
    .prepare(
      `select id, title, kind, event_date as date, start_time as time,
              time_zone as timeZone, location, notes, status,
              created_by as createdBy, created_at as createdAt, updated_at as updatedAt
       from team_events where team_id = ?
       order by event_date asc, start_time asc, created_at asc`,
    )
    .all(teamId) as EventRow[];
}

function eventSummary(event: Pick<TeamEventView, "title" | "date" | "time" | "timeZone" | "location">) {
  return `${event.title} — ${event.date} at ${event.time} (${event.timeZone}), ${event.location}`;
}

export async function createEvent(teamId: string, userId: string, input: unknown) {
  const ctx = getTeamContext(teamId, userId);
  requireCoach(ctx);
  const values = parseEventInput(input);
  const now = nowIso();
  const id = newId("tevent");

  getDb()
    .prepare(
      `insert into team_events
         (id, team_id, title, kind, event_date, start_time, time_zone, location, notes,
          status, created_by, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
    )
    .run(
      id,
      teamId,
      values.title,
      values.kind,
      values.date,
      values.time,
      values.timeZone,
      values.location,
      values.notes,
      userId,
      now,
      now,
    );

  const event = getEventRow(teamId, id)!;
  await notifyTeam(teamId, userId, {
    type: "event_created",
    entityId: id,
    title: `New ${event.kind}: ${event.title}`,
    body: eventSummary(event),
  });
  return event;
}

export async function updateEvent(
  teamId: string,
  userId: string,
  eventId: string,
  input: unknown,
) {
  const ctx = getTeamContext(teamId, userId);
  requireCoach(ctx);
  const existing = getEventRow(teamId, eventId);
  if (!existing) throw new TeamError("Event not found.", 404);
  if (existing.status === "cancelled") {
    throw new TeamError("Cancelled events can't be edited.", 409);
  }
  const values = parseEventInput(input);
  const changed =
    values.title !== existing.title ||
    values.kind !== existing.kind ||
    values.date !== existing.date ||
    values.time !== existing.time ||
    values.timeZone !== existing.timeZone ||
    values.location !== existing.location ||
    values.notes !== existing.notes;
  if (!changed) return existing;

  getDb()
    .prepare(
      `update team_events
       set title = ?, kind = ?, event_date = ?, start_time = ?, time_zone = ?,
           location = ?, notes = ?, updated_at = ?
       where id = ? and team_id = ? and status = 'active'`,
    )
    .run(
      values.title,
      values.kind,
      values.date,
      values.time,
      values.timeZone,
      values.location,
      values.notes,
      nowIso(),
      eventId,
      teamId,
    );

  const event = getEventRow(teamId, eventId)!;
  await notifyTeam(teamId, userId, {
    type: "event_changed",
    entityId: eventId,
    title: `Changed ${event.kind}: ${event.title}`,
    body: eventSummary(event),
  });
  return event;
}

export async function cancelEvent(teamId: string, userId: string, eventId: string) {
  const ctx = getTeamContext(teamId, userId);
  requireCoach(ctx);
  const existing = getEventRow(teamId, eventId);
  if (!existing) throw new TeamError("Event not found.", 404);
  if (existing.status === "cancelled") return existing;

  const now = nowIso();
  getDb()
    .prepare(
      `update team_events
       set status = 'cancelled', cancelled_at = ?, cancelled_by = ?, updated_at = ?
       where id = ? and team_id = ? and status = 'active'`,
    )
    .run(now, userId, now, eventId, teamId);

  const event = getEventRow(teamId, eventId)!;
  await notifyTeam(teamId, userId, {
    type: "event_cancelled",
    entityId: eventId,
    title: `Cancelled: ${event.title}`,
    body: eventSummary(event),
  });
  return event;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

type NotifyInput = {
  type: TeamNotificationView["type"];
  entityId?: string | null;
  title: string;
  body: string;
};

/**
 * Records an in-app notification for every active member (except the actor,
 * anyone in a block pair with the actor, and anyone who muted the actor), then
 * sends a web push to those same people.
 */
async function notifyTeam(teamId: string, actorId: string, input: NotifyInput) {
  const database = getDb();
  const members = loadMembers(teamId);
  const active = members.filter((m) => m.userId !== actorId && isActiveMember(m, members));
  if (!active.length) return;

  const blockRows = database
    .prepare(
      `select blocker_id as blockerId, blocked_id as blockedId
       from team_blocks where team_id = ? and (blocker_id = ? or blocked_id = ?)`,
    )
    .all(teamId, actorId, actorId) as { blockerId: string; blockedId: string }[];
  const blockedWith = new Set<string>();
  for (const row of blockRows) {
    blockedWith.add(row.blockerId === actorId ? row.blockedId : row.blockerId);
  }

  const mutedBy = new Set(
    (
      database
        .prepare(
          "select user_id as userId from team_mutes where team_id = ? and muted_user_id = ?",
        )
        .all(teamId, actorId) as { userId: string }[]
    ).map((row) => row.userId),
  );

  const recipients = active.filter(
    (m) => !blockedWith.has(m.userId) && !mutedBy.has(m.userId),
  );
  if (!recipients.length) return;

  const now = nowIso();
  const insert = database.prepare(
    `insert into team_notifications
       (id, user_id, team_id, type, actor_id, entity_id, title, body, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  database.transaction(() => {
    for (const member of recipients) {
      insert.run(
        newId("tnote"),
        member.userId,
        teamId,
        input.type,
        actorId,
        input.entityId ?? null,
        input.title,
        input.body,
        now,
      );
    }
  })();

  try {
    await sendPushToUsers(
      recipients.map((m) => m.userId),
      {
        title: input.title,
        body: input.body,
        url: `/teams/${teamId}`,
        tag: `${input.type}-${input.entityId ?? "team"}`,
      },
    );
  } catch (error) {
    console.warn("[teams] push step failed:", (error as Error).message);
  }
}

export function listTeamNotifications(teamId: string, userId: string) {
  getTeamContext(teamId, userId);
  const rows = getDb()
    .prepare(
      `select id, type, title, body, team_id as teamId, entity_id as entityId,
              read_at as readAt, created_at as createdAt
       from team_notifications
       where team_id = ? and user_id = ?
       order by created_at desc, rowid desc
       limit 30`,
    )
    .all(teamId, userId) as TeamNotificationView[];
  const unread = rows.filter((row) => !row.readAt).length;
  return { items: rows, unread };
}

export function markTeamNotificationsRead(teamId: string, userId: string) {
  getTeamContext(teamId, userId);
  getDb()
    .prepare(
      `update team_notifications set read_at = ?
       where team_id = ? and user_id = ? and read_at is null`,
    )
    .run(nowIso(), teamId, userId);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Bundle for the team page                                            */
/* ------------------------------------------------------------------ */

function pendingViews(ctx: TeamContext): TeamPendingView[] {
  const views: TeamPendingView[] = [];
  const viewerEmail = ctx.me.email.toLowerCase();

  for (const m of ctx.members) {
    if (m.userId === ctx.me.userId || m.status === "removed") continue;
    const active = isActiveMember(m, ctx.members);

    if (ctx.isCoach) {
      if (m.status === "pending" || !active) {
        views.push({
          id: m.id,
          userId: m.userId,
          name: m.name,
          requestedRole: m.role,
          coachApproved: m.status === "approved",
          parentApproved: parentLinkActive(m, ctx.members),
          parentEmail: m.role === "athlete" ? m.parentEmail : null,
          canApproveAsParent: false,
          alreadyApprovedByMe: false,
        });
      }
      continue;
    }

    if (
      ctx.me.role === "parent" &&
      m.role === "athlete" &&
      m.parentEmail &&
      m.parentEmail.toLowerCase() === viewerEmail
    ) {
      const approvedByMe = m.parentUserId === ctx.me.userId && Boolean(m.parentApprovedAt);
      views.push({
        id: m.id,
        userId: m.userId,
        name: m.name,
        requestedRole: m.role,
        coachApproved: m.status === "approved",
        parentApproved: parentLinkActive(m, ctx.members),
        parentEmail: m.parentEmail,
        canApproveAsParent: true,
        alreadyApprovedByMe: approvedByMe,
      });
    }
  }
  return views;
}

export function getTeamBundle(teamId: string, userId: string): TeamViewModel {
  const ctx = getTeamContext(teamId, userId);
  const database = getDb();
  const hour = hourInTimeZone(ctx.me.timeZone);
  const canPostChat =
    ctx.me.role === "athlete" ? athleteMayPostNow(ctx.me.timeZone) : true;

  const members: TeamMemberView[] = ctx.members
    .filter((m) => isActiveMember(m, ctx.members))
    .map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.name,
      role: m.role,
      avatarUrl: m.avatarUrl,
      isCoach: isCoachRole(m.role),
      isMe: m.userId === ctx.me.userId,
      joinedAt: m.approvedAt ?? m.createdAt,
    }));

  const blockedUserIds = (
    database
      .prepare("select blocked_id as id from team_blocks where team_id = ? and blocker_id = ?")
      .all(teamId, userId) as { id: string }[]
  ).map((row) => row.id);
  const mutedUserIds = (
    database
      .prepare("select muted_user_id as id from team_mutes where team_id = ? and user_id = ?")
      .all(teamId, userId) as { id: string }[]
  ).map((row) => row.id);

  return {
    team: { id: ctx.team.id, name: ctx.team.name, sport: ctx.team.sport },
    me: {
      id: ctx.me.id,
      userId: ctx.me.userId,
      name: ctx.me.name,
      role: ctx.me.role,
      isCoach: ctx.isCoach,
      isHeadCoach: ctx.isHeadCoach,
      isParent: ctx.me.role === "parent",
      timeZone: ctx.me.timeZone,
      localHour: hour,
      canPostChat,
      athletePostingHours:
        ctx.me.role === "athlete"
          ? { start: ATHLETE_POST_START_HOUR, end: ATHLETE_POST_END_HOUR }
          : null,
    },
    members,
    pending: pendingViews(ctx),
    invites: ctx.isCoach ? listInviteRows(teamId) : [],
    events: listEventRows(teamId),
    messages: {
      chat: buildMessages(ctx, "chat"),
      announcements: buildMessages(ctx, "announcements"),
    },
    notifications: listTeamNotifications(teamId, userId),
    prefs: { blockedUserIds, mutedUserIds },
  };
}

/* ------------------------------------------------------------------ */
/* Admin reports                                                       */
/* ------------------------------------------------------------------ */

/**
 * Admin emails come from SCOUT_ADMIN_EMAILS. In local development only, when
 * that variable is unset, admin@scout.test is accepted so the test version can
 * be tried without extra setup. Production always needs the env variable.
 */
export function adminEmails() {
  const raw = (process.env.SCOUT_ADMIN_EMAILS ?? "").trim();
  if (raw) {
    return raw
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
  }
  return process.env.NODE_ENV === "production" ? [] : ["admin@scout.test"];
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  return adminEmails().includes(email.toLowerCase());
}

export function assertAdmin(user: SessionLike) {
  if (!isAdminEmail(user.email)) {
    throw new TeamError("Not authorized.", 403);
  }
}

const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
type ReportStatus = (typeof REPORT_STATUSES)[number];

export function listTeamReports(status?: string): TeamReportView[] {
  const database = getDb();
  const filter = REPORT_STATUSES.includes(status as ReportStatus)
    ? (status as ReportStatus)
    : null;

  const rows = database
    .prepare(
      `select r.id as id, r.team_id as teamId, t.name as teamName,
              r.reporter_id as reporterId,
              coalesce(nullif(trim(rp.name), ''), rp_user.email) as reporterName,
              rp_user.email as reporterEmail,
              r.target_user_id as targetUserId,
              coalesce(nullif(trim(tp.name), ''), tp_user.email) as targetName,
              tp_user.email as targetEmail,
              r.target_kind as targetKind, r.target_id as targetId,
              r.reason as reason, r.note as note, r.status as status,
              r.created_at as createdAt, r.resolved_at as resolvedAt,
              tm.body as messageBody, tm.channel as messageChannel,
              tm.created_at as messageCreatedAt, tm.removed_at as messageRemovedAt
       from team_reports r
       join teams t on t.id = r.team_id
       join users rp_user on rp_user.id = r.reporter_id
       left join profiles rp on rp.user_id = r.reporter_id
       left join users tp_user on tp_user.id = r.target_user_id
       left join profiles tp on tp.user_id = r.target_user_id
       left join team_messages tm
         on r.target_kind = 'message' and tm.id = r.target_id and tm.team_id = r.team_id
       ${filter ? "where r.status = ?" : ""}
       order by case when r.status = 'open' then 0 else 1 end, r.created_at desc
       limit 200`,
    )
    .all(...(filter ? [filter] : [])) as (Omit<
    TeamReportView,
    "reasonLabel" | "messageRemoved"
  > & { messageRemovedAt: string | null })[];

  return rows.map((row) => {
    const { messageRemovedAt, ...rest } = row;
    return {
      ...rest,
      reasonLabel: REPORT_REASONS[row.reason as ReportReason] ?? row.reason,
      messageRemoved: Boolean(messageRemovedAt),
    };
  });
}

export function setTeamReportStatus(adminId: string, reportId: string, input: unknown) {
  const body = asRecord(input);
  const status = body.status;
  if (!REPORT_STATUSES.includes(status as ReportStatus)) {
    throw new TeamError("Status must be open, resolved, or dismissed.", 400);
  }
  const now = status === "open" ? null : nowIso();
  const result = getDb()
    .prepare(
      `update team_reports
       set status = ?, resolved_at = ?, resolved_by = ?
       where id = ?`,
    )
    .run(status, now, now ? adminId : null, reportId);
  if (result.changes === 0) throw new TeamError("Report not found.", 404);
  return { ok: true, status };
}

/* Re-export for API routes that validate role lists. */
export { TEAM_ROLES, EVENT_KINDS };
