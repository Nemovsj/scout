import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import {
  getPerson,
  toPerson,
  type Person,
  type PersonRow,
  type ProfileLink,
  type ProfileStat,
} from "@/lib/people";
import { redactPersonFor } from "@/lib/settings";
import type { AccountRole } from "@/lib/auth";
import {
  BIO_MAX,
  charCount,
  HIGHLIGHTS_MAX,
  normalizeBio,
  normalizeCity,
  normalizeProfileLinks,
  normalizeSportsList,
  normalizeText,
  normalizeUploadImage,
  PIN_MAX,
  ROLE_VALUES,
  STATS_MAX,
} from "@/lib/validation";

/* ------------------------------------------------------------------ */
/* Editable profile                                                    */
/* ------------------------------------------------------------------ */

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;

export type LayoutSectionId =
  | "highlights"
  | "details"
  | "stats"
  | "sports"
  | "links";

export const LAYOUT_SECTIONS: {
  id: LayoutSectionId;
  label: string;
  helper: string;
}[] = [
  { id: "highlights", label: "Highlights", helper: "Story circles and collections." },
  { id: "details", label: "Athlete details", helper: "Position, class year, or staff experience." },
  { id: "stats", label: "Key stats", helper: "Stat tiles such as points or goals." },
  { id: "sports", label: "Sports", helper: "All sports listed on the profile." },
  { id: "links", label: "Links", helper: "Highlight reels and team pages." },
];

export type LayoutSection = { id: LayoutSectionId; visible: boolean };

export function parseLayout(raw: string | null | undefined): LayoutSection[] {
  let stored: unknown = null;
  if (raw) {
    try {
      stored = JSON.parse(raw);
    } catch {
      stored = null;
    }
  }

  const items = Array.isArray((stored as { sections?: unknown })?.sections)
    ? ((stored as { sections: unknown[] }).sections as unknown[])
    : [];

  const valid = new Map<LayoutSectionId, boolean>();
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const entry = item as { id?: unknown; visible?: unknown };
    if (
      typeof entry.id === "string" &&
      LAYOUT_SECTIONS.some((section) => section.id === entry.id)
    ) {
      valid.set(entry.id as LayoutSectionId, entry.visible !== false);
    }
  }

  const ordered: LayoutSection[] = [];
  for (const item of items) {
    const id = (item as { id?: unknown })?.id;
    if (typeof id === "string" && valid.has(id as LayoutSectionId)) {
      const sectionId = id as LayoutSectionId;
      if (!ordered.some((entry) => entry.id === sectionId)) {
        ordered.push({ id: sectionId, visible: valid.get(sectionId) !== false });
      }
    }
  }
  for (const section of LAYOUT_SECTIONS) {
    if (!ordered.some((entry) => entry.id === section.id)) {
      ordered.push({ id: section.id, visible: section.id !== "sports" ? true : true });
    }
  }
  return ordered;
}

export type EditableProfile = {
  id: string;
  name: string;
  username: string;
  pronouns: string;
  bio: string;
  role: AccountRole;
  school: string;
  city: string;
  sports: string[];
  links: ProfileLink[];
  avatarUrl: string | null;
  coverUrl: string | null;
  age: number;
  sport: string;
  position: string;
  classYear: string;
  heightCm: number | null;
  weightKg: number | null;
  jerseyNumber: string;
  organization: string;
  title: string;
  experienceYears: string;
  specialties: string[];
  stats: ProfileStat[];
  layout: LayoutSection[];
};

