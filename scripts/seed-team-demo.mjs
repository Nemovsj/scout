import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { request } from "@playwright/test";

/**
 * Seeds a fake team for trying team messaging by hand.
 * Uses only fake @scout.test accounts and fake @example.com parent links.
 *
 * Safe to run again: accounts, team and memberships are reused. Each run
 * creates one fresh 7-day invite code and prints it along with the logins.
 *
 * Usage: node scripts/seed-team-demo.mjs  (dev server must be running)
 */

const BASE = process.env.SCOUT_BASE_URL ?? "http://localhost:3000";
const PASSWORD = "ScoutTeam123!";
const TEAM_NAME = "Harbor Wolves (Demo)";

const ACCOUNTS = {
  admin: { email: "admin@scout.test", name: "Admin Avery", age: 34, role: "coach" },
  hannah: { email: "coach.hannah@scout.test", name: "Hannah Coach", age: 38, role: "coach" },
  marcus: { email: "coach.marcus@scout.test", name: "Marcus Assistant", age: 29, role: "coach" },
  priya: { email: "parent.priya@scout.test", name: "Priya Parent", age: 42, role: "scout" },
  lee: { email: "parent.lee@scout.test", name: "Lee Parent", age: 44, role: "scout" },
  jordan: { email: "athlete.jordan@scout.test", name: "Jordan Athlete", age: 16, role: "player" },
  riley: { email: "athlete.riley@scout.test", name: "Riley Athlete", age: 15, role: "player" },
  sam: { email: "athlete.sam@scout.test", name: "Sam Athlete", age: 16, role: "player" },
};

// Members to set up, in order: coaches and parents first so they can approve
// athletes. `leavePending` keeps Sam in the approval queue for the demo.
const PLAN = [
  { key: "hannah", teamRole: "head_coach", creator: true },
  { key: "marcus", teamRole: "assistant_coach" },
  { key: "priya", teamRole: "parent" },
  { key: "lee", teamRole: "parent" },
  { key: "jordan", teamRole: "athlete", parent: "priya" },
  { key: "riley", teamRole: "athlete", parent: "lee" },
  { key: "sam", teamRole: "athlete", parent: "priya", leavePending: true },
];

