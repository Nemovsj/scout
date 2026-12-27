import { ADULT_AGE, isMinor } from "@/lib/age";
import { getDb } from "@/lib/db";
import {
  areConnections,
  ensureSettings,
  redactPersonFor,
} from "@/lib/settings";
import { nameFromEmail } from "@/lib/themes";
import type { AccountRole } from "@/lib/auth";

/**
 * People are the unit of the signed-in app: feed authors, story owners,
 * message contacts, and directory cards. Email is used only to derive a
 * display name and handle, never returned to other members.
 */

export type ProfileLink = { label: string; url: string };
export type ProfileStat = {
  id: string;
  label: string;
  value: string;
  visible?: boolean;
};

export type Person = {
  id: string;
  name: string;
  handle: string;
  school: string;
  sport: string;
  sports?: string[];
  role: AccountRole;
  age: number;
  position?: string | null;
  classYear?: number | null;
  keyStat?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  pronouns?: string | null;
  city?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  jerseyNumber?: string | null;
  organization?: string | null;
  title?: string | null;
  experienceYears?: number | null;
  specialties?: string[];
  links?: ProfileLink[];
  stats?: ProfileStat[];
};

export type PersonRow = {
  id: string;
  email: string;
  rawName: string | null;
  username?: string | null;
  school: string;
  sport: string;
  role: AccountRole;
  age: number;
  position?: string | null;
  classYear?: number | null;
  keyStat?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  pronouns?: string | null;
  city?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  jerseyNumber?: string | null;
  organization?: string | null;
  title?: string | null;
  experienceYears?: number | null;
  specialties?: string | null;
};

export const PERSON_SELECT = `
  p.user_id as id,
  u.email as email,
  p.name as rawName,
  p.username as username,
  p.school as school,
  p.sport as sport,
  p.role as role,
  p.age as age,
  p.position as position,
  p.class_year as classYear,
  p.key_stat as keyStat,
  p.bio as bio,
  p.avatar_url as avatarUrl,
  p.cover_url as coverUrl,
  p.pronouns as pronouns,
  p.city as city,
  p.height_cm as heightCm,
  p.weight_kg as weightKg,
  p.jersey_number as jerseyNumber,
  p.organization as organization,
  p.title as title,
  p.experience_years as experienceYears,
  p.specialties as specialties
`;

function handleFromEmail(email: string) {
  const raw = (email.split("@")[0] ?? "scout")
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "");
  // Handles must match the profile username rule (3–20 characters).
  const handle = raw.length >= 3 ? raw : `${raw}scout`;
  return handle.slice(0, 20);
}