export function getEditableProfile(userId: string): EditableProfile | null {
  const row = getDb()
    .prepare(
      `select
         p.user_id as id, p.name as name, p.username as username,
         p.pronouns as pronouns, p.bio as bio, p.role as role,
         p.school as school, p.city as city, p.age as age, p.sport as sport,
         p.avatar_url as avatarUrl, p.cover_url as coverUrl,
         p.position as position, p.class_year as classYear,
         p.height_cm as heightCm, p.weight_kg as weightKg,
         p.jersey_number as jerseyNumber, p.organization as organization,
         p.title as title, p.experience_years as experienceYears,
         p.specialties as specialties, p.layout as layout,
         u.email as email
       from profiles p join users u on u.id = p.user_id
       where p.user_id = ?`,
    )
    .get(userId) as
    | {
        id: string;
        name: string | null;
        username: string | null;
        pronouns: string | null;
        bio: string | null;
        role: AccountRole;
        school: string;
        city: string | null;
        age: number;
        sport: string;
        avatarUrl: string | null;
        coverUrl: string | null;
        position: string | null;
        classYear: number | null;
        heightCm: number | null;
        weightKg: number | null;
        jerseyNumber: string | null;
        organization: string | null;
        title: string | null;
        experienceYears: number | null;
        specialties: string | null;
        layout: string | null;
        email: string;
      }
    | undefined;

  if (!row) return null;
  const person = getPerson(userId);
  if (!person) return null;

  let specialties: string[] = [];
  if (row.specialties) {
    try {
      const parsed = JSON.parse(row.specialties);
      if (Array.isArray(parsed)) {
        specialties = parsed.filter((item): item is string => typeof item === "string");
      }
    } catch {
      specialties = [];
    }
  }

  return {
    id: row.id,
    name: row.name?.trim() || person.name,
    username: person.handle,
    pronouns: row.pronouns ?? "",
    bio: row.bio ?? "",
    role: row.role,
    school: row.school,
    city: row.city ?? "",
    sports: person.sports && person.sports.length > 0 ? person.sports : [row.sport],
    links: person.links ?? [],
    avatarUrl: row.avatarUrl,
    coverUrl: row.coverUrl,
    age: row.age,
    sport: row.sport,
    position: row.position ?? "",
    classYear: row.classYear ? String(row.classYear) : "",
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    jerseyNumber: row.jerseyNumber ?? "",
    organization: row.organization ?? "",
    title: row.title ?? "",
    experienceYears:
      row.experienceYears === null || row.experienceYears === undefined
        ? ""
        : String(row.experienceYears),
    specialties,
    stats: person.stats ?? [],
    layout: parseLayout(row.layout),
  };
}

/** Stored section order and visibility for a profile page. */
export function getProfileLayout(userId: string): LayoutSection[] {
  const row = getDb()
    .prepare("select layout from profiles where user_id = ?")
    .get(userId) as { layout: string | null } | undefined;
  return parseLayout(row?.layout);
}

/** Username availability, used by the live check in Edit profile. */
export function isUsernameAvailable(username: string, userId: string) {
  const normalized = username.trim().replace(/^@/, "").toLowerCase();
  if (!USERNAME_PATTERN.test(normalized)) return false;
  const row = getDb()
    .prepare(
      `select 1 as yes from profiles
       where lower(coalesce(username, '')) = ? and user_id != ?`,
    )
    .get(normalized, userId) as { yes: number } | undefined;
  return !row;
}

export type SaveResult = {
  ok: boolean;
  errors: Record<string, string>;
  error?: string;
};

/**
 * The browser crop re-encodes every upload, so a clean image has no EXIF or
 * XMP block. If a crafted request still carries one, refuse it instead of
 * storing location or camera data.
 */
function hasPhotoMetadata(dataUrl: string) {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return false;
  const bytes = Buffer.from(dataUrl.slice(comma + 1), "base64").toString("latin1");
  return (
    bytes.includes("Exif\0\0") ||
    bytes.includes("eXIf") ||
    bytes.includes("<x:xmpmeta") ||
    bytes.includes("GPSLatitude")
  );
}

function checkProfileImage(value: unknown) {
  const { image, error } = normalizeUploadImage(value);
  if (error) return { image: null, error };
  if (image && hasPhotoMetadata(image)) {
    return {
      image: null,
      error: "That photo has location or camera data. Crop it again to remove it.",
    };
  }
  return { image };
}