const ZONES = [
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

function hourIn(timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  return Number(parts.find((part) => part.type === "hour")?.value) % 24;
}

function datePlus(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function api(ctx, method, path, data, expected) {
  const response = await ctx.fetch(path, {
    method,
    data,
    headers: data !== undefined ? { "Content-Type": "application/json" } : undefined,
  });
  const text = await response.text();
  let body = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { text };
  }
  if (expected !== undefined) {
    const ok = Array.isArray(expected) ? expected.includes(response.status()) : response.status() === expected;
    if (!ok) {
      throw new Error(`${method} ${path} answered ${response.status()} (wanted ${expected}): ${text}`);
    }
  }
  return { status: response.status(), body };
}

async function ensureAccount(ctx, key, account) {
  const signup = await api(ctx, "POST", "/api/auth/signup", {
    email: account.email,
    password: PASSWORD,
  });
  let userId;
  if (signup.status === 201) {
    userId = signup.body.user.id;
  } else if (signup.status === 409) {
    const login = await api(ctx, "POST", "/api/auth/login", {
      email: account.email,
      password: PASSWORD,
    });
    if (login.status !== 200) {
      throw new Error(
        `Account ${account.email} already exists but the demo password does not match. ` +
          `Use a fresh local database (data/scout.db) or pick new fake emails.`,
      );
    }
    userId = login.body.user.id;
  } else {
    throw new Error(`Could not create ${account.email}: ${JSON.stringify(signup.body)}`);
  }

  const session = await api(ctx, "GET", "/api/auth/session", undefined, 200);
  if (!session.body.profile) {
    await api(ctx, "POST", "/api/profile", {
      name: account.name,
      age: account.age,
      school: "Harbor High",
      sport: "Basketball",
      role: account.role,
    }, 201);
  }
  return userId;
}

async function main() {
  const contexts = {};
  const users = {};
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    contexts[key] = await request.newContext({ baseURL: BASE });
  }

  try {
    // Fail early with a clear message if the server is not reachable.
    await api(contexts.admin, "GET", "/api/push/config", undefined, 200);

    for (const [key, account] of Object.entries(ACCOUNTS)) {
      users[key] = { ...account, id: await ensureAccount(contexts[key], key, account) };
    }

    // Find or create the demo team (Hannah is the head coach).
    const hannahTeams = await api(contexts.hannah, "GET", "/api/teams", undefined, 200);
    const existing = hannahTeams.body.teams.find((team) => team.name === TEAM_NAME);
    let teamId;
    let firstRun = false;
    if (existing) {
      teamId = existing.id;
    } else {
      const created = await api(
        contexts.hannah,
        "POST",
        "/api/teams",
        { name: TEAM_NAME, sport: "Basketball" },
        201,
      );
      teamId = created.body.team.id;
      firstRun = true;
    }

    // A fresh invite code for testers every run.
    const invite = await api(
      contexts.hannah,
      "POST",
      `/api/teams/${teamId}/invites`,
      { expiresInHours: 168 },
      201,
    );

    // Athlete demo accounts get a time zone where it's currently 8am-8pm, so
    // chat posting is open while testing. (Athletes post 8am-8pm their time.)
    const athleteZone = ZONES.find((zone) => {
      const hour = hourIn(zone);
      return hour >= 8 && hour < 20;
    });
    if (!athleteZone) throw new Error("No demo time zone found.");

    for (const entry of PLAN) {
      const account = users[entry.key];
      const bundle = await api(contexts.hannah, "GET", `/api/teams/${teamId}`, undefined, 200);
      const active = bundle.body.members.find((member) => member.userId === account.id);
      const pending = bundle.body.pending.find((member) => member.userId === account.id);

      if (entry.creator) {
        if (!active || active.role !== "head_coach") {
          throw new Error("Hannah is not the head coach of the demo team.");
        }
        continue;
      }

      if (active) {
        if (active.role !== entry.teamRole) {
          await api(
            contexts.hannah,
            "PATCH",
            `/api/teams/${teamId}/members/${active.id}`,
            { role: entry.teamRole },
            200,
          );
        }
        continue;
      }

      let memberId;
      if (pending) {
        memberId = pending.id;
        if (!pending.coachApproved && !entry.leavePending) {
          await api(
            contexts.hannah,
            "POST",
            `/api/teams/${teamId}/members/${memberId}/approve`,
            { role: entry.teamRole },
            200,
          );
        }
      } else {
        await api(
          contexts[entry.key],
          "POST",
          "/api/teams/join",
          {
            code: invite.body.invite.code,
            requestedRole: entry.teamRole,
            parentEmail: entry.parent ? users[entry.parent].email : undefined,
            timeZone: entry.teamRole === "athlete" ? athleteZone : undefined,
          },
          201,
        );
        const afterJoin = await api(contexts.hannah, "GET", `/api/teams/${teamId}`, undefined, 200);
        const row = afterJoin.body.pending.find((member) => member.userId === account.id);
        if (!row) throw new Error(`Could not find the join request for ${account.email}.`);
        memberId = row.id;
        if (!entry.leavePending) {
          await api(
            contexts.hannah,
            "POST",
            `/api/teams/${teamId}/members/${memberId}/approve`,
            { role: entry.teamRole },
            200,
          );
        }
      }

      if (entry.teamRole === "athlete" && entry.parent && !entry.leavePending) {
        await api(
          contexts[entry.parent],
          "POST",
          `/api/teams/${teamId}/members/${memberId}/parent-approval`,
          { approve: true },
          200,
        );
      }
    }

    // There is no API for changing an athlete's saved time zone, so point the
    // demo athletes straight at a zone where posting is open right now. This
    // only touches the local SQLite file when the script runs against localhost.
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) {
      const dbPath = process.env.SCOUT_DB_PATH ?? path.join(process.cwd(), "data", "scout.db");
      if (fs.existsSync(dbPath)) {
        const db = new Database(dbPath);
        try {
          const update = db.prepare(
            "update team_members set time_zone = ? where team_id = ? and user_id = ? and role = 'athlete'",
          );
          for (const entry of PLAN) {
            if (entry.teamRole !== "athlete") continue;
            update.run(athleteZone, teamId, users[entry.key].id);
          }
        } finally {
          db.close();
        }
      }
    }

    // Seed sample chat, announcement, calendar events, and an admin report
    // only the first time the team is created.
    const chat = await api(
      contexts.hannah,
      "GET",
      `/api/teams/${teamId}/messages?channel=chat`,
      undefined,
      200,
    );
    if (firstRun || chat.body.messages.length === 0) {
      const say = async (key, channel, body) => {
        const sent = await api(
          contexts[key],
          "POST",
          `/api/teams/${teamId}/messages`,
          { channel, body },
          201,
        );
        return sent.body.message;
      };

      await say("hannah", "chat", "Hi team — welcome to our team chat for the test version.");
      await say("priya", "chat", "Thanks Coach! Jordan will be there on Tuesday.");
      await say("marcus", "chat", "I'll bring the cones and water.");
      const reportTarget = await say(
        "marcus",
        "chat",
        "Demo message for trying reports — please ignore.",
      );

      await api(
        contexts.hannah,
        "POST",
        `/api/teams/${teamId}/messages`,
        {
          channel: "announcements",
          body: "Welcome to the Harbor Wolves demo team! Practice starts Tuesday at 5pm. Bring water.",
        },
        201,
      );

      const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const eventZone = ZONES.includes(localZone) ? localZone : "America/New_York";
      await api(
        contexts.hannah,
        "POST",
        `/api/teams/${teamId}/events`,
        {
          title: "Team practice",
          kind: "practice",
          date: datePlus(3),
          time: "17:00",
          timeZone: eventZone,
          location: "Harbor High — North Gym",
          notes: "Bring water and arrive 10 minutes early.",
        },
        201,
      );
      await api(
        contexts.hannah,
        "POST",
        `/api/teams/${teamId}/events`,
        {
          title: "Home game vs. Lakeview",
          kind: "game",
          date: datePlus(6),
          time: "18:30",
          timeZone: eventZone,
          location: "Harbor High — Main Gym",
          notes: "Wear white jerseys.",
        },
        201,
      );

      // One open report so the admin queue has something to show. A duplicate
      // (409) is fine if this block is reached again.
      await api(
        contexts.priya,
        "POST",
        `/api/teams/${teamId}/reports`,
        {
          targetKind: "message",
          targetId: reportTarget.id,
          reason: "spam",
          note: "Demo report so you can try the admin queue.",
        },
        [201, 409],
      );
    }

    const push = await api(contexts.hannah, "GET", "/api/push/config", undefined, 200);

    console.log(`\nTeam messaging demo data is ready at ${BASE}\n`);
    console.log(`Team: ${TEAM_NAME}`);
    console.log(`Team page: ${BASE}/teams/${teamId}`);
    console.log(`Admin reports: ${BASE}/admin/team-reports`);
    console.log(`\nPassword for every demo account: ${PASSWORD}\n`);
    console.log("Accounts:");
    console.log(`  Head coach         ${users.hannah.email}`);
    console.log(`  Assistant coach    ${users.marcus.email}`);
    console.log(`  Parent (Jordan)    ${users.priya.email}`);
    console.log(`  Parent (Riley)     ${users.lee.email}`);
    console.log(`  Athlete (Priya)    ${users.jordan.email}`);
    console.log(`  Athlete (Lee)      ${users.riley.email}`);
    console.log(`  Athlete, waiting   ${users.sam.email}  (needs coach + Priya approval)`);
    console.log(`  Admin              ${users.admin.email}`);
    console.log(`\nFresh invite code (7 days): ${invite.body.invite.code}`);
    console.log(`Expires: ${new Date(invite.body.invite.expiresAt).toLocaleString()}`);
    console.log(`Athlete demo time zone: ${athleteZone} (chat posting is open there right now)`);
    console.log(
      push.body.configured
        ? "Web push keys: configured on this server."
        : "Web push keys: NOT configured, so only in-app alerts work.",
    );
    console.log("");
  } finally {
    await Promise.all(Object.values(contexts).map((ctx) => ctx.dispose().catch(() => null)));
  }
}

main().catch((error) => {
  console.error(`\nSeed failed: ${error.message}\n`);
  process.exitCode = 1;
});