function specialtiesFrom(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

function profileExtrasFor(userId: string, fallbackSport: string) {
  const database = getDb();
  const sports = database
    .prepare(
      "select sport from profile_sports where user_id = ? order by position asc, rowid asc",
    )
    .all(userId) as { sport: string }[];
  const links = database
    .prepare(
      "select label, url from profile_links where user_id = ? order by position asc, rowid asc",
    )
    .all(userId) as { label: string; url: string }[];
  const stats = database
    .prepare(
      `select id, label, value, visible from profile_stats
       where user_id = ? order by position asc, rowid asc`,
    )
    .all(userId) as { id: string; label: string; value: string; visible: number }[];

  return {
    sports: sports.length > 0 ? sports.map((item) => item.sport) : [fallbackSport].filter(Boolean),
    links,
    stats: stats.map((stat) => ({
      id: stat.id,
      label: stat.label,
      value: stat.value,
      visible: Boolean(stat.visible),
    })),
  };
}

export function toPerson(row: PersonRow): Person {
  const stored = row.username?.trim().toLowerCase();
  const extras = profileExtrasFor(row.id, row.sport);

  return {
    id: row.id,
    name: row.rawName?.trim() || nameFromEmail(row.email),
    handle: stored || handleFromEmail(row.email),
    school: row.school,
    sport: row.sport,
    sports: extras.sports,
    role: row.role,
    age: row.age,
    position: row.position ?? null,
    classYear: row.classYear ?? null,
    keyStat: row.keyStat ?? null,
    bio: row.bio ?? null,
    avatarUrl: row.avatarUrl ?? null,
    coverUrl: row.coverUrl ?? null,
    pronouns: row.pronouns ?? null,
    city: row.city ?? null,
    heightCm: row.heightCm ?? null,
    weightKg: row.weightKg ?? null,
    jerseyNumber: row.jerseyNumber ?? null,
    organization: row.organization ?? null,
    title: row.title ?? null,
    experienceYears: row.experienceYears ?? null,
    specialties: specialtiesFrom(row.specialties),
    links: extras.links,
    stats: extras.stats,
  };
}

export function getPerson(userId: string): Person | null {
  const row = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from profiles p
       join users u on u.id = p.user_id
       where p.user_id = ?`,
    )
    .get(userId) as PersonRow | undefined;

  return row ? toPerson(row) : null;
}

export type PeopleFilter = {
  /** Case-insensitive sport name. */
  sport?: string;
  role?: AccountRole;
  /** Matches name, school, sport, or handle. */
  query?: string;
  /** Only people the viewer does not follow yet. */
  notFollowing?: boolean;
  /**
   * Leave out minors. Directories are switched off for minors everywhere for
   * now: a searchable list of children is the cheapest possible target list,
   * and ages here are self-declared until real verification exists.
   */
  adultsOnly?: boolean;
};

/** A block in either direction hides both people from each other's lists. */
const NOT_BLOCKED = `and p.user_id not in (
  select blocked_id from blocks where blocker_id = @viewerId
  union
  select blocker_id from blocks where blocked_id = @viewerId
)`;

const NOT_PRIVATE_UNLESS_CONNECTION = `and (
  not exists (
    select 1 from user_settings us
    where us.user_id = p.user_id and us.is_private = 1
  )
  or (
    exists (
      select 1 from follows f1
      where f1.follower_id = @viewerId and f1.following_id = p.user_id
    )
    and exists (
      select 1 from follows f2
      where f2.follower_id = p.user_id and f2.following_id = @viewerId
    )
  )
)`;

function where(viewerId: string, filter: PeopleFilter, excludeViewer: boolean) {
  return {
    sql: `where ${excludeViewer ? "p.user_id != @viewerId" : "1 = 1"}
      ${filter.sport ? "and lower(p.sport) = lower(@sport)" : ""}
      ${filter.role ? "and p.role = @role" : ""}
      ${filter.adultsOnly ? "and p.age >= @adultAge" : ""}
      ${excludeViewer ? NOT_PRIVATE_UNLESS_CONNECTION : ""}
      ${
        filter.query
          ? `and (
               lower(coalesce(p.name, '')) like @query
               or lower(p.school) like @query
               or lower(p.sport) like @query
               or lower(u.email) like @query
             )`
          : ""
      }
      ${NOT_BLOCKED}
      ${
        filter.notFollowing
          ? `and not exists (
               select 1 from follows f
               where f.follower_id = @viewerId and f.following_id = p.user_id
             )`
          : ""
      }`,
    params: {
      viewerId,
      adultAge: ADULT_AGE,
      sport: filter.sport ?? null,
      role: filter.role ?? null,
      query: filter.query ? `%${filter.query.toLowerCase()}%` : null,
    },
  };
}

export function listProfiles(
  viewerId: string,
  filter: PeopleFilter = {},
  limit = 24,
): Person[] {
  const clause = where(viewerId, filter, true);

  const rows = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from profiles p
       join users u on u.id = p.user_id
       ${clause.sql}
       order by p.updated_at desc
       limit @limit`,
    )
    .all({ ...clause.params, limit }) as PersonRow[];

  return rows.map((row) => redactPersonFor(viewerId, toPerson(row)));
}

