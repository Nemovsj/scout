import { isMinor } from "@/lib/age";
import { getDb } from "@/lib/db";
import type { Person } from "@/lib/people";

/**
 * Account settings and the privacy rules that read them.
 *
 * Everything here is server-side. UI components only reflect these decisions;
 * they never decide who may see a field or message an account.
 */

export const VISIBILITY_VALUES = ["everyone", "connections", "only_me"] as const;
export type Visibility = (typeof VISIBILITY_VALUES)[number];

export const MESSAGE_VALUES = ["everyone", "connections", "nobody"] as const;
export type WhoCanMessage = (typeof MESSAGE_VALUES)[number];
export type WhoCanInteract = WhoCanMessage;

export type ProtectedField =
  | "age"
  | "school"
  | "pronouns"
  | "location"
  | "height"
  | "weight";

export type UserSettings = {
  isPrivate: boolean;
  ageVisibility: Visibility;
  schoolVisibility: Visibility;
  pronounsVisibility: Visibility;
  locationVisibility: Visibility;
  heightVisibility: Visibility;
  weightVisibility: Visibility;
  whoCanMessage: WhoCanMessage;
  whoCanComment: WhoCanInteract;
  whoCanTag: WhoCanInteract;
  messageRequests: boolean;
  notifyFollows: boolean;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyMessages: boolean;
};

type SettingsRow = {
  is_private: number;
  age_visibility: Visibility;
  school_visibility: Visibility;
  pronouns_visibility: Visibility;
  location_visibility: Visibility;
  height_visibility: Visibility;
  weight_visibility: Visibility;
  who_can_message: WhoCanMessage;
  who_can_comment: WhoCanInteract;
  who_can_tag: WhoCanInteract;
  message_requests: number;
  notify_follows: number;
  notify_likes: number;
  notify_comments: number;
  notify_messages: number;
};

const SELECT = `select
  is_private, age_visibility, school_visibility, pronouns_visibility,
  location_visibility, height_visibility, weight_visibility,
  who_can_message, who_can_comment, who_can_tag,
  message_requests, notify_follows, notify_likes, notify_comments, notify_messages
from user_settings where user_id = ?`;

const FIELD_COLUMN: Record<ProtectedField, keyof UserSettings> = {
  age: "ageVisibility",
  school: "schoolVisibility",
  pronouns: "pronounsVisibility",
  location: "locationVisibility",
  height: "heightVisibility",
  weight: "weightVisibility",
};

function toSettings(row: SettingsRow): UserSettings {
  return {
    isPrivate: Boolean(row.is_private),
    ageVisibility: row.age_visibility,
    schoolVisibility: row.school_visibility,
    pronounsVisibility: row.pronouns_visibility,
    locationVisibility: row.location_visibility,
    heightVisibility: row.height_visibility,
    weightVisibility: row.weight_visibility,
    whoCanMessage: row.who_can_message,
    whoCanComment: row.who_can_comment,
    whoCanTag: row.who_can_tag,
    messageRequests: Boolean(row.message_requests),
    notifyFollows: Boolean(row.notify_follows),
    notifyLikes: Boolean(row.notify_likes),
    notifyComments: Boolean(row.notify_comments),
    notifyMessages: Boolean(row.notify_messages),
  };
}

function profileAge(userId: string): number | null {
  const row = getDb()
    .prepare("select age from profiles where user_id = ?")
    .get(userId) as { age: number } | undefined;
  return row?.age ?? null;
}

/** A missing profile or an unreadable age counts as a minor account. */
export function isMinorAccount(userId: string) {
  return isMinor(profileAge(userId));
}

