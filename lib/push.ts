import { randomUUID } from "node:crypto";
// web-push v4 is an ES module with named exports only (no default export).
import * as webpush from "web-push";
import { getDb } from "@/lib/db";

/**
 * Web push for team notifications.
 *
 * Requires VAPID keys (see .env.example). Without keys the app still records
 * in-app notifications and simply skips the push step. Delivery only works on
 * HTTPS (or localhost) with the production service worker registered, and on
 * iPhone only after the app is added to the home screen (iOS 16.4+).
 */

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

function vapidConfig() {
  return {
    publicKey: (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim(),
    privateKey: (process.env.VAPID_PRIVATE_KEY ?? "").trim(),
    subject:
      (process.env.VAPID_SUBJECT ?? "").trim() || "mailto:admin@example.com",
  };
}

export function getPushPublicKey() {
  return vapidConfig().publicKey;
}

export function pushConfigured() {
  const config = vapidConfig();
  return Boolean(config.publicKey && config.privateKey);
}

export function isValidPushSubscription(
  value: unknown,
): value is PushSubscriptionInput {
  if (!value || typeof value !== "object") return false;
  const sub = value as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  if (typeof sub.endpoint !== "string" || sub.endpoint.length > 2048) return false;
  try {
    const url = new URL(sub.endpoint);
    if (url.protocol !== "https:") return false;
  } catch {
    return false;
  }
  const p256dh = sub.keys?.p256dh;
  const auth = sub.keys?.auth;
  if (typeof p256dh !== "string" || p256dh.length < 16 || p256dh.length > 512) {
    return false;
  }
  if (typeof auth !== "string" || auth.length < 8 || auth.length > 256) return false;
  return true;
}

/** Stores (or re-assigns) a browser push subscription for one user. */
export function savePushSubscription(userId: string, input: PushSubscriptionInput) {
  getDb()
    .prepare(
      `insert into push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at)
       values (?, ?, ?, ?, ?, ?)
       on conflict (endpoint) do update set
         user_id = excluded.user_id,
         p256dh = excluded.p256dh,
         auth = excluded.auth,
         created_at = excluded.created_at`,
    )
    .run(
      `push_${randomUUID()}`,
      userId,
      input.endpoint,
      input.keys.p256dh,
      input.keys.auth,
      new Date().toISOString(),
    );
}

export function deletePushSubscription(userId: string, endpoint: string) {
  getDb()
    .prepare("delete from push_subscriptions where user_id = ? and endpoint = ?")
    .run(userId, endpoint);
}

/**
 * Sends one payload to every stored subscription of the given users.
 * Expired subscriptions (404/410 from the push service) are deleted.
 * Errors never bubble up: a failed push must not undo the team action.
 */
export async function sendPushToUsers(userIds: string[], payload: PushPayload) {
  const config = vapidConfig();
  const recipients = [...new Set(userIds)].filter(Boolean);
  if (!recipients.length || !config.publicKey || !config.privateKey) {
    return { sent: 0, skipped: true };
  }

  const placeholders = recipients.map(() => "?").join(", ");
  const rows = getDb()
    .prepare(
      `select id, endpoint, p256dh, auth from push_subscriptions
       where user_id in (${placeholders})`,
    )
    .all(...recipients) as {
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }[];

  if (!rows.length) return { sent: 0, skipped: false };

  try {
    webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
  } catch (error) {
    console.warn("[push] VAPID config rejected:", (error as Error).message);
    return { sent: 0, skipped: true };
  }

  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          },
          body,
          { TTL: 60 * 60, timeout: 4000 },
        );
        return true;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          getDb()
            .prepare("delete from push_subscriptions where id = ?")
            .run(row.id);
        } else {
          console.warn(
            "[push] delivery failed:",
            statusCode ?? (error as Error).message,
          );
        }
        return false;
      }
    }),
  );

  return {
    sent: results.filter((result) => result.status === "fulfilled" && result.value)
      .length,
    skipped: false,
  };
}