export function countProfiles(
  viewerId: string,
  filter: PeopleFilter = {},
): number {
  const clause = where(viewerId, filter, true);

  const row = getDb()
    .prepare(
      `select count(*) as total
       from profiles p
       join users u on u.id = p.user_id
       ${clause.sql}`,
    )
    .get(clause.params) as { total: number };

  return row.total;
}

/**
 * People to follow: same sport first, then the most recently active.
 * Minors are excluded for the same reason as the directory — an adult's
 * follow list is the on-ramp to contact.
 */
export function listSuggestions(viewerId: string, limit = 5): Person[] {
  const viewer = getPerson(viewerId);

  const rows = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from profiles p
       join users u on u.id = p.user_id
       where p.user_id != @viewerId
         and p.age >= @adultAge
         ${NOT_BLOCKED}
         and not exists (
           select 1 from user_settings us
           where us.user_id = p.user_id and us.is_private = 1
         )
         and not exists (
           select 1 from follows f
           where f.follower_id = @viewerId and f.following_id = p.user_id
         )
       order by (lower(p.sport) = lower(@sport)) desc, p.updated_at desc
       limit @limit`,
    )
    .all({
      viewerId,
      adultAge: ADULT_AGE,
      sport: viewer?.sport ?? "",
      limit,
    }) as PersonRow[];

  return rows.map((row) => redactPersonFor(viewerId, toPerson(row)));
}

export function listFollowing(viewerId: string, limit = 30): Person[] {
  const rows = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from follows f
       join profiles p on p.user_id = f.following_id
       join users u on u.id = p.user_id
       where f.follower_id = ?
         and f.following_id not in (
           select blocked_id from blocks where blocker_id = ?
           union
           select blocker_id from blocks where blocked_id = ?
         )
       order by f.created_at desc
       limit ?`,
    )
    .all(viewerId, viewerId, viewerId, limit) as PersonRow[];

  return rows.map((row) => redactPersonFor(viewerId, toPerson(row)));
}

export function followCounts(userId: string) {
  const row = getDb()
    .prepare(
      `select
         (select count(*) from follows where following_id = @userId) as followers,
         (select count(*) from follows where follower_id = @userId) as following`,
    )
    .get({ userId }) as { followers: number; following: number };

  return row;
}

export function isFollowing(viewerId: string, userId: string) {
  const row = getDb()
    .prepare(
      "select 1 as yes from follows where follower_id = ? and following_id = ?",
    )
    .get(viewerId, userId) as { yes: number } | undefined;

  return Boolean(row);
}

/** Everyone the viewer follows, as ids — lets lists render follow state. */
export function followingIds(viewerId: string): string[] {
  const rows = getDb()
    .prepare("select following_id as id from follows where follower_id = ?")
    .all(viewerId) as { id: string }[];

  return rows.map((row) => row.id);
}

/**
 * Who may open a profile page. Adults are viewable by any signed-in member.
 * A minor's profile opens only for the minor themselves or for someone with a
 * follow in either direction, so a profile URL is not a back door into the
 * adults-only directory.
 */
export function canViewProfile(viewerId: string, target: Person): boolean {
  if (viewerId === target.id) return true;

  const settings = ensureSettings(target.id);

  // A private account, and every under-18 account, is visible only to
  // approved connections (people who follow each other).
  if (settings.isPrivate || isMinor(target.age)) {
    return areConnections(viewerId, target.id);
  }

  return true;
}

/** Flips the follow state. Returns the state after the change. */
export function toggleFollow(viewerId: string, userId: string) {
  if (viewerId === userId) return { following: false };

  const database = getDb();
  const exists = isFollowing(viewerId, userId);

  if (exists) {
    database
      .prepare("delete from follows where follower_id = ? and following_id = ?")
      .run(viewerId, userId);
    return { following: false };
  }

  database
    .prepare(
      "insert into follows (follower_id, following_id) values (?, ?)",
    )
    .run(viewerId, userId);
  return { following: true };
}
