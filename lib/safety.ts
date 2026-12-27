import { randomUUID } from "node:crypto";
import { isMinor } from "@/lib/age";
import { getDb } from "@/lib/db";
import { getPerson, isFollowing, toPerson, PERSON_SELECT, type Person, type PersonRow } from "@/lib/people";
import { areConnections, ensureSettings } from "@/lib/settings";
import type { ReportReason } from "@/lib/report-reasons";

/**
 * Minor-safety rules for the social layer.
 *
 * These live in one place on purpose: every check is server-side, and the UI
 * only reflects what this module decides. When a rule is ambiguous the
 * stricter reading wins, because the users here are mostly 13–17 and age is
 * self-declared until real verification exists.
 *
 * Nothing in this file is a substitute for a verified identity. Ages come from
 * the onboarding form and can be edited, so treat these rules as fencing, not
 * as proof.
 */

export { ADULT_AGE, isMinor } from "@/lib/age";

export {
  REPORT_REASONS,
  isReportReason,
  type ReportReason,
} from "@/lib/report-reasons";

export type SafetyDecision = {
  allowed: boolean;
  reason?: string;
};

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

export function hasBlocked(blockerId: string, blockedId: string) {
  const row = getDb()
    .prepare("select 1 as yes from blocks where blocker_id = ? and blocked_id = ?")
    .get(blockerId, blockedId) as { yes: number } | undefined;

  return Boolean(row);
}

/** True when either person has blocked the other. */
export function isBlockedBetween(a: string, b: string) {
  return hasBlocked(a, b) || hasBlocked(b, a);
}

/** Everyone the viewer has blocked, plus everyone who blocked the viewer. */
export function blockedIds(viewerId: string): string[] {
  const rows = getDb()
    .prepare(
      `select blocked_id as id from blocks where blocker_id = @viewerId
       union
       select blocker_id as id from blocks where blocked_id = @viewerId`,
    )
    .all({ viewerId }) as { id: string }[];

  return rows.map((row) => row.id);
}

export function blockUser(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) return { blocked: false };

  getDb()
    .prepare(
      `insert into blocks (blocker_id, blocked_id) values (?, ?)
       on conflict (blocker_id, blocked_id) do nothing`,
    )
    .run(blockerId, blockedId);

  return { blocked: true };
}

export function unblockUser(blockerId: string, blockedId: string) {
  getDb()
    .prepare("delete from blocks where blocker_id = ? and blocked_id = ?")
    .run(blockerId, blockedId);

  return { blocked: false };
}

