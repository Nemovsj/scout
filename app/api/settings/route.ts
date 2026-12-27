import { NextResponse } from "next/server";
import {
  getProfile,
  getSessionUser,
  type AccountRole,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  ensureSettings,
  isMinorAccount,
  updateSettings,
  VISIBILITY_VALUES,
  MESSAGE_VALUES,
  type UserSettings,
} from "@/lib/settings";
import {
  BIO_MAX,
  canonicalSport,
  charCount,
  normalizeBio,
  normalizeText,
  ROLE_VALUES,
} from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;

/** GET /api/settings — current profile fields, settings, and account email. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const profile = getProfile(user.id);
  if (!profile) {
    return NextResponse.json({ error: "Finish your profile first." }, { status: 409 });
  }

  const row = getDb()
    .prepare(
      `select p.name, p.username, p.role, p.sport, p.position, p.school, p.bio
       from profiles p where p.user_id = ?`,
    )
    .get(user.id) as Record<string, unknown>;

  return NextResponse.json({
    email: user.email,
    profile: row,
    settings: ensureSettings(user.id),
    minor: isMinorAccount(user.id),
  });
}

/**
 * PATCH /api/settings — saves one or more setting fields.
 *
 * Every field is validated on its own. Values that only an adult may choose
 * (for example "everyone can message me") are refused for under-18 accounts.
 */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  if (!getProfile(user.id)) {
    return NextResponse.json({ error: "Finish your profile first." }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with the field to change." },
      { status: 400 },
    );
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const database = getDb();
  const profileUpdates: string[] = [];
  const profileParams: Record<string, unknown> = { userId: user.id };
  const settingsPatch: Partial<UserSettings> = {};
  const bad = (field: string, error: string) =>
    NextResponse.json({ error, field }, { status: 400 });

  /* ---------------------------- profile fields --------------------------- */

  if ("name" in input) {
    const name = normalizeText(input.name);
    if (name.length < 2 || name.length > 60) {
      return bad("name", "Enter your name (2–60 characters).");
    }
    profileUpdates.push("name = @name");
    profileParams.name = name;
  }

  if ("username" in input) {
    const username =
      typeof input.username === "string"
        ? input.username.trim().replace(/^@/, "").toLowerCase()
        : "";
    if (!USERNAME_PATTERN.test(username)) {
      return bad(
        "username",
        "Use 3–20 lowercase letters, numbers, dots, or underscores.",
      );
    }
    const taken = database
      .prepare(
        `select 1 as yes from profiles
         where lower(coalesce(username, '')) = @username
           and user_id != @userId`,
      )
      .get({ username, userId: user.id }) as { yes: number } | undefined;
    if (taken) {
      return bad("username", "That username is already taken.");
    }
    profileUpdates.push("username = @username");
    profileParams.username = username;
  }

  if ("role" in input) {
    const role = input.role;
    if (typeof role !== "string" || !ROLE_VALUES.includes(role as AccountRole)) {
      return bad("role", "Choose your role.");
    }
    profileUpdates.push("role = @role");
    profileParams.role = role as AccountRole;
  }

  let nextSport: string | null = null;
  if ("sport" in input) {
    const sport = canonicalSport(input.sport);
    if (!sport) return bad("sport", "Pick a sport from the list.");
    profileUpdates.push("sport = @sport");
    profileParams.sport = sport;
    nextSport = sport;
  }

  if ("position" in input) {
    const position = normalizeText(input.position);
    if (position.length > 40) {
      return bad("position", "Keep your position under 40 characters.");
    }
    profileUpdates.push("position = @position");
    profileParams.position = position || null;
  }

  if ("school" in input) {
    const school = normalizeText(input.school);
    if (school.length < 2 || school.length > 120) {
      return bad("school", "Enter your school or club (2–120 characters).");
    }
    profileUpdates.push("school = @school");
    profileParams.school = school;
  }

  if ("bio" in input) {
    const bio = normalizeBio(input.bio);
    if (charCount(bio) > BIO_MAX) {
      return bad("bio", `Keep your bio to ${BIO_MAX} characters.`);
    }
    profileUpdates.push("bio = @bio");
    profileParams.bio = bio || null;
  }

  /* ---------------------------- privacy --------------------------------- */

  if ("isPrivate" in input) {
    if (typeof input.isPrivate !== "boolean") {
      return bad("isPrivate", "Choose public or private.");
    }
    settingsPatch.isPrivate = input.isPrivate;
  }

  const visibilityKeys = [
    "ageVisibility",
    "schoolVisibility",
    "pronounsVisibility",
    "locationVisibility",
    "heightVisibility",
    "weightVisibility",
  ] as const;

  for (const key of visibilityKeys) {
    if (key in input) {
      if (
        typeof input[key] !== "string" ||
        !VISIBILITY_VALUES.includes(input[key] as UserSettings[typeof key])
      ) {
        return bad(key, "Choose who can see this.");
      }
      if (isMinorAccount(user.id) && input[key] === "everyone") {
        return bad(
          key,
          "Under-18 accounts can share this with approved connections only.",
        );
      }
      settingsPatch[key] = input[key] as UserSettings[typeof key];
    }
  }

  /* ---------------------------- messaging ------------------------------- */

  if ("whoCanMessage" in input) {
    if (
      typeof input.whoCanMessage !== "string" ||
      !MESSAGE_VALUES.includes(input.whoCanMessage as UserSettings["whoCanMessage"])
    ) {
      return bad("whoCanMessage", "Choose who can message you.");
    }
    if (isMinorAccount(user.id) && input.whoCanMessage !== "connections") {
      return bad(
        "whoCanMessage",
        "Under-18 accounts only accept messages from approved connections.",
      );
    }
    settingsPatch.whoCanMessage = input.whoCanMessage as UserSettings["whoCanMessage"];
  }

  for (const key of ["whoCanComment", "whoCanTag"] as const) {
    if (key in input) {
      if (
        typeof input[key] !== "string" ||
        !MESSAGE_VALUES.includes(input[key] as UserSettings[typeof key])
      ) {
        return bad(key, "Choose who can do this.");
      }
      if (isMinorAccount(user.id) && input[key] !== "connections" && input[key] !== "nobody") {
        return bad(
          key,
          "Under-18 accounts can allow approved connections only.",
        );
      }
      settingsPatch[key] = input[key] as UserSettings[typeof key];
    }
  }

  if ("messageRequests" in input) {
    if (typeof input.messageRequests !== "boolean") {
      return bad("messageRequests", "Choose on or off.");
    }
    settingsPatch.messageRequests = input.messageRequests;
  }

  /* --------------------------- notifications ---------------------------- */

  const notificationKeys = [
    "notifyFollows",
    "notifyLikes",
    "notifyComments",
    "notifyMessages",
  ] as const;

  for (const key of notificationKeys) {
    if (key in input) {
      if (typeof input[key] !== "boolean") {
        return bad(key, "Choose on or off.");
      }
      settingsPatch[key] = input[key] as boolean;
    }
  }

  if (profileUpdates.length === 0 && Object.keys(settingsPatch).length === 0) {
    return NextResponse.json(
      { error: "Nothing to save." },
      { status: 400 },
    );
  }

  if (profileUpdates.length > 0) {
    database
      .prepare(
        `update profiles set ${profileUpdates.join(", ")}, updated_at = datetime('now')
         where user_id = @userId`,
      )
      .run(profileParams);
  }

  if (nextSport) {
    database.prepare("delete from profile_sports where user_id = ?").run(user.id);
    database
      .prepare("insert into profile_sports (user_id, sport, position) values (?, ?, 0)")
      .run(user.id, nextSport);
  }

  const settings =
    Object.keys(settingsPatch).length > 0
      ? updateSettings(user.id, settingsPatch)
      : ensureSettings(user.id);

  const profile = database
    .prepare(
      `select name, username, role, sport, position, school, bio
       from profiles where user_id = ?`,
    )
    .get(user.id);

  return NextResponse.json({ ok: true, settings, profile });
}