function fail(errors: Record<string, string>): SaveResult {
  return { ok: false, errors, error: Object.values(errors)[0] };
}

function fieldError(field: string, message: string): SaveResult {
  return { ok: false, errors: { [field]: message }, error: message };
}

/**
 * Saves the Edit profile form. Only keys present in the body are changed, so
 * removing a photo is an explicit `null`, not a missing key.
 */
export function saveProfileBasics(
  userId: string,
  input: Record<string, unknown>,
): SaveResult {
  const database = getDb();
  const row = database
    .prepare("select role, school, sport from profiles where user_id = ?")
    .get(userId) as { role: AccountRole; school: string; sport: string } | undefined;
  if (!row) return fieldError("name", "Finish your profile first.");

  const errors: Record<string, string> = {};
  const updates: string[] = [];
  const params: Record<string, unknown> = { userId };

  if ("name" in input) {
    const name = normalizeText(input.name);
    if (name.length < 2 || name.length > 60) {
      errors.name = "Enter your name (2–60 characters).";
    } else {
      updates.push("name = @name");
      params.name = name;
    }
  }

  if ("username" in input) {
    const username =
      typeof input.username === "string"
        ? input.username.trim().replace(/^@/, "").toLowerCase()
        : "";
    if (!USERNAME_PATTERN.test(username)) {
      errors.username = "Use 3–20 lowercase letters, numbers, dots, or underscores.";
    } else if (!isUsernameAvailable(username, userId)) {
      errors.username = "That username is already taken.";
    } else {
      updates.push("username = @username");
      params.username = username;
    }
  }

  if ("pronouns" in input) {
    const pronouns = normalizeText(input.pronouns);
    if (pronouns.length > 30) {
      errors.pronouns = "Keep pronouns under 30 characters.";
    } else {
      updates.push("pronouns = @pronouns");
      params.pronouns = pronouns || null;
    }
  }

  if ("bio" in input) {
    const bio = normalizeBio(input.bio);
    if (charCount(bio) > BIO_MAX) {
      errors.bio = `Keep your bio to ${BIO_MAX} characters.`;
    } else {
      updates.push("bio = @bio");
      params.bio = bio || null;
    }
  }

  if ("role" in input) {
    if (typeof input.role !== "string" || !ROLE_VALUES.includes(input.role as AccountRole)) {
      errors.role = "Choose your role.";
    } else {
      updates.push("role = @role");
      params.role = input.role as AccountRole;
    }
  }

  if ("school" in input) {
    const school = normalizeText(input.school);
    if (school.length < 2 || school.length > 120) {
      errors.school = "Enter your school or club (2–120 characters).";
    } else {
      updates.push("school = @school");
      params.school = school;
    }
  }

  if ("city" in input) {
    const { city, error } = normalizeCity(input.city);
    if (error) errors.city = error;
    else {
      updates.push("city = @city");
      params.city = city;
    }
  }

  let sports: string[] | null = null;
  if ("sports" in input) {
    const result = normalizeSportsList(input.sports);
    if (result.error || !result.sports) errors.sports = result.error ?? "Pick a sport.";
    else sports = result.sports;
  }

  let links: ProfileLink[] | null = null;
  if ("links" in input) {
    const result = normalizeProfileLinks(input.links);
    if (result.error || !result.links) errors.links = result.error ?? "Check your links.";
    else links = result.links;
  }

  if ("avatar" in input) {
    const { image, error } = checkProfileImage(input.avatar);
    if (error) errors.avatar = error;
    else {
      updates.push("avatar_url = @avatarUrl");
      params.avatarUrl = image;
    }
  }

  if ("cover" in input) {
    const { image, error } = checkProfileImage(input.cover);
    if (error) errors.cover = error;
    else {
      updates.push("cover_url = @coverUrl");
      params.coverUrl = image;
    }
  }

  if (Object.keys(errors).length > 0) return fail(errors);

  if (updates.length > 0) {
    database
      .prepare(
        `update profiles set ${updates.join(", ")}, updated_at = datetime('now')
         where user_id = @userId`,
      )
      .run(params);
  }

  const save = database.transaction(() => {
    if (sports) {
      database.prepare("delete from profile_sports where user_id = ?").run(userId);
      const insert = database.prepare(
        "insert into profile_sports (user_id, sport, position) values (?, ?, ?)",
      );
      sports.forEach((sport, index) => insert.run(userId, sport, index));
      database
        .prepare(
          "update profiles set sport = ?, updated_at = datetime('now') where user_id = ?",
        )
        .run(sports[0], userId);
    }

    if (links) {
      database.prepare("delete from profile_links where user_id = ?").run(userId);
      const insert = database.prepare(
        `insert into profile_links (id, user_id, label, url, position)
         values (?, ?, ?, ?, ?)`,
      );
      links.forEach((link, index) =>
        insert.run(randomUUID(), userId, link.label, link.url, index),
      );
    }
  });
  save();

  return { ok: true, errors: {} };
}