function defaultsFor(minor: boolean) {
  return minor
    ? {
        is_private: 1,
        age_visibility: "connections" as const,
        school_visibility: "connections" as const,
        pronouns_visibility: "connections" as const,
        location_visibility: "connections" as const,
        height_visibility: "connections" as const,
        weight_visibility: "connections" as const,
        who_can_message: "connections" as const,
        who_can_comment: "connections" as const,
        who_can_tag: "connections" as const,
        message_requests: 1,
        notify_follows: 1,
        notify_likes: 1,
        notify_comments: 1,
        notify_messages: 1,
      }
    : {
        is_private: 0,
        age_visibility: "everyone" as const,
        school_visibility: "everyone" as const,
        pronouns_visibility: "everyone" as const,
        location_visibility: "everyone" as const,
        height_visibility: "everyone" as const,
        weight_visibility: "everyone" as const,
        who_can_message: "everyone" as const,
        who_can_comment: "everyone" as const,
        who_can_tag: "everyone" as const,
        message_requests: 1,
        notify_follows: 1,
        notify_likes: 1,
        notify_comments: 1,
        notify_messages: 1,
      };
}

/**
 * Returns the user's settings. Missing rows are created with safe defaults:
 * under-18 accounts start private, with messages from approved connections
 * only, and age, school, pronouns, location, height and weight visible to
 * those connections only.
 */
export function ensureSettings(userId: string): UserSettings {
  const database = getDb();
  let row = database.prepare(SELECT).get(userId) as SettingsRow | undefined;

  if (!row) {
    const defaults = defaultsFor(isMinorAccount(userId));
    database
      .prepare(
        `insert into user_settings (
           user_id, is_private, age_visibility, school_visibility,
           pronouns_visibility, location_visibility, height_visibility,
           weight_visibility, who_can_message, who_can_comment, who_can_tag,
           message_requests, notify_follows, notify_likes, notify_comments,
           notify_messages
         ) values (
           @userId, @is_private, @age_visibility, @school_visibility,
           @pronouns_visibility, @location_visibility, @height_visibility,
           @weight_visibility, @who_can_message, @who_can_comment, @who_can_tag,
           @message_requests, @notify_follows, @notify_likes, @notify_comments,
           @notify_messages
         ) on conflict (user_id) do nothing`,
      )
      .run({ userId, ...defaults });

    row = database.prepare(SELECT).get(userId) as SettingsRow | undefined;
  }

  if (!row) {
    return toSettings(defaultsFor(isMinorAccount(userId)) as unknown as SettingsRow);
  }

  const settings = toSettings(row);

  // Old rows may hold values that the current minor rules do not allow.
  if (isMinorAccount(userId)) {
    const minor = defaultsFor(true);
    if (settings.whoCanMessage === "everyone") {
      settings.whoCanMessage = minor.who_can_message;
    }
    if (settings.whoCanComment === "everyone") {
      settings.whoCanComment = minor.who_can_comment;
    }
    if (settings.whoCanTag === "everyone") {
      settings.whoCanTag = minor.who_can_tag;
    }
    for (const key of [
      "ageVisibility",
      "schoolVisibility",
      "pronounsVisibility",
      "locationVisibility",
      "heightVisibility",
      "weightVisibility",
    ] as const) {
      if (settings[key] === "everyone") settings[key] = "connections";
    }
  }

  return settings;
}

/**
 * Merges a validated patch and writes it. Minor accounts keep
 * who_can_message = "connections" and cannot open protected fields to
 * everyone, no matter what is sent.
 */
