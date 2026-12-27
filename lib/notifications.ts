import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { ensureSettings, type UserSettings } from "@/lib/settings";

export type NotificationType = "follow" | "like" | "comment" | "message";

const PREF_KEY: Record<NotificationType, keyof UserSettings> = {
  follow: "notifyFollows",
  like: "notifyLikes",
  comment: "notifyComments",
  message: "notifyMessages",
};

/**
 * Records a notification when the recipient has that type switched on in
 * Settings → Notifications. Follow, like, comment and message routes call this
 * after the action succeeds. A muted conversation never notifies.
 */
export function createNotification({
  userId,
  type,
  actorId,
  entityId,
}: {
  userId: string;
  type: NotificationType;
  actorId: string;
  entityId?: string | null;
}) {
  if (!userId || userId === actorId) return;

  const settings = ensureSettings(userId);
  if (!settings[PREF_KEY[type]]) return;

  if (type === "message") {
    const muted = getDb()
      .prepare(
        "select 1 as yes from conversation_prefs where user_id = ? and other_id = ? and muted = 1",
      )
      .get(userId, actorId) as { yes: number } | undefined;
    if (muted) return;
  }

  getDb()
    .prepare(
      `insert into notifications (id, user_id, type, actor_id, entity_id)
       values (?, ?, ?, ?, ?)`,
    )
    .run(randomUUID(), userId, type, actorId, entityId ?? null);
}