function parseOptionalInt(value: unknown): number | null | "bad" {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isInteger(number) ? number : "bad";
}

/** Saves athlete or staff details, depending on the account role. */
export function saveAthleteDetails(
  userId: string,
  input: Record<string, unknown>,
): SaveResult {
  const database = getDb();
  const row = database
    .prepare("select role from profiles where user_id = ?")
    .get(userId) as { role: AccountRole } | undefined;
  if (!row) return fieldError("role", "Finish your profile first.");

  const errors: Record<string, string> = {};
  const params: Record<string, unknown> = { userId };

  if (row.role === "player") {
    const position = normalizeText(input.position);
    if (position.length > 40) errors.position = "Keep your position under 40 characters.";

    const classYear = parseOptionalInt(input.classYear);
    if (classYear === "bad") errors.classYear = "Enter a class year.";
    else if (classYear !== null && (classYear < 2015 || classYear > 2045)) {
      errors.classYear = "Enter a class year between 2015 and 2045.";
    }

    const heightCm = parseOptionalInt(input.heightCm);
    if (heightCm === "bad") errors.heightCm = "Enter a height in feet and inches.";
    else if (heightCm !== null && (heightCm < 100 || heightCm > 250)) {
      errors.heightCm = "Enter a height between 3'3\" and 8'2\".";
    }

    const weightKg = parseOptionalInt(input.weightKg);
    if (weightKg === "bad") errors.weightKg = "Enter a weight in pounds.";
    else if (weightKg !== null && (weightKg < 25 || weightKg > 250)) {
      errors.weightKg = "Enter a weight between 55 and 550 lb.";
    }

    const jerseyNumber = normalizeText(input.jerseyNumber);
    if (jerseyNumber && !/^\d{1,3}$/.test(jerseyNumber)) {
      errors.jerseyNumber = "Use a jersey number from 0 to 999.";
    } else if (jerseyNumber && Number(jerseyNumber) > 99) {
      errors.jerseyNumber = "Use a jersey number from 0 to 99.";
    }

    const rawStats = Array.isArray(input.stats) ? input.stats : [];
    const stats: { id: string; label: string; value: string }[] = [];
    if (rawStats.length > STATS_MAX) {
      errors.stats = `Add up to ${STATS_MAX} stats.`;
    }
    for (const item of rawStats) {
      if (!item || typeof item !== "object") continue;
      const entry = item as Record<string, unknown>;
      const label = normalizeText(entry.label).slice(0, 24);
      const value = normalizeText(entry.value).slice(0, 24);
      if (!label && !value) continue;
      if (!value) {
        errors.stats = "Each stat needs a value.";
        break;
      }
      if (!label) {
        errors.stats = "Each stat needs a short label.";
        break;
      }
      const existingId =
        typeof entry.id === "string" && entry.id ? entry.id : randomUUID();
      stats.push({ id: existingId, label, value });
    }

    if (Object.keys(errors).length > 0) return fail(errors);

    params.position = position || null;
    params.classYear = classYear;
    params.heightCm = heightCm;
    params.weightKg = weightKg;
    params.jerseyNumber = jerseyNumber || null;

    const write = database.transaction(() => {
      // Editing details must not unhide a stat hidden in the layout controls.
      const previous = database
        .prepare("select id, visible from profile_stats where user_id = ?")
        .all(userId) as { id: string; visible: number }[];
      const visibility = new Map(previous.map((row) => [row.id, row.visible]));

      database
        .prepare(
          `update profiles set
             position = @position, class_year = @classYear,
             height_cm = @heightCm, weight_kg = @weightKg,
             jersey_number = @jerseyNumber, key_stat = @keyStat,
             updated_at = datetime('now')
           where user_id = @userId`,
        )
        .run({
          ...params,
          keyStat: stats[0] ? `${stats[0].value} ${stats[0].label}` : null,
        });

      database.prepare("delete from profile_stats where user_id = ?").run(userId);
      const insert = database.prepare(
        `insert into profile_stats (id, user_id, label, value, position, visible)
         values (?, ?, ?, ?, ?, ?)`,
      );
      stats.forEach((stat, index) =>
        insert.run(
          stat.id,
          userId,
          stat.label,
          stat.value,
          index,
          visibility.get(stat.id) ?? 1,
        ),
      );
    });
    write();
    return { ok: true, errors: {} };
  }

  /* Coach, trainer, or recruiter. */
  const organization = normalizeText(input.organization);
  if (organization.length > 120) {
    errors.organization = "Keep the organization under 120 characters.";
  }
  const title = normalizeText(input.title);
  if (title.length > 60) errors.title = "Keep the title under 60 characters.";

  const experienceYears = parseOptionalInt(input.experienceYears);
  if (experienceYears === "bad") errors.experienceYears = "Enter years of experience.";
  else if (experienceYears !== null && (experienceYears < 0 || experienceYears > 70)) {
    errors.experienceYears = "Enter 0 to 70 years.";
  }

  const rawSpecialties = Array.isArray(input.specialties)
    ? input.specialties
    : typeof input.specialties === "string"
      ? input.specialties.split(",")
      : [];
  const specialties: string[] = [];
  for (const item of rawSpecialties) {
    const text = normalizeText(item).slice(0, 40);
    if (text && !specialties.includes(text)) specialties.push(text);
  }
  if (specialties.length > 8) errors.specialties = "Add up to 8 specialties.";

  if (Object.keys(errors).length > 0) return fail(errors);

  database
    .prepare(
      `update profiles set
         organization = @organization, title = @title,
         experience_years = @experienceYears, specialties = @specialties,
         updated_at = datetime('now')
       where user_id = @userId`,
    )
    .run({
      userId,
      organization: organization || null,
      title: title || null,
      experienceYears,
      specialties: specialties.length > 0 ? JSON.stringify(specialties) : null,
    });

  return { ok: true, errors: {} };
}