export function updateSettings(
  userId: string,
  patch: Partial<UserSettings>,
): UserSettings {
  const current = ensureSettings(userId);
  const next: UserSettings = { ...current, ...patch };

  if (isMinorAccount(userId)) {
    next.whoCanMessage = "connections";
    if (next.whoCanComment === "everyone") next.whoCanComment = "connections";
    if (next.whoCanTag === "everyone") next.whoCanTag = "connections";
    for (const key of [
      "ageVisibility",
      "schoolVisibility",
      "pronounsVisibility",
      "locationVisibility",
      "heightVisibility",
      "weightVisibility",
    ] as const) {
      if (next[key] === "everyone") next[key] = "connections";
    }
  }

  getDb()
    .prepare(
      `update user_settings set
         is_private = @isPrivate,
         age_visibility = @ageVisibility,
         school_visibility = @schoolVisibility,
         pronouns_visibility = @pronounsVisibility,
         location_visibility = @locationVisibility,
         height_visibility = @heightVisibility,
         weight_visibility = @weightVisibility,
         who_can_message = @whoCanMessage,
         who_can_comment = @whoCanComment,
         who_can_tag = @whoCanTag,
         message_requests = @messageRequests,
         notify_follows = @notifyFollows,
         notify_likes = @notifyLikes,
         notify_comments = @notifyComments,
         notify_messages = @notifyMessages,
         updated_at = datetime('now')
       where user_id = @userId`,
    )
    .run({
      userId,
      isPrivate: next.isPrivate ? 1 : 0,
      ageVisibility: next.ageVisibility,
      schoolVisibility: next.schoolVisibility,
      pronounsVisibility: next.pronounsVisibility,
      locationVisibility: next.locationVisibility,
      heightVisibility: next.heightVisibility,
      weightVisibility: next.weightVisibility,
      whoCanMessage: next.whoCanMessage,
      whoCanComment: next.whoCanComment,
      whoCanTag: next.whoCanTag,
      messageRequests: next.messageRequests ? 1 : 0,
      notifyFollows: next.notifyFollows ? 1 : 0,
      notifyLikes: next.notifyLikes ? 1 : 0,
      notifyComments: next.notifyComments ? 1 : 0,
      notifyMessages: next.notifyMessages ? 1 : 0,
    });

  return ensureSettings(userId);
}

/** One-directional follow check (no privacy logic). */
export function follows(followerId: string, followingId: string) {
  const row = getDb()
    .prepare(
      "select 1 as yes from follows where follower_id = ? and following_id = ?",
    )
    .get(followerId, followingId) as { yes: number } | undefined;
  return Boolean(row);
}

/** Approved connections: both people follow each other. */
export function areConnections(a: string, b: string) {
  if (a === b) return false;
  return follows(a, b) && follows(b, a);
}

/**
 * Whether the viewer may see one protected field of the target profile.
 * "connections" means mutual follows. Under-18 accounts never show these
 * fields to people they have not approved, even if a stored setting says
 * "everyone".
 */
export function canSeeField(
  viewerId: string,
  targetId: string,
  field: ProtectedField,
) {
  if (viewerId === targetId) return true;

  const targetAge = profileAge(targetId);
  const targetIsMinor = isMinor(targetAge);

  if (targetIsMinor && !areConnections(viewerId, targetId)) {
    return false;
  }

  const settings = ensureSettings(targetId);
  const visibility = settings[FIELD_COLUMN[field]] as Visibility;

  if (visibility === "everyone") return true;
  if (visibility === "only_me") return false;
  return areConnections(viewerId, targetId);
}

/** Removes hidden personal fields before data reaches a viewer. */
export function redactPersonFor(
  viewerId: string,
  person: Person,
): Person {
  if (viewerId === person.id) return person;

  const ageVisible = canSeeField(viewerId, person.id, "age");
  const schoolVisible = canSeeField(viewerId, person.id, "school");
  const pronounsVisible = canSeeField(viewerId, person.id, "pronouns");
  const locationVisible = canSeeField(viewerId, person.id, "location");
  const heightVisible = canSeeField(viewerId, person.id, "height");
  const weightVisible = canSeeField(viewerId, person.id, "weight");

  const stats = person.stats?.filter((stat) => stat.visible !== false);

  return {
    ...person,
    age: ageVisible ? person.age : 0,
    school: schoolVisible ? person.school : "",
    pronouns: pronounsVisible ? (person.pronouns ?? null) : null,
    city: locationVisible ? (person.city ?? null) : null,
    heightCm: heightVisible ? (person.heightCm ?? null) : null,
    weightKg: weightVisible ? (person.weightKg ?? null) : null,
    stats,
  };
}
