import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

export const SESSION_COOKIE = "scout_session";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export type AccountRole = "player" | "coach" | "trainer" | "scout";

export type SessionUser = {
  id: string;
  email: string;
};

export type Profile = {
  name: string | null;
  age: number;
  school: string;
  sport: string;
  role: AccountRole;
};

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * scrypt keeps password storage honest without pulling in another dependency.
 * Format: scrypt:<salt hex>:<derived key hex>.
 */
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${key}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, key] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !key) return false;

  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  if (candidate.length !== expected.length) return false;

  return timingSafeEqual(candidate, expected);
}

/** Creates a session row and writes the opaque token to an httpOnly cookie. */
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  getDb()
    .prepare(
      "insert into sessions (token_hash, user_id, expires_at) values (?, ?, ?)",
    )
    .run(sha256(token), userId, expiresAt.toISOString());

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Reads the session cookie and returns the signed-in user, if any. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const database = getDb();
  const row = database
    .prepare(
      `select u.id as id, u.email as email, s.expires_at as expiresAt
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = ?`,
    )
    .get(sha256(token)) as
    | { id: string; email: string; expiresAt: string }
    | undefined;

  if (!row) return null;

  if (new Date(row.expiresAt).getTime() <= Date.now()) {
    database
      .prepare("delete from sessions where token_hash = ?")
      .run(sha256(token));
    return null;
  }

  return { id: row.id, email: row.email };
}

export function getProfile(userId: string): Profile | null {
  const row = getDb()
    .prepare(
      "select name, age, school, sport, role from profiles where user_id = ?",
    )
    .get(userId) as Profile | undefined;

  return row ?? null;
}

/** Removes the session row and clears the cookie. Safe to call when signed out. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;

  if (token) {
    getDb().prepare("delete from sessions where token_hash = ?").run(sha256(token));
  }

  jar.delete(SESSION_COOKIE);
}