/** Saves section order/visibility and stat order/visibility. */
export function saveLayout(
  userId: string,
  input: Record<string, unknown>,
): SaveResult {
  const database = getDb();
  const sections: LayoutSection[] = parseLayout(null);

  if (Array.isArray(input.sections)) {
    const seen = new Set<string>();
    const next: LayoutSection[] = [];
    for (const item of input.sections) {
      if (!item || typeof item !== "object") continue;
      const entry = item as { id?: unknown; visible?: unknown };
      if (
        typeof entry.id !== "string" ||
        !LAYOUT_SECTIONS.some((section) => section.id === entry.id) ||
        seen.has(entry.id)
      ) {
        continue;
      }
      seen.add(entry.id);
      next.push({ id: entry.id as LayoutSectionId, visible: entry.visible !== false });
    }
    if (next.length !== LAYOUT_SECTIONS.length) {
      return fieldError("sections", "Every section needs an order and visibility.");
    }
    sections.splice(0, sections.length, ...next);
  }

  const updateStat = database.prepare(
    "update profile_stats set position = ?, visible = ? where id = ? and user_id = ?",
  );

  const write = database.transaction(() => {
    database
      .prepare("update profiles set layout = ?, updated_at = datetime('now') where user_id = ?")
      .run(JSON.stringify({ sections }), userId);

    if (Array.isArray(input.stats)) {
      const ownRows = database
        .prepare("select id from profile_stats where user_id = ?")
        .all(userId) as { id: string }[];
      const own = new Set(ownRows.map((row) => row.id));
      let position = 0;
      for (const item of input.stats) {
        if (!item || typeof item !== "object") continue;
        const entry = item as { id?: unknown; visible?: unknown };
        if (typeof entry.id !== "string" || !own.has(entry.id)) continue;
        updateStat.run(position, entry.visible === false ? 0 : 1, entry.id, userId);
        position += 1;
      }
    }
  });
  write();

  return { ok: true, errors: {} };
}

