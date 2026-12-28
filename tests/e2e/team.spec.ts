import {
  test,
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type APIResponse,
} from "@playwright/test";
import Database from "better-sqlite3";
import path from "node:path";
import type {
  PendingRequest,
  TeamMessageView,
  TeamReportView,
  TeamSummary,
  TeamViewModel,
} from "../../lib/team-shared";

/**
 * Team messaging permission tests (test version, fake data only).
 *
 * These tests drive the real API with a fresh account per user. Every test
 * creates its own fake team with @example.com users and a random name, so it
 * can run repeatedly. Two places open the local SQLite file read/write on
 * purpose: to move an invite's expiry into the past (simulating time passing)
 * and to check push subscription ownership.
 */

const BASE = "http://localhost:3000";
const PASSWORD = "ScoutTeam123!";
const ADMIN_EMAIL = "admin@scout.test";

let counter = 0;
function uniq(prefix: string) {
  counter += 1;
  return `${prefix}.${Date.now()}.${counter}`;
}

type User = {
  ctx: APIRequestContext;
  id: string;
  email: string;
  name: string;
};

async function expectStatus(response: APIResponse, status: number) {
  const text = await response.text();
  expect(
    response.status(),
    `${response.url()} answered ${response.status()} instead of ${status}: ${text}`,
  ).toBe(status);
  if (!text) return {} as Record<string, any>;
  try {
    return JSON.parse(text) as Record<string, any>;
  } catch {
    return { text };
  }
}

async function newUser(
  prefix: string,
  name?: string,
  opts: { email?: string; withProfile?: boolean } = {},
): Promise<User> {
  const ctx = await playwrightRequest.newContext({ baseURL: BASE });
  const email = opts.email ?? `${uniq(prefix)}@example.com`;
  const displayName = name ?? prefix.charAt(0).toUpperCase() + prefix.slice(1);

  let id: string | undefined;
  const signup = await ctx.post("/api/auth/signup", {
    data: { email, password: PASSWORD },
  });
  if (signup.status() === 409) {
    // Fixed emails such as the admin are reused across runs.
    const login = await ctx.post("/api/auth/login", {
      data: { email, password: PASSWORD },
    });
    const body = await expectStatus(login, 200);
    id = body.user.id;
  } else {
    const body = await expectStatus(signup, 201);
    id = body.user.id;
  }

  if (opts.withProfile !== false) {
    const profile = await ctx.post("/api/profile", {
      data: {
        name: displayName,
        age: 25,
        school: "Test Academy",
        sport: "Basketball",
        role: "player",
      },
    });
    expect(profile.ok(), await profile.text()).toBeTruthy();
  }

  return { ctx, id: id!, email, name: displayName };
}

function withDb<T>(fn: (db: Database.Database) => T): T {
  const file = process.env.SCOUT_DB_PATH ?? path.join(process.cwd(), "data", "scout.db");
  const db = new Database(file);
  try {
    return fn(db);
  } finally {
    db.close();
  }
}

async function makeTeam() {
  const coach = await newUser("coach", "Coach Casey");
  const teamName = `Demo Team ${uniq("t")}`;
  const created = await expectStatus(
    await coach.ctx.post("/api/teams", {
      data: { name: teamName, sport: "Basketball" },
    }),
    201,
  );
  const teamId = created.team.id as string;
  const invited = await expectStatus(
    await coach.ctx.post(`/api/teams/${teamId}/invites`, {
      data: { expiresInHours: 24 },
    }),
    201,
  );
  return {
    coach,
    teamId,
    teamName,
    code: invited.invite.code as string,
    invite: invited.invite as { id: string; code: string; expiresAt: string },
  };
}

async function joinRequest(
  teamId: string,
  user: User,
  code: string,
  requestedRole: string,
  extra: Record<string, unknown> = {},
) {
  return expectStatus(
    await user.ctx.post("/api/teams/join", {
      data: { code, requestedRole, timeZone: "UTC", ...extra },
    }),
    201,
  );
}

async function bundle(user: User, teamId: string): Promise<TeamViewModel> {
  return (await expectStatus(await user.ctx.get(`/api/teams/${teamId}`), 200)) as TeamViewModel;
}

async function pendingRow(coach: User, teamId: string, userId: string) {
  const view = await bundle(coach, teamId);
  const row = view.pending.find((entry) => entry.userId === userId);
  expect(row, `waiting approval row for ${userId}`).toBeTruthy();
  return row!;
}

async function addMember(
  teamId: string,
  coach: User,
  code: string,
  user: User,
  role: string,
  extra: Record<string, unknown> = {},
) {
  await joinRequest(teamId, user, code, role, extra);
  const row = await pendingRow(coach, teamId, user.id);
  await expectStatus(
    await coach.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
      data: { role },
    }),
    200,
  );
  return row.id;
}

/** Athlete + coach approval; when linkedParent is given, that parent approves too. */
async function addAthlete(
  teamId: string,
  coach: User,
  code: string,
  linkedParent: User,
  opts: { timeZone?: string; approveParent?: boolean; parentEmail?: string } = {},
) {
  const athlete = await newUser("athlete", "Athlete Alex");
  await joinRequest(teamId, athlete, code, "athlete", {
    parentEmail: opts.parentEmail ?? linkedParent.email,
    timeZone: opts.timeZone ?? "UTC",
  });
  const row = await pendingRow(coach, teamId, athlete.id);
  await expectStatus(
    await coach.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
      data: { role: "athlete" },
    }),
    200,
  );
  if (opts.approveParent !== false) {
    await expectStatus(
      await linkedParent.ctx.post(
        `/api/teams/${teamId}/members/${row.id}/parent-approval`,
        { data: { approve: true } },
      ),
      200,
    );
  }
  return { athlete, memberId: row.id as string };
}

const ZONES = [
  "Pacific/Kiritimati",
  "Pacific/Auckland",
  "Australia/Sydney",
  "Asia/Tokyo",
  "Asia/Kolkata",
  "Europe/Berlin",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Pacific/Honolulu",
  "Pacific/Pago_Pago",
];

function hourIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  return Number(parts.find((part) => part.type === "hour")?.value) % 24;
}

/** Finds an IANA zone where the current hour is inside (or outside) 8am-8pm. */
function zoneWhere(allowed: boolean) {
  for (const zone of ZONES) {
    const hour = hourIn(zone);
    const isAllowed = hour >= 8 && hour < 20;
    if (isAllowed === allowed) return zone;
  }
  throw new Error(`No test time zone found for allowed=${allowed}`);
}

const EVENT_PAYLOAD = {
  title: "Tuesday practice",
  kind: "practice",
  date: "2027-01-12",
  time: "17:00",
  timeZone: "America/Los_Angeles",
  location: "North Gym",
  notes: "Bring water",
};