/** People the viewer has blocked, for Settings → Messaging. */
export function listBlockedByViewer(viewerId: string): Person[] {
  const rows = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from blocks b
       join profiles p on p.user_id = b.blocked_id
       join users u on u.id = p.user_id
       where b.blocker_id = @viewerId
       order by b.created_at desc`,
    )
    .all({ viewerId }) as PersonRow[];

  return rows.map(toPerson);
}

/* ------------------------------------------------------------------ */
/* Who may message whom                                                */
/* ------------------------------------------------------------------ */

/**
 * The single gate for every conversation. Applied on both read and write, so a
 * crafted request cannot skip the UI.
 *
 * Rules, in order:
 *  1. Nobody messages themselves.
 *  2. A block in either direction ends the conversation.
 *  3. If either person is under 18, they must be approved connections (both
 *     follow each other). An adult a minor has not approved cannot message
 *     them, and a minor cannot start a thread with an adult who has not
 *     approved them.
 *  4. The recipient's Messaging settings decide who else may write: everyone,
 *     only people they follow, or nobody. With message requests off, people
 *     the recipient does not follow cannot start a conversation.
 */
export function checkMessaging(viewerId: string, otherId: string): SafetyDecision {
  if (viewerId === otherId) {
    return { allowed: false, reason: "You cannot message yourself." };
  }

  if (isBlockedBetween(viewerId, otherId)) {
    return {
      allowed: false,
      reason: "This conversation is not available.",
    };
  }

  const viewer = getPerson(viewerId);
  const other = getPerson(otherId);

  if (!other) {
    return { allowed: false, reason: "That member was not found." };
  }

  if (!viewer) {
    return {
      allowed: false,
      reason: "Finish your profile before sending messages.",
    };
  }

  if (isMinor(viewer.age) || isMinor(other.age)) {
    if (!areConnections(viewerId, otherId)) {
      return {
        allowed: false,
        reason:
          "Under-18 accounts can only message approved connections. You both need to follow each other first.",
      };
    }
  }

  const settings = ensureSettings(otherId);

  if (settings.whoCanMessage === "nobody") {
    return {
      allowed: false,
      reason: "This member is not accepting messages right now.",
    };
  }

  const recipientFollowsSender = isFollowing(otherId, viewerId);

  if (
    (settings.whoCanMessage === "connections" && !recipientFollowsSender) ||
    (!settings.messageRequests && !recipientFollowsSender)
  ) {
    return {
      allowed: false,
      reason: "This member only accepts messages from people they follow.",
    };
  }

  return { allowed: true };
}

/* ------------------------------------------------------------------ */
/* Comments and tags                                                   */
/* ------------------------------------------------------------------ */

export type InteractionKind = "comment" | "tag";

/**
 * Gate for comments and tags. Settings decide everyone / connections /
 * nobody. When either person is under 18, approved connections are required,
 * even if a stored setting says everyone.
 */
export function canInteract(
  viewerId: string,
  targetId: string,
  kind: InteractionKind,
): SafetyDecision {
  if (viewerId === targetId) return { allowed: true };

  if (isBlockedBetween(viewerId, targetId)) {
    return { allowed: false, reason: "This account is not available." };
  }

  const viewer = getPerson(viewerId);
  const target = getPerson(targetId);
  if (!target) return { allowed: false, reason: "That member was not found." };
  if (!viewer) return { allowed: false, reason: "Finish your profile first." };

  if (isMinor(viewer.age) || isMinor(target.age)) {
    if (!areConnections(viewerId, targetId)) {
      return {
        allowed: false,
        reason:
          "Under-18 accounts can comment and tag with approved connections only.",
      };
    }
  }

  const settings = ensureSettings(targetId);
  const setting =
    kind === "comment" ? settings.whoCanComment : settings.whoCanTag;

  if (setting === "nobody") {
    return {
      allowed: false,
      reason:
        kind === "comment"
          ? "This member is not accepting comments right now."
          : "This member is not accepting tags right now.",
    };
  }

  if (setting === "connections" && !areConnections(viewerId, targetId)) {
    return {
      allowed: false,
      reason: "This member only allows people they follow back.",
    };
  }

  return { allowed: true };
}

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */

export type ReportInput = {
  reporterId: string;
  targetUserId: string | null;
  targetKind: "user" | "message" | "post";
  targetId: string | null;
  reason: ReportReason;
  note: string | null;
};

/**
 * Reports are recorded for a human to review. They never trigger an automatic
 * punishment — a false positive against a child is worse than a delay.
 */
export function createReport(input: ReportInput) {
  const id = randomUUID();

  getDb()
    .prepare(
      `insert into reports
         (id, reporter_id, target_user_id, target_kind, target_id, reason, note)
       values
         (@id, @reporterId, @targetUserId, @targetKind, @targetId, @reason, @note)`,
    )
    .run({
      id,
      reporterId: input.reporterId,
      targetUserId: input.targetUserId,
      targetKind: input.targetKind,
      targetId: input.targetId,
      reason: input.reason,
      note: input.note,
    });

  return id;
}

export function countOpenReports() {
  const row = getDb()
    .prepare("select count(*) as total from reports where status = 'open'")
    .get() as { total: number };

  return row.total;
}