/* ------------------------------------------------------------------ */
/* Pins, highlights, and extras                                        */
/* ------------------------------------------------------------------ */

export function listPinnedPostIds(userId: string): string[] {
  const rows = getDb()
    .prepare(
      "select post_id as postId from profile_pins where user_id = ? order by position asc, created_at asc",
    )
    .all(userId) as { postId: string }[];
  return rows.map((row) => row.postId);
}

export function togglePin(userId: string, postId: string): SaveResult & { pinned?: boolean } {
  const database = getDb();
  const post = database
    .prepare("select 1 as yes from posts where id = ? and user_id = ?")
    .get(postId, userId) as { yes: number } | undefined;
  if (!post) return { ...fieldError("postId", "You can only pin your own posts."), pinned: false };

  const existing = database
    .prepare("select 1 as yes from profile_pins where user_id = ? and post_id = ?")
    .get(userId, postId) as { yes: number } | undefined;

  if (existing) {
    database
      .prepare("delete from profile_pins where user_id = ? and post_id = ?")
      .run(userId, postId);
    return { ok: true, errors: {}, pinned: false };
  }

  const count = database
    .prepare("select count(*) as total from profile_pins where user_id = ?")
    .get(userId) as { total: number };
  if (count.total >= PIN_MAX) {
    return {
      ok: false,
      errors: { postId: `You can pin up to ${PIN_MAX} posts.` },
      error: `You can pin up to ${PIN_MAX} posts.`,
      pinned: false,
    };
  }

  const next = database
    .prepare(
      "select coalesce(max(position), -1) + 1 as position from profile_pins where user_id = ?",
    )
    .get(userId) as { position: number };

  database
    .prepare(
      "insert into profile_pins (user_id, post_id, position) values (?, ?, ?)",
    )
    .run(userId, postId, next.position);

  return { ok: true, errors: {}, pinned: true };
}

export type Highlight = {
  id: string;
  name: string;
  cover: string | null;
  postIds: string[];
};

export function listHighlights(userId: string): Highlight[] {
  const database = getDb();
  const rows = database
    .prepare(
      "select id, name, cover from profile_highlights where user_id = ? order by position asc, created_at asc",
    )
    .all(userId) as { id: string; name: string; cover: string | null }[];

  const itemStmt = database.prepare(
    "select post_id as postId from profile_highlight_items where highlight_id = ? order by position asc",
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    cover: row.cover,
    postIds: (itemStmt.all(row.id) as { postId: string }[]).map((item) => item.postId),
  }));
}