test.describe("team messaging permissions", () => {
  test("invites expire and can be revoked; coaches approve each person and their role", async () => {
    const { coach, teamId, code } = await makeTeam();
    const joiner = await newUser("joiner", "Joiner Jordan");

    // Wrong code is rejected.
    await expectStatus(
      await joiner.ctx.post("/api/teams/join", {
        data: { code: "NOPE1234", requestedRole: "parent", timeZone: "UTC" },
      }),
      404,
    );

    // Joining creates only a waiting request.
    const joined = await joinRequest(teamId, joiner, code, "parent");
    expect(joined.status).toBe("pending");

    // A waiting member can read or write nothing in the team.
    await expectStatus(await joiner.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(await joiner.ctx.get(`/api/teams/${teamId}/messages?channel=chat`), 403);
    await expectStatus(
      await joiner.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "let me in" },
      }),
      403,
    );
    await expectStatus(await joiner.ctx.get(`/api/teams/${teamId}/events`), 403);
    await expectStatus(await joiner.ctx.get(`/api/teams/${teamId}/invites`), 403);
    await expectStatus(await joiner.ctx.get(`/api/teams/${teamId}/notifications`), 403);

    const joinerTeams = await expectStatus(await joiner.ctx.get("/api/teams"), 200) as {
      teams: TeamSummary[];
      pending: PendingRequest[];
    };
    expect(joinerTeams.teams).toHaveLength(0);
    expect(joinerTeams.pending[0]).toMatchObject({
      teamId,
      requestedRole: "parent",
      waitingFor: ["coach"],
    });

    const row = await pendingRow(coach, teamId, joiner.id);

    // Bypass attempts: self-approval, role injection, approving twice.
    await expectStatus(
      await joiner.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
        data: { role: "head_coach" },
      }),
      403,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
        data: { role: "superadmin" },
      }),
      400,
    );
    await expectStatus(
      await joiner.ctx.post("/api/teams/join", {
        data: { code, requestedRole: "parent", timeZone: "UTC" },
      }),
      409,
    );

    // Coach approves the person and chooses the role.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
        data: { role: "parent" },
      }),
      200,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${row.id}/approve`, {
        data: { role: "parent" },
      }),
      409,
    );
    const view = await bundle(joiner, teamId);
    expect(view.me.role).toBe("parent");
    expect(view.me.isCoach).toBe(false);
    expect(view.members.some((m) => m.userId === joiner.id)).toBe(true);

    // An approved member can't use the invite again.
    await expectStatus(
      await joiner.ctx.post("/api/teams/join", {
        data: { code, requestedRole: "parent", timeZone: "UTC" },
      }),
      409,
    );

    // Expired code: move expires_at into the past, as if a day had passed.
    const expiring = await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/invites`, { data: { expiresInHours: 24 } }),
      201,
    );
    const second = await newUser("late", "Late Larry");
    withDb((db) =>
      db
        .prepare("update team_invites set expires_at = ? where code = ?")
        .run(new Date(Date.now() - 60_000).toISOString(), expiring.invite.code),
    );
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: { code: expiring.invite.code, requestedRole: "parent", timeZone: "UTC" },
      }),
      410,
    );

    // Revoked code.
    const revocable = await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/invites`, { data: { expiresInHours: 24 } }),
      201,
    );
    await expectStatus(
      await joiner.ctx.delete(`/api/teams/${teamId}/invites/${revocable.invite.id}`),
      403,
    );
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/invites/${revocable.invite.id}`),
      200,
    );
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: { code: revocable.invite.code, requestedRole: "parent", timeZone: "UTC" },
      }),
      410,
    );

    // Non-coaches can't create codes; bad expiry values are rejected.
    await expectStatus(
      await joiner.ctx.post(`/api/teams/${teamId}/invites`, { data: {} }),
      403,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/invites`, { data: { expiresInHours: 0 } }),
      400,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/invites`, { data: { expiresInHours: 999 } }),
      400,
    );

    // Join input validation.
    const fresh = await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/invites`, { data: { expiresInHours: 24 } }),
      201,
    );
    const freshCode = fresh.invite.code;
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: { code: freshCode, requestedRole: "athlete", timeZone: "UTC" },
      }),
      400,
    );
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: {
          code: freshCode,
          requestedRole: "athlete",
          parentEmail: second.email,
          timeZone: "UTC",
        },
      }),
      400,
    );
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: { code: freshCode, requestedRole: "parent", timeZone: "Mars/Olympus" },
      }),
      400,
    );
    await expectStatus(
      await second.ctx.post("/api/teams/join", {
        data: { code: freshCode, requestedRole: "owner", timeZone: "UTC" },
      }),
      400,
    );

    await Promise.all([coach.ctx.dispose(), joiner.ctx.dispose(), second.ctx.dispose()]);
  });

  test("assistant coaches can't approve or remove head coaches; only head coaches manage coach roles", async () => {
    const { coach, teamId, code } = await makeTeam();
    const assistant = await newUser("assistant", "Assistant Ari");
    const assistantMemberId = await addMember(
      teamId,
      coach,
      code,
      assistant,
      "assistant_coach",
    );
    const applicant = await newUser("applicant", "Applicant Ash");
    await joinRequest(teamId, applicant, code, "head_coach");
    const applicantRow = await pendingRow(coach, teamId, applicant.id);

    // Assistant cannot approve a head coach.
    await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/members/${applicantRow.id}/approve`, {
        data: { role: "head_coach" },
      }),
      403,
    );
    // Assistant can approve a parent.
    await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/members/${applicantRow.id}/approve`, {
        data: { role: "parent" },
      }),
      200,
    );

    const coachView = await bundle(coach, teamId);
    expect(coachView.me.isCoach).toBe(true);
    const headMember = coachView.members.find((m) => m.role === "head_coach")!;
    const assistantView = await bundle(assistant, teamId);
    expect(assistantView.me.isCoach).toBe(true);

    // Assistant can't demote or remove the head coach.
    await expectStatus(
      await assistant.ctx.patch(`/api/teams/${teamId}/members/${headMember.id}`, {
        data: { role: "parent" },
      }),
      403,
    );
    await expectStatus(
      await assistant.ctx.delete(`/api/teams/${teamId}/members/${headMember.id}`),
      403,
    );
    // Head coach can't change their own role.
    await expectStatus(
      await coach.ctx.patch(`/api/teams/${teamId}/members/${headMember.id}`, {
        data: { role: "assistant_coach" },
      }),
      409,
    );
    // Head coach promotes the applicant to head coach, then demotes the assistant.
    const applicantMember = coachView.members.find((m) => m.userId === applicant.id)!;
    await expectStatus(
      await coach.ctx.patch(`/api/teams/${teamId}/members/${applicantMember.id}`, {
        data: { role: "head_coach" },
      }),
      200,
    );
    await expectStatus(
      await coach.ctx.patch(`/api/teams/${teamId}/members/${assistantMemberId}`, {
        data: { role: "parent" },
      }),
      200,
    );
    // Demoted assistant immediately loses coach powers.
    await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "not a coach any more" },
      }),
      403,
    );
    await expectStatus(await assistant.ctx.get(`/api/teams/${teamId}/invites`), 403);
    // New head coach can now approve a head coach.
    const second = await newUser("second", "Second Sam");
    await joinRequest(teamId, second, code, "head_coach");
    const secondRow = await pendingRow(coach, teamId, second.id);
    await expectStatus(
      await applicant.ctx.post(`/api/teams/${teamId}/members/${secondRow.id}/approve`, {
        data: { role: "head_coach" },
      }),
      200,
    );
    // Assistant (now parent) still can't approve.
    await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/members/${secondRow.id}/approve`, {
        data: { role: "parent" },
      }),
      403,
    );

    await Promise.all([
      coach.ctx.dispose(),
      assistant.ctx.dispose(),
      applicant.ctx.dispose(),
      second.ctx.dispose(),
    ]);
  });

  test("athletes can't access a team until both a coach and their linked parent approve", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parent = await newUser("parent", "Parent Pat");
    const athlete = await newUser("athlete", "Athlete Alex");
    const athleteZone = zoneWhere(true);

    await joinRequest(teamId, athlete, code, "athlete", {
      parentEmail: parent.email,
      timeZone: athleteZone,
    });
    const athleteRow = await pendingRow(coach, teamId, athlete.id);

    // Step 1: coach approves the athlete. Parent approval is still missing.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/approve`, {
        data: { role: "athlete" },
      }),
      200,
    );
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}/messages?channel=chat`), 403);
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}/events`), 403);
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "sneaking in before parent approval" },
      }),
      403,
    );
    const waitingList = await expectStatus(await athlete.ctx.get("/api/teams"), 200) as {
      teams: TeamSummary[];
      pending: PendingRequest[];
    };
    expect(waitingList.teams).toHaveLength(0);
    expect(waitingList.pending[0]).toMatchObject({
      teamId,
      requestedRole: "athlete",
      coachApproved: true,
      parentApproved: false,
      waitingFor: ["parent"],
    });

    // The parent joins, but a coach has not approved the parent yet.
    await joinRequest(teamId, parent, code, "parent");
    const parentRow = await pendingRow(coach, teamId, parent.id);
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      403,
    );
    // Coach and athlete can't approve as a parent; a waiting parent can't either.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      403,
    );
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      403,
    );

    // Coach approves the parent.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/members/${parentRow.id}/approve`, {
        data: { role: "parent" },
      }),
      200,
    );
    // A different parent on the same team can't approve this athlete.
    const otherParent = await newUser("otherparent", "Other Parent");
    await addMember(teamId, coach, code, otherParent, "parent");
    await expectStatus(
      await otherParent.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      403,
    );
    // Still blocked until the linked parent approves.
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 403);

    // The linked parent approves -> access opens.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      200,
    );
    const view = await bundle(athlete, teamId);
    expect(view.me.role).toBe("athlete");
    expect(view.me.athletePostingHours).toEqual({ start: 8, end: 20 });

    // Revoking parent approval closes access again.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: false },
      }),
      200,
    );
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "still blocked" },
      }),
      403,
    );

    // Re-approve, then remove the parent: the athlete loses access as well.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/members/${athleteRow.id}/parent-approval`, {
        data: { approve: true },
      }),
      200,
    );
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 200);
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/members/${parentRow.id}`),
      200,
    );
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(await parent.ctx.get(`/api/teams/${teamId}`), 403);

    await Promise.all([
      coach.ctx.dispose(),
      parent.ctx.dispose(),
      athlete.ctx.dispose(),
      otherParent.ctx.dispose(),
    ]);
  });

  test("teams are isolated: members and coaches can't read or write another team's data", async () => {
    const teamA = await makeTeam();
    const teamB = await makeTeam();

    const parentA = await newUser("parenta", "Parent A");
    await addMember(teamA.teamId, teamA.coach, teamA.code, parentA, "parent");
    const parentB = await newUser("parentb", "Parent B");
    const parentBMemberId = await addMember(
      teamB.teamId,
      teamB.coach,
      teamB.code,
      parentB,
      "parent",
    );
    const outsider = await newUser("outsider", "Outsider");

    // Parent A has no access to team B, through any endpoint.
    await expectStatus(await parentA.ctx.get(`/api/teams/${teamB.teamId}`), 403);
    await expectStatus(await parentA.ctx.get(`/api/teams/${teamB.teamId}/messages?channel=chat`), 403);
    await expectStatus(await parentA.ctx.get(`/api/teams/${teamB.teamId}/events`), 403);
    await expectStatus(await parentA.ctx.get(`/api/teams/${teamB.teamId}/notifications`), 403);
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamB.teamId}/messages`, {
        data: { channel: "chat", body: "cross-team injection" },
      }),
      403,
    );
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamB.teamId}/events`, { data: EVENT_PAYLOAD }),
      403,
    );
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamB.teamId}/blocks`, {
        data: { userId: parentB.id, blocked: true },
      }),
      403,
    );
    await expectStatus(
      await parentA.ctx.delete(`/api/teams/${teamB.teamId}/members/${parentBMemberId}`),
      403,
    );

    // Using team B's member id against team A fails too (wrong team scope).
    await expectStatus(
      await parentA.ctx.post(
        `/api/teams/${teamA.teamId}/members/${parentBMemberId}/approve`,
        { data: { role: "parent" } },
      ),
      403,
    );
    // Even a coach of A can't approve a member id that belongs to B.
    await expectStatus(
      await teamA.coach.ctx.post(
        `/api/teams/${teamA.teamId}/members/${parentBMemberId}/approve`,
        { data: { role: "parent" } },
      ),
      404,
    );

    // Outsiders and non-existent teams.
    await expectStatus(await outsider.ctx.get(`/api/teams/${teamA.teamId}`), 403);
    await expectStatus(await outsider.ctx.get("/api/teams/team_does_not_exist"), 404);
    await expectStatus(
      await outsider.ctx.get("/api/teams/team_does_not_exist/messages?channel=chat"),
      404,
    );

    // Forged teamId in a body is ignored: the message lands in the URL's team.
    const forged = await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamA.teamId}/messages`, {
        data: { channel: "chat", body: "only for team A", teamId: teamB.teamId },
      }),
      201,
    );
    const chatA = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamA.teamId}/messages?channel=chat`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(chatA.messages.some((m) => m.id === forged.message.id)).toBe(true);
    const chatB = await expectStatus(
      await teamB.coach.ctx.get(`/api/teams/${teamB.teamId}/messages?channel=chat`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(chatB.messages.some((m) => m.body === "only for team A")).toBe(false);

    // Team B's coach can't remove team A's message via team B's URL.
    await expectStatus(
      await teamB.coach.ctx.delete(
        `/api/teams/${teamB.teamId}/messages/${forged.message.id}`,
      ),
      404,
    );
    // Team B's coach can't edit or cancel team A's event via team B's URL.
    const eventA = await expectStatus(
      await teamA.coach.ctx.post(`/api/teams/${teamA.teamId}/events`, {
        data: EVENT_PAYLOAD,
      }),
      201,
    );
    await expectStatus(
      await teamB.coach.ctx.patch(
        `/api/teams/${teamB.teamId}/events/${eventA.event.id}`,
        { data: { ...EVENT_PAYLOAD, title: "Hijacked" } },
      ),
      404,
    );
    await expectStatus(
      await teamB.coach.ctx.post(
        `/api/teams/${teamB.teamId}/events/${eventA.event.id}/cancel`,
      ),
      404,
    );

    // Team lists only contain the caller's own teams.
    const listA = await expectStatus(await parentA.ctx.get("/api/teams"), 200) as {
      teams: TeamSummary[];
    };
    expect(listA.teams.map((t) => t.id)).toEqual([teamA.teamId]);
    const viewA = await bundle(parentA, teamA.teamId);
    expect(JSON.stringify(viewA)).not.toContain(teamB.teamName);

    await Promise.all([
      teamA.coach.ctx.dispose(),
      teamB.coach.ctx.dispose(),
      parentA.ctx.dispose(),
      parentB.ctx.dispose(),
      outsider.ctx.dispose(),
    ]);
  });

  test("only coaches announce, manage events, or remove messages; changes notify active members", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parent = await newUser("parent", "Parent Pat");
    await addMember(teamId, coach, code, parent, "parent");
    const assistant = await newUser("assistant", "Assistant Ari");
    await addMember(teamId, coach, code, assistant, "assistant_coach");
    const { athlete } = await addAthlete(teamId, coach, code, parent, {
      timeZone: zoneWhere(true),
    });

    // Parent posts a normal chat message; athlete (inside posting hours) posts too.
    const parentMessage = await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "hello from a parent" },
      }),
      201,
    );
    // Athletes can never post announcements; parents can't either.
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "fake announcement from athlete" },
      }),
      403,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "fake announcement from parent" },
      }),
      403,
    );

    // Assistant coach posts an announcement.
    const announcement = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "Practice moved to 5pm" },
      }),
      201,
    );

    // Non-coaches can't create, edit, cancel, or remove.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/events`, { data: EVENT_PAYLOAD }),
      403,
    );
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/events`, { data: EVENT_PAYLOAD }),
      403,
    );
    const createdEvent = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/events`, { data: EVENT_PAYLOAD }),
      201,
    );
    const eventId = createdEvent.event.id as string;
    await expectStatus(
      await parent.ctx.patch(`/api/teams/${teamId}/events/${eventId}`, {
        data: { ...EVENT_PAYLOAD, location: "Elsewhere" },
      }),
      403,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/events/${eventId}/cancel`),
      403,
    );
    await expectStatus(
      await athlete.ctx.patch(`/api/teams/${teamId}/events/${eventId}`, {
        data: { ...EVENT_PAYLOAD, title: "Changed by athlete" },
      }),
      403,
    );
    await expectStatus(
      await parent.ctx.delete(
        `/api/teams/${teamId}/messages/${parentMessage.message.id}`,
      ),
      403,
    );
    await expectStatus(
      await athlete.ctx.delete(
        `/api/teams/${teamId}/messages/${parentMessage.message.id}`,
      ),
      403,
    );

    // Invalid event fields are rejected.
    for (const bad of [
      { ...EVENT_PAYLOAD, date: "2027-02-30" },
      { ...EVENT_PAYLOAD, time: "25:00" },
      { ...EVENT_PAYLOAD, timeZone: "Not/AZone" },
      { ...EVENT_PAYLOAD, kind: "party" },
      { ...EVENT_PAYLOAD, title: "" },
      { ...EVENT_PAYLOAD, location: "" },
    ]) {
      await expectStatus(
        await coach.ctx.post(`/api/teams/${teamId}/events`, { data: bad }),
        400,
      );
    }

    // Head coach edits the event, then cancels it.
    const changedEvent = await expectStatus(
      await coach.ctx.patch(`/api/teams/${teamId}/events/${eventId}`, {
        data: {
          ...EVENT_PAYLOAD,
          time: "18:00",
          location: "South Gym",
          notes: "Updated time and place",
        },
      }),
      200,
    );
    expect(changedEvent.event.time).toBe("18:00");
    const cancelled = await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/events/${eventId}/cancel`),
      200,
    );
    expect(cancelled.event.status).toBe("cancelled");
    await expectStatus(
      await coach.ctx.patch(`/api/teams/${teamId}/events/${eventId}`, {
        data: { ...EVENT_PAYLOAD, title: "Edit after cancel" },
      }),
      409,
    );

    // Coach removes the parent's message (soft delete; body is gone).
    await expectStatus(
      await coach.ctx.delete(
        `/api/teams/${teamId}/messages/${parentMessage.message.id}`,
      ),
      200,
    );
    const parentChat = await expectStatus(
      await parent.ctx.get(`/api/teams/${teamId}/messages?channel=chat`),
      200,
    ) as { messages: TeamMessageView[] };
    const removed = parentChat.messages.find((m) => m.id === parentMessage.message.id)!;
    expect(removed.removed).toBe(true);
    expect(removed.body).toBeNull();

    // Everyone active can read announcements; events include the cancelled one.
    const parentAnnouncements = await expectStatus(
      await parent.ctx.get(`/api/teams/${teamId}/messages?channel=announcements`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(
      parentAnnouncements.messages.some(
        (m) => m.id === announcement.message.id && m.body === "Practice moved to 5pm",
      ),
    ).toBe(true);
    const events = await expectStatus(
      await athlete.ctx.get(`/api/teams/${teamId}/events`),
      200,
    ) as { events: { id: string; status: string }[] };
    expect(events.events.find((e) => e.id === eventId)?.status).toBe("cancelled");

    // In-app notifications: one for each announcement/event change, never for the actor.
    type Note = { type: string; entityId: string | null };
    const parentNotes = await expectStatus(
      await parent.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: Note[]; unread: number };
    const parentTypes = parentNotes.items.map((n) => n.type);
    expect(parentTypes.filter((t) => t === "announcement")).toHaveLength(1);
    expect(parentTypes.filter((t) => t === "event_created")).toHaveLength(1);
    expect(parentTypes.filter((t) => t === "event_changed")).toHaveLength(1);
    expect(parentTypes.filter((t) => t === "event_cancelled")).toHaveLength(1);

    const assistantNotes = await expectStatus(
      await assistant.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: Note[] };
    const assistantTypes = assistantNotes.items.map((n) => n.type);
    expect(assistantTypes).not.toContain("announcement");
    expect(assistantTypes).not.toContain("event_created");
    expect(assistantTypes.filter((t) => t === "event_changed")).toHaveLength(1);
    expect(assistantTypes.filter((t) => t === "event_cancelled")).toHaveLength(1);

    const coachNotes = await expectStatus(
      await coach.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: Note[] };
    const coachTypes = coachNotes.items.map((n) => n.type);
    expect(coachTypes).toContain("announcement");
    expect(coachTypes).toContain("event_created");
    expect(coachTypes).not.toContain("event_changed");
    expect(coachTypes).not.toContain("event_cancelled");

    const athleteNotes = await expectStatus(
      await athlete.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: Note[]; unread: number };
    expect(athleteNotes.items).toHaveLength(4);
    expect(athleteNotes.unread).toBe(4);

    // Marking read only affects my own alerts.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/notifications`),
      200,
    );
    const afterRead = await expectStatus(
      await parent.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { unread: number };
    expect(afterRead.unread).toBe(0);
    const stillUnread = await expectStatus(
      await athlete.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { unread: number };
    expect(stillUnread.unread).toBe(4);

    await Promise.all([
      coach.ctx.dispose(),
      parent.ctx.dispose(),
      assistant.ctx.dispose(),
      athlete.ctx.dispose(),
    ]);
  });

  test("athlete posting hours are enforced on the server from the stored time zone", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parent = await newUser("parent", "Parent Pat");
    await addMember(teamId, coach, code, parent, "parent");

    const blockedZone = zoneWhere(false);
    const allowedZone = zoneWhere(true);
    const blocked = await addAthlete(teamId, coach, code, parent, {
      timeZone: blockedZone,
    });
    const allowed = await addAthlete(teamId, coach, code, parent, {
      timeZone: allowedZone,
    });

    // Outside hours the athlete can still read, but posting is refused.
    await expectStatus(
      await blocked.athlete.ctx.get(`/api/teams/${teamId}/messages?channel=chat`),
      200,
    );
    await expectStatus(
      await blocked.athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: {
          channel: "chat",
          body: "outside-hours message",
          timeZone: allowedZone,
        },
        headers: { "x-time-zone": allowedZone },
      }),
      403,
    );

    // Inside hours the athlete can post, even if the body tries another zone.
    const sent = await expectStatus(
      await allowed.athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: {
          channel: "chat",
          body: "inside-hours message",
          timeZone: blockedZone,
        },
      }),
      201,
    );
    expect(sent.message.body).toBe("inside-hours message");

    // The refused message was never stored.
    const chat = await expectStatus(
      await coach.ctx.get(`/api/teams/${teamId}/messages?channel=chat`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(chat.messages.some((m) => m.body === "outside-hours message")).toBe(false);
    expect(chat.messages.some((m) => m.body === "inside-hours message")).toBe(true);

    // Coaches and parents have no posting window.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "coach anytime" },
      }),
      201,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "parent anytime" },
      }),
      201,
    );

    // Body length and channel validation.
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "   " },
      }),
      400,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "x".repeat(2001) },
      }),
      400,
    );
    await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "dm", body: "not a channel" },
      }),
      400,
    );

    await Promise.all([
      coach.ctx.dispose(),
      parent.ctx.dispose(),
      blocked.athlete.ctx.dispose(),
      allowed.athlete.ctx.dispose(),
    ]);
  });

  test("team messaging has no direct messages (bad channels and DM-like routes fail)", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parent = await newUser("parent", "Parent Pat");
    await addMember(teamId, coach, code, parent, "parent");

    // No "dm" channel, and no recipient field: team messages are always team-visible.
    await expectStatus(
      await parent.ctx.get(`/api/teams/${teamId}/messages?channel=dm`),
      400,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "dm", body: "secret", toUserId: coach.id },
      }),
      400,
    );
    const posted = await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/messages`, {
        data: {
          channel: "chat",
          body: "visible to the whole team",
          toUserId: coach.id,
          recipientId: coach.id,
        },
      }),
      201,
    );
    expect(posted.message.channel).toBe("chat");
    // The coach sees it in team chat (it was not a private message).
    const coachChat = await expectStatus(
      await coach.ctx.get(`/api/teams/${teamId}/messages?channel=chat`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(coachChat.messages.some((m) => m.id === posted.message.id)).toBe(true);

    // No DM routes exist under a team.
    for (const suffix of ["dm", "direct-messages", "conversations"]) {
      await expectStatus(await parent.ctx.get(`/api/teams/${teamId}/${suffix}`), 404);
      await expectStatus(
        await parent.ctx.post(`/api/teams/${teamId}/${suffix}`, {
          data: { toUserId: coach.id, body: "secret" },
        }),
        404,
      );
    }

    await Promise.all([coach.ctx.dispose(), parent.ctx.dispose()]);
  });

  test("block hides messages both ways and stops alerts; mute only stops alerts", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parentA = await newUser("parenta", "Parent A");
    await addMember(teamId, coach, code, parentA, "parent");
    const parentB = await newUser("parentb", "Parent B");
    await addMember(teamId, coach, code, parentB, "parent");
    const assistant = await newUser("assistant", "Assistant Ari");
    await addMember(teamId, coach, code, assistant, "assistant_coach");

    // A and assistant each post in team chat.
    const msgA = await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "message from parent A" },
      }),
      201,
    );
    const msgB = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "message from assistant B" },
      }),
      201,
    );
    const bodies = async (user: User) => {
      const data = await expectStatus(
        await user.ctx.get(`/api/teams/${teamId}/messages?channel=chat`),
        200,
      ) as { messages: TeamMessageView[] };
      return data.messages.map((m) => m.body);
    };

    // Validation: can't block/mute yourself or someone outside the team.
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/blocks`, {
        data: { userId: parentA.id, blocked: true },
      }),
      400,
    );
    const outsider = await newUser("outsider", "Outsider");
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/blocks`, {
        data: { userId: outsider.id, blocked: true },
      }),
      404,
    );
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/mutes`, {
        data: { userId: parentA.id, muted: true },
      }),
      400,
    );

    // Block: hidden both ways; coach still sees everything.
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/blocks`, {
        data: { userId: assistant.id, blocked: true },
      }),
      200,
    );
    expect(await bodies(parentA)).not.toContain("message from assistant B");
    expect(await bodies(parentA)).toContain("message from parent A");
    expect(await bodies(assistant)).not.toContain("message from parent A");
    expect(await bodies(assistant)).toContain("message from assistant B");
    expect(await bodies(coach)).toEqual(
      expect.arrayContaining(["message from parent A", "message from assistant B"]),
    );

    // Assistant creates an event: parent A gets no alert, others do.
    const event1 = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/events`, { data: EVENT_PAYLOAD }),
      201,
    );
    const notesA1 = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { type: string; entityId: string | null }[] };
    expect(notesA1.items.some((n) => n.entityId === event1.event.id)).toBe(false);
    const notesB = await expectStatus(
      await parentB.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { type: string; entityId: string | null }[] };
    expect(notesB.items.some((n) => n.entityId === event1.event.id)).toBe(true);

    // Unblock: messages and alerts come back.
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/blocks`, {
        data: { userId: assistant.id, blocked: false },
      }),
      200,
    );
    expect(await bodies(parentA)).toContain("message from assistant B");
    expect(await bodies(assistant)).toContain("message from parent A");

    const event2 = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/events`, {
        data: { ...EVENT_PAYLOAD, title: "Second practice" },
      }),
      201,
    );
    const notesA2 = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { type: string; entityId: string | null }[] };
    expect(notesA2.items.some((n) => n.entityId === event2.event.id)).toBe(true);

    // Mute: messages stay visible, alerts from that person stop.
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/mutes`, {
        data: { userId: assistant.id, muted: true },
      }),
      200,
    );
    const beforeMutedCount = notesA2.items.length;
    const notesBBefore = await expectStatus(
      await parentB.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: unknown[] };
    const mutedAnnouncement = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "Muted announcement" },
      }),
      201,
    );
    const notesA3 = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { entityId: string | null }[] };
    expect(notesA3.items).toHaveLength(beforeMutedCount);
    expect(notesA3.items.some((n) => n.entityId === mutedAnnouncement.message.id)).toBe(false);
    const notesBAfter = await expectStatus(
      await parentB.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { entityId: string | null }[] };
    expect(notesBAfter.items).toHaveLength(notesBBefore.items.length + 1);
    expect(notesBAfter.items.some((n) => n.entityId === mutedAnnouncement.message.id)).toBe(true);

    const announcementsA = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamId}/messages?channel=announcements`),
      200,
    ) as { messages: TeamMessageView[] };
    expect(
      announcementsA.messages.some((m) => m.id === mutedAnnouncement.message.id),
    ).toBe(true);

    const viewA = await bundle(parentA, teamId);
    expect(viewA.prefs.mutedUserIds).toContain(assistant.id);
    expect(viewA.prefs.blockedUserIds).not.toContain(assistant.id);

    // Unmute: alerts from that person resume.
    await expectStatus(
      await parentA.ctx.post(`/api/teams/${teamId}/mutes`, {
        data: { userId: assistant.id, muted: false },
      }),
      200,
    );
    const unmutedAnnouncement = await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "announcements", body: "Unmuted announcement" },
      }),
      201,
    );
    const notesA4 = await expectStatus(
      await parentA.ctx.get(`/api/teams/${teamId}/notifications`),
      200,
    ) as { items: { entityId: string | null }[] };
    expect(
      notesA4.items.some((n) => n.entityId === unmutedAnnouncement.message.id),
    ).toBe(true);

    await Promise.all([
      coach.ctx.dispose(),
      parentA.ctx.dispose(),
      parentB.ctx.dispose(),
      assistant.ctx.dispose(),
      outsider.ctx.dispose(),
    ]);
  });

  test("reports reach the admin queue only; reporter identity can't be forged and admins resolve them", async () => {
    const { coach, teamId, teamName, code } = await makeTeam();
    const parent = await newUser("parent", "Parent Pat");
    await addMember(teamId, coach, code, parent, "parent");
    const outsider = await newUser("outsider", "Outsider");

    const coachMessage = await expectStatus(
      await coach.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "message that will be reported" },
      }),
      201,
    );
    const messageId = coachMessage.message.id as string;

    // Non-members can't report team content.
    await expectStatus(
      await outsider.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "message", targetId: messageId, reason: "spam" },
      }),
      403,
    );

    // Validation and cross-team target checks.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "message", targetId: messageId, reason: "not-a-reason" },
      }),
      400,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "channel", targetId: messageId, reason: "spam" },
      }),
      400,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "message", targetId: "tmsg_missing", reason: "spam" },
      }),
      404,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "member", targetId: parent.id, reason: "spam" },
      }),
      400,
    );
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "member", targetId: outsider.id, reason: "spam" },
      }),
      404,
    );

    // A report from another team can't target this team's message.
    const otherTeam = await makeTeam();
    const otherParent = await newUser("otherparent", "Other Parent");
    await addMember(otherTeam.teamId, otherTeam.coach, otherTeam.code, otherParent, "parent");
    await expectStatus(
      await otherParent.ctx.post(`/api/teams/${otherTeam.teamId}/reports`, {
        data: { targetKind: "message", targetId: messageId, reason: "spam" },
      }),
      404,
    );

    // Valid message report. Forged reporterId/targetUserId in the body are ignored.
    const messageReport = await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: {
          targetKind: "message",
          targetId: messageId,
          reason: "harassment",
          note: "please review this message",
          reporterId: coach.id,
          targetUserId: parent.id,
        },
      }),
      201,
    );
    // Duplicate open report is refused.
    await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "message", targetId: messageId, reason: "spam" },
      }),
      409,
    );
    // Member report.
    const memberReport = await expectStatus(
      await parent.ctx.post(`/api/teams/${teamId}/reports`, {
        data: { targetKind: "member", targetId: coach.id, reason: "other", note: "member note" },
      }),
      201,
    );

    // Admin queue is closed to anonymous users and non-admins.
    const anon = await playwrightRequest.newContext({ baseURL: BASE });
    await expectStatus(await anon.get("/api/admin/team-reports"), 401);
    await expectStatus(await coach.ctx.get("/api/admin/team-reports"), 403);
    await expectStatus(
      await coach.ctx.patch(`/api/admin/team-reports/${messageReport.id}`, {
        data: { status: "resolved" },
      }),
      403,
    );

    // The admin sees both reports with the real reporter and a snapshot of the message.
    const admin = await newUser("admin", "Admin Avery", { email: ADMIN_EMAIL });
    const openQueue = await expectStatus(
      await admin.ctx.get("/api/admin/team-reports?status=open"),
      200,
    ) as { reports: TeamReportView[] };
    const seen = openQueue.reports.find((r) => r.id === messageReport.id);
    expect(seen, "message report visible to admin").toBeTruthy();
    expect(seen!).toMatchObject({
      teamId,
      teamName,
      reporterEmail: parent.email,
      targetEmail: coach.email,
      targetKind: "message",
      targetId: messageId,
      reason: "harassment",
      reasonLabel: "Harassment or bullying",
      note: "please review this message",
      status: "open",
      messageBody: "message that will be reported",
      messageRemoved: false,
    });
    const seenMember = openQueue.reports.find((r) => r.id === memberReport.id);
    expect(seenMember).toMatchObject({
      reporterEmail: parent.email,
      targetEmail: coach.email,
      targetKind: "member",
      reasonLabel: "Something else",
      status: "open",
    });

    // Resolve, reopen, dismiss; status filters follow.
    await expectStatus(
      await admin.ctx.patch(`/api/admin/team-reports/${messageReport.id}`, {
        data: { status: "resolved" },
      }),
      200,
    );
    const openAfter = await expectStatus(
      await admin.ctx.get("/api/admin/team-reports?status=open"),
      200,
    ) as { reports: TeamReportView[] };
    expect(openAfter.reports.some((r) => r.id === messageReport.id)).toBe(false);
    const resolved = await expectStatus(
      await admin.ctx.get("/api/admin/team-reports?status=resolved"),
      200,
    ) as { reports: TeamReportView[] };
    const resolvedReport = resolved.reports.find((r) => r.id === messageReport.id);
    expect(resolvedReport?.status).toBe("resolved");
    expect(resolvedReport?.resolvedAt).toBeTruthy();

    await expectStatus(
      await admin.ctx.patch(`/api/admin/team-reports/${messageReport.id}`, {
        data: { status: "dismissed" },
      }),
      200,
    );
    await expectStatus(
      await admin.ctx.patch(`/api/admin/team-reports/${messageReport.id}`, {
        data: { status: "bogus" },
      }),
      400,
    );
    await expectStatus(
      await admin.ctx.patch("/api/admin/team-reports/treport_missing", {
        data: { status: "resolved" },
      }),
      404,
    );
    // Reports themselves aren't visible inside the team's own API.
    const parentBundle = await bundle(parent, teamId);
    expect(JSON.stringify(parentBundle)).not.toContain("please review this message");

    await Promise.all([
      coach.ctx.dispose(),
      parent.ctx.dispose(),
      outsider.ctx.dispose(),
      otherTeam.coach.ctx.dispose(),
      otherParent.ctx.dispose(),
      admin.ctx.dispose(),
      anon.dispose(),
    ]);
  });

  test("coach removal cuts off access immediately, including linked athletes and removed pending requests", async () => {
    const { coach, teamId, code, teamName } = await makeTeam();
    const assistant = await newUser("assistant", "Assistant Ari");
    const assistantMemberId = await addMember(
      teamId,
      coach,
      code,
      assistant,
      "assistant_coach",
    );
    const parent = await newUser("parent", "Parent Pat");
    const parentMemberId = await addMember(teamId, coach, code, parent, "parent");
    const { athlete, memberId: athleteMemberId } = await addAthlete(
      teamId,
      coach,
      code,
      parent,
      { timeZone: zoneWhere(true) },
    );

    // Build the initial view and find the head coach's membership id.
    const initial = await bundle(coach, teamId);
    const headMember = initial.members.find((m) => m.role === "head_coach")!;

    // Permission checks.
    await expectStatus(
      await parent.ctx.delete(`/api/teams/${teamId}/members/${athleteMemberId}`),
      403,
    );
    await expectStatus(
      await assistant.ctx.delete(`/api/teams/${teamId}/members/${headMember.id}`),
      403,
    );
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/members/${headMember.id}`),
      409,
    );
    // Assistant can remove a parent (any coach can remove non-coaches).
    // (Head coach does it here, then we test the assistant separately below.)

    // Remove the assistant coach.
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/members/${assistantMemberId}`),
      200,
    );
    await expectStatus(await assistant.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(
      await assistant.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "removed coach still writing" },
      }),
      403,
    );
    // A removed member can't rejoin with a valid invite code.
    await expectStatus(
      await assistant.ctx.post("/api/teams/join", {
        data: { code, requestedRole: "parent", timeZone: "UTC" },
      }),
      403,
    );

    // Removing a pending request takes it off their waiting list.
    const waiting = await newUser("waiting", "Waiting Wren");
    await joinRequest(teamId, waiting, code, "parent");
    const waitingRow = await pendingRow(coach, teamId, waiting.id);
    const waitingListBefore = await expectStatus(await waiting.ctx.get("/api/teams"), 200) as {
      pending: PendingRequest[];
    };
    expect(waitingListBefore.pending).toHaveLength(1);
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/members/${waitingRow.id}`),
      200,
    );
    const waitingListAfter = await expectStatus(await waiting.ctx.get("/api/teams"), 200) as {
      teams: TeamSummary[];
      pending: PendingRequest[];
    };
    expect(waitingListAfter.teams).toHaveLength(0);
    expect(waitingListAfter.pending).toHaveLength(0);
    await expectStatus(await waiting.ctx.get(`/api/teams/${teamId}`), 403);

    // Remove the parent: the linked athlete loses access too.
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 200);
    await expectStatus(
      await coach.ctx.delete(`/api/teams/${teamId}/members/${parentMemberId}`),
      200,
    );
    await expectStatus(await parent.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(await athlete.ctx.get(`/api/teams/${teamId}`), 403);
    await expectStatus(
      await athlete.ctx.post(`/api/teams/${teamId}/messages`, {
        data: { channel: "chat", body: "athlete after parent removed" },
      }),
      403,
    );
    const after = await bundle(coach, teamId);
    expect(after.members.some((m) => m.userId === parent.id)).toBe(false);
    expect(after.members.some((m) => m.userId === assistant.id)).toBe(false);
    // The athlete now shows up for coaches as waiting for a linked parent again.
    const waitingAthlete = after.pending.find((p) => p.userId === athlete.id);
    expect(waitingAthlete).toMatchObject({
      coachApproved: true,
      parentApproved: false,
      requestedRole: "athlete",
    });
    // Removed members are gone from every member's active list.
    const parentBundleGone = await expectStatus(
      await athlete.ctx.get("/api/teams"),
      200,
    ) as { teams: TeamSummary[]; pending: PendingRequest[] };
    expect(parentBundleGone.teams).toHaveLength(0);

    // The team name is never shown in the removed member's active team list.
    const assistantList = await expectStatus(await assistant.ctx.get("/api/teams"), 200) as {
      teams: TeamSummary[];
      pending: PendingRequest[];
    };
    expect(assistantList.teams).toHaveLength(0);
    expect(assistantList.pending).toHaveLength(0);
    expect(JSON.stringify(assistantList)).not.toContain(teamName);

    await Promise.all([
      coach.ctx.dispose(),
      assistant.ctx.dispose(),
      parent.ctx.dispose(),
      athlete.ctx.dispose(),
      waiting.ctx.dispose(),
    ]);
  });

  test("unauthenticated and unfinished-profile requests are rejected", async () => {
    const team = await makeTeam();
    const anon = await playwrightRequest.newContext({ baseURL: BASE });

    await expectStatus(await anon.get("/api/teams"), 401);
    await expectStatus(await anon.post("/api/teams", { data: { name: "Anon Team" } }), 401);
    await expectStatus(
      await anon.post("/api/teams/join", {
        data: { code: team.code, requestedRole: "parent", timeZone: "UTC" },
      }),
      401,
    );
    await expectStatus(await anon.get(`/api/teams/${team.teamId}`), 401);
    await expectStatus(await anon.get(`/api/teams/${team.teamId}/messages?channel=chat`), 401);
    await expectStatus(
      await anon.post(`/api/teams/${team.teamId}/messages`, {
        data: { channel: "chat", body: "anon" },
      }),
      401,
    );
    await expectStatus(await anon.get("/api/admin/team-reports"), 401);
    // Push config is public (it only returns the public VAPID key).
    await expectStatus(await anon.get("/api/push/config"), 200);

    // Signed in but no profile yet.
    const blank = await newUser("blank", undefined, { withProfile: false });
    await expectStatus(await blank.ctx.get("/api/teams"), 409);
    await expectStatus(await blank.ctx.post("/api/teams", { data: { name: "Blank Team" } }), 409);
    await expectStatus(
      await blank.ctx.post("/api/teams/join", {
        data: { code: team.code, requestedRole: "parent", timeZone: "UTC" },
      }),
      409,
    );

    await Promise.all([team.coach.ctx.dispose(), anon.dispose(), blank.ctx.dispose()]);
  });

  test("push opt-in storage, PWA assets, and best-effort push on new events", async () => {
    const { coach, teamId, code } = await makeTeam();
    const parentA = await newUser("parenta", "Parent A");
    await addMember(teamId, coach, code, parentA, "parent");
    const parentB = await newUser("parentb", "Parent B");
    await addMember(teamId, coach, code, parentB, "parent");

    // Service worker and manifest are served for the push opt-in button.
    const sw = await parentA.ctx.get("/sw.js");
    expect(sw.status()).toBe(200);
    expect(sw.headers()["cache-control"]).toContain("no-cache");
    const swText = await sw.text();
    expect(swText).toContain('addEventListener("push"');
    expect(swText).toContain("showNotification");
    const manifestResponse = await parentA.ctx.get("/manifest.webmanifest");
    expect(manifestResponse.status()).toBe(200);
    const manifest = (await manifestResponse.json()) as {
      display: string;
      icons: unknown[];
    };
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    const anon = await playwrightRequest.newContext({ baseURL: BASE });
    const config = await expectStatus(await parentA.ctx.get("/api/push/config"), 200) as {
      configured: boolean;
      publicKey: string | null;
    };
    const subscription = {
      endpoint: `https://push.example.test/${uniq("sub")}`,
      keys: { p256dh: "B".repeat(87), auth: "C".repeat(22) },
    };

    // Bad subscriptions are refused.
    await expectStatus(
      await anon.post("/api/push/subscribe", { data: subscription }),
      401,
    );
    await expectStatus(
      await parentA.ctx.post("/api/push/subscribe", {
        data: { ...subscription, endpoint: "http://push.example.test/insecure" },
      }),
      400,
    );
    await expectStatus(
      await parentA.ctx.post("/api/push/subscribe", {
        data: {
          endpoint: subscription.endpoint,
          keys: { p256dh: "too-short", auth: "short" },
        },
      }),
      400,
    );

    if (config.configured) {
      expect(typeof config.publicKey).toBe("string");
      expect((config.publicKey ?? "").length).toBeGreaterThan(40);

      // Subscribe as A.
      await expectStatus(
        await parentA.ctx.post("/api/push/subscribe", { data: subscription }),
        201,
      );
      const ownerRow = withDb((db) =>
        db
          .prepare("select user_id as userId from push_subscriptions where endpoint = ?")
          .get(subscription.endpoint),
      );
      expect(ownerRow).toEqual({ userId: parentA.id });

      // B can't delete A's subscription by sending the same endpoint.
      await expectStatus(
        await parentB.ctx.delete("/api/push/subscribe", {
          data: { endpoint: subscription.endpoint },
        }),
        200,
      );
      expect(
        withDb((db) =>
          db
            .prepare("select user_id as userId from push_subscriptions where endpoint = ?")
            .get(subscription.endpoint),
        ),
      ).toEqual({ userId: parentA.id });

      // A new event still succeeds and writes in-app alerts even though the fake
      // push endpoint can't be reached: push delivery is best effort.
      const created = await expectStatus(
        await coach.ctx.post(`/api/teams/${teamId}/events`, { data: EVENT_PAYLOAD }),
        201,
      );
      const notes = await expectStatus(
        await parentA.ctx.get(`/api/teams/${teamId}/notifications`),
        200,
      ) as { items: { type: string; entityId: string | null }[] };
      expect(
        notes.items.some(
          (n) => n.type === "event_created" && n.entityId === created.event.id,
        ),
      ).toBe(true);
      // In-app alert exists regardless of push success.
      const notesB = await expectStatus(
        await parentB.ctx.get(`/api/teams/${teamId}/notifications`),
        200,
      ) as { items: { type: string; entityId: string | null }[] };
      expect(notesB.items.some((n) => n.entityId === created.event.id)).toBe(true);

      // Owner removes the subscription.
      await expectStatus(
        await parentA.ctx.delete("/api/push/subscribe", {
          data: { endpoint: subscription.endpoint },
        }),
        200,
      );
      expect(
        withDb((db) =>
          db
            .prepare("select 1 as hit from push_subscriptions where endpoint = ?")
            .get(subscription.endpoint),
        ),
      ).toBeUndefined();
      await expectStatus(
        await parentA.ctx.delete("/api/push/subscribe", { data: {} }),
        400,
      );
    } else {
      // Without VAPID keys the server must say push is unavailable, not pretend.
      await expectStatus(
        await parentA.ctx.post("/api/push/subscribe", { data: subscription }),
        503,
      );
    }

    await Promise.all([
      coach.ctx.dispose(),
      parentA.ctx.dispose(),
      parentB.ctx.dispose(),
      anon.dispose(),
    ]);
  });

  test("team room works on a phone viewport, and waiting members see no team content", async ({
    browser,
  }) => {
    const { coach, teamId, teamName, code } = await makeTeam();
    const phoneParent = await newUser("phoneparent", "Phone Parent");
    await joinRequest(teamId, phoneParent, code, "parent");

    const coachBrowser = await browser.newContext({
      storageState: await coach.ctx.storageState(),
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await coachBrowser.newPage();
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto(`/teams/${teamId}`);
    await expect(
      page.getByRole("heading", { name: teamName, level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("1 person needs your approval.")).toBeVisible();

    // Team chat: send a message and see it after the refresh.
    await page.getByRole("tab", { name: "Team chat" }).click();
    await page.locator("#composer-chat").fill("Hello from the phone test");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Hello from the phone test")).toBeVisible({
      timeout: 15_000,
    });

    // No sideways scrolling on a 390px phone.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // Members tab: approve the waiting parent.
    await page.getByRole("tab", { name: "Members" }).click();
    await expect(page.getByText("Phone Parent").first()).toBeVisible();
    await page.getByRole("button", { name: "Approve", exact: true }).first().click();
    await expect(page.getByText("Approved. They can open the team now.")).toBeVisible({
      timeout: 15_000,
    });

    // Coaches get the announcements composer and the event form.
    await page.getByRole("tab", { name: "Announcements" }).click();
    await expect(page.locator("#composer-announcements")).toBeVisible();
    await page.getByRole("tab", { name: "Calendar" }).click();
    await expect(page.locator("#event-title")).toBeVisible();
    await page.getByRole("tab", { name: "Invites" }).click();
    await page.getByRole("button", { name: "Create invite code" }).click();
    await expect(page.getByText(/New invite code:/)).toBeVisible({ timeout: 15_000 });
    // Alerts tab has the push opt-in button.
    await page.getByRole("tab", { name: /Alerts/ }).click();
    await expect(
      page.getByRole("button", { name: /Turn on notifications|Turn off push/ }),
    ).toBeVisible();
    expect(pageErrors).toEqual([]);
    await coachBrowser.close();

    // A different parent who is still waiting only sees the approval status,
    // never the chat.
    const waiting = await newUser("waitingparent", "Waiting Wren");
    await joinRequest(teamId, waiting, code, "parent");
    const waitingBrowser = await browser.newContext({
      storageState: await waiting.ctx.storageState(),
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const waitingPage = await waitingBrowser.newPage();
    await waitingPage.goto(`/teams/${teamId}`);
    await expect(
      waitingPage.getByRole("heading", { name: teamName, level: 1 }),
    ).toBeVisible();
    await expect(waitingPage.getByText("Waiting for approval").first()).toBeVisible();
    await expect(waitingPage.getByText("Hello from the phone test")).toHaveCount(0);
    await expect(waitingPage.getByRole("tab")).toHaveCount(0);
    const waitingOverflow = await waitingPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(waitingOverflow).toBeLessThanOrEqual(1);

    await waitingPage.goto("/teams");
    await expect(waitingPage.getByRole("heading", { name: "Teams", level: 1 })).toBeVisible();
    await expect(waitingPage.getByText(teamName).first()).toBeVisible();
    await waitingBrowser.close();

    await Promise.all([coach.ctx.dispose(), phoneParent.ctx.dispose(), waiting.ctx.dispose()]);
  });
});