export function saveHighlight(
  userId: string,
  input: Record<string, unknown>,
): SaveResult & { highlight?: Highlight } {
  const database = getDb();
  const name = normalizeText(input.name).slice(0, 28);
  if (name.length < 1) return fieldError("name", "Give the highlight a name.");

  const coverResult = checkProfileImage(input.cover);
  if (coverResult.error) return fieldError("cover", coverResult.error);

  if (input.coverUrl !== undefined && input.cover === undefined) {
    // Allow keeping an existing cover when editing.
  }

  const postIds = Array.isArray(input.postIds)
    ? [
        ...new Set(
          input.postIds.filter((id): id is string => typeof id === "string"),
        ),
      ]
    : [];

  const owned = database
    .prepare("select id from posts where user_id = ?")
    .all(userId) as { id: string }[];
  const own = new Set(owned.map((row) => row.id));
  const validPostIds = postIds.filter((id) => own.has(id));

  const id =
    typeof input.id === "string" && input.id
      ? input.id
      : randomUUID();

  const existing = database
    .prepare("select id, cover from profile_highlights where id = ? and user_id = ?")
    .get(id, userId) as { id: string; cover: string | null } | undefined;

  if (typeof input.id === "string" && input.id && !existing) {
    return fieldError("id", "That highlight was not found.");
  }

  if (!existing) {
    const count = database
      .prepare("select count(*) as total from profile_highlights where user_id = ?")
      .get(userId) as { total: number };
    if (count.total >= HIGHLIGHTS_MAX) {
      return fieldError("name", `You can add up to ${HIGHLIGHTS_MAX} highlights.`);
    }
  }

  const cover = input.cover === undefined ? (existing?.cover ?? null) : coverResult.image;

  const write = database.transaction(() => {
    if (existing) {
      database
        .prepare("update profile_highlights set name = ?, cover = ? where id = ? and user_id = ?")
        .run(name, cover, id, userId);
      database.prepare("delete from profile_highlight_items where highlight_id = ?").run(id);
    } else {
      const next = database
        .prepare(
          "select coalesce(max(position), -1) + 1 as position from profile_highlights where user_id = ?",
        )
        .get(userId) as { position: number };
      database
        .prepare(
          "insert into profile_highlights (id, user_id, name, cover, position) values (?, ?, ?, ?, ?)",
        )
        .run(id, userId, name, cover, next.position);
    }

    const insertItem = database.prepare(
      "insert into profile_highlight_items (highlight_id, post_id, position) values (?, ?, ?)",
    );
    validPostIds.forEach((postId, index) => insertItem.run(id, postId, index));
  });
  write();

  return {
    ok: true,
    errors: {},
    highlight: { id, name, cover, postIds: validPostIds },
  };
}

export function deleteHighlight(userId: string, id: string) {
  const result = getDb()
    .prepare("delete from profile_highlights where id = ? and user_id = ?")
    .run(id, userId);
  return result.changes > 0;
}

export function isPostPinned(userId: string, postId: string) {
  return Boolean(
    getDb()
      .prepare("select 1 as yes from profile_pins where user_id = ? and post_id = ?")
      .get(userId, postId),
  );
}

/* ------------------------------------------------------------------ */
/* Clips, tagged posts, saved clips                                    */
/* ------------------------------------------------------------------ */

export type ProfileClip = {
  id: string;
  caption: string;
  sport: string;
  poster: string | null;
  videoUrl: string | null;
  createdAt: string;
  likes: number;
  comments: number;
  saved: boolean;
};

export function listUserClips(
  viewerId: string,
  userId: string,
  limit = 24,
): ProfileClip[] {
  const rows = getDb()
    .prepare(
      `select
         s.id as id, s.caption as caption, s.sport as sport,
         s.poster_url as poster, s.video_url as videoUrl,
         s.created_at as createdAt,
         (select count(*) from short_likes l where l.short_id = s.id) as likes,
         (select count(*) from short_comments c where c.short_id = s.id) as comments,
         exists(
           select 1 from short_saves sv
           where sv.short_id = s.id and sv.user_id = @viewerId
         ) as saved
       from shorts s
       where s.user_id = @userId
       order by s.created_at desc, s.rowid desc
       limit @limit`,
    )
    .all({ viewerId, userId, limit }) as {
    id: string;
    caption: string;
    sport: string;
    poster: string | null;
    videoUrl: string | null;
    createdAt: string;
    likes: number;
    comments: number;
    saved: number;
  }[];

  return rows.map((row) => ({
    ...row,
    saved: Boolean(row.saved),
  }));
}

/** Saved clips for the profile's Saved tab. Only the owner may call this. */
export function listSavedClips(viewerId: string, limit = 24): ProfileClip[] {
  const rows = getDb()
    .prepare(
      `select
         s.id as id, s.caption as caption, s.sport as sport,
         s.poster_url as poster, s.video_url as videoUrl,
         s.created_at as createdAt,
         (select count(*) from short_likes l where l.short_id = s.id) as likes,
         (select count(*) from short_comments c where c.short_id = s.id) as comments,
         1 as saved
       from short_saves sv
       join shorts s on s.id = sv.short_id
       where sv.user_id = @viewerId
         and s.user_id not in (
           select blocked_id from blocks where blocker_id = @viewerId
           union
           select blocker_id from blocks where blocked_id = @viewerId
         )
       order by sv.created_at desc
       limit @limit`,
    )
    .all({ viewerId, limit }) as {
    id: string;
    caption: string;
    sport: string;
    poster: string | null;
    videoUrl: string | null;
    createdAt: string;
    likes: number;
    comments: number;
    saved: number;
  }[];

  return rows.map((row) => ({ ...row, saved: Boolean(row.saved) }));
}

/** Posts where this person is tagged, newest first. */
export function listTaggedPosts(
  viewerId: string,
  userId: string,
  limit = 24,
) {
  const rows = getDb()
    .prepare(
      `select
         p.id as id, p.body as body, p.image_url as image,
         p.video_url as videoUrl,
         p.created_at as createdAt,
         (select count(*) from post_likes l where l.post_id = p.id) as likes,
         exists(
           select 1 from post_likes l
           where l.post_id = p.id and l.user_id = @viewerId
         ) as liked,
         p.user_id as authorId, u.email as email,
         pr.name as rawName, pr.school as school, pr.sport as sport,
         pr.role as role, pr.age as age
       from post_tags t
       join posts p on p.id = t.post_id
       join users u on u.id = p.user_id
       left join profiles pr on pr.user_id = p.user_id
       where t.user_id = @userId
         and p.user_id not in (
           select blocked_id from blocks where blocker_id = @viewerId
           union
           select blocker_id from blocks where blocked_id = @viewerId
         )
       order by p.created_at desc, p.rowid desc
       limit @limit`,
    )
    .all({ viewerId, userId, limit }) as {
    id: string;
    body: string;
    image: string | null;
    videoUrl: string | null;
    createdAt: string;
    likes: number;
    liked: number;
    authorId: string;
    email: string;
    rawName: string | null;
    school: string | null;
    sport: string | null;
    role: Person["role"] | null;
    age: number | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    image: row.image,
    videoUrl: row.videoUrl ?? null,
    createdAt: row.createdAt,
    likes: row.likes,
    liked: Boolean(row.liked),
    author: redactPersonFor(viewerId, toPerson({
      id: row.authorId,
      email: row.email,
      rawName: row.rawName,
      school: row.school ?? "",
      sport: row.sport ?? "",
      role: row.role ?? "player",
      age: row.age ?? 0,
    })),
    mine: row.authorId === viewerId,
  }));
}

export { BIO_MAX };
export type { PersonRow };
