import { NextResponse } from "next/server";
import {
  endSession,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { EMAIL_PATTERN, normalizeEmail } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type UserRow = { id: string; email: string; passwordHash: string };

async function currentUserRow() {
  const user = await getSessionUser();
  if (!user) return null;
  return getDb()
    .prepare("select id, email, password_hash as passwordHash from users where id = ?")
    .get(user.id) as UserRow | undefined;
}

/**
 * PATCH /api/account — { currentPassword, email?, newPassword? }.
 * Email and password changes both require the current password.
 */
export async function PATCH(request: Request) {
  const row = await currentUserRow();
  if (!row) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with your current password." },
      { status: 400 },
    );
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const currentPassword =
    typeof input.currentPassword === "string" ? input.currentPassword : "";

  if (!currentPassword || !verifyPassword(currentPassword, row.passwordHash)) {
    return NextResponse.json(
      { error: "That password is incorrect.", field: "currentPassword" },
      { status: 403 },
    );
  }

  const database = getDb();
  const hasEmail = "email" in input;
  const hasPassword = "newPassword" in input;

  if (!hasEmail && !hasPassword) {
    return NextResponse.json(
      { error: "Nothing to change." },
      { status: 400 },
    );
  }

  let nextEmail = row.email;

  if (hasEmail) {
    nextEmail = normalizeEmail(input.email);
    if (!EMAIL_PATTERN.test(nextEmail) || nextEmail.length > 254) {
      return NextResponse.json(
        { error: "Enter a valid email address.", field: "email" },
        { status: 400 },
      );
    }

    const taken = database
      .prepare("select 1 as yes from users where email = ? and id != ?")
      .get(nextEmail, row.id) as { yes: number } | undefined;
    if (taken) {
      return NextResponse.json(
        { error: "That email is already in use.", field: "email" },
        { status: 409 },
      );
    }
  }

  let nextPasswordHash: string | null = null;
  if (hasPassword) {
    const newPassword =
      typeof input.newPassword === "string" ? input.newPassword : "";
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Use at least 8 characters for the new password.", field: "newPassword" },
        { status: 400 },
      );
    }
    if (newPassword.length > 200) {
      return NextResponse.json(
        { error: "That password is too long.", field: "newPassword" },
        { status: 400 },
      );
    }
    nextPasswordHash = hashPassword(newPassword);
  }

  if (hasEmail) {
    database
      .prepare("update users set email = ? where id = ?")
      .run(nextEmail, row.id);
  }

  if (nextPasswordHash) {
    database
      .prepare("update users set password_hash = ? where id = ?")
      .run(nextPasswordHash, row.id);
  }

  return NextResponse.json({ ok: true, email: nextEmail });
}

/**
 * DELETE /api/account — { password }. Verifies the password, deletes the
 * account (all rows cascade), and clears the session.
 */
export async function DELETE(request: Request) {
  const row = await currentUserRow();
  if (!row) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send your password to confirm." },
      { status: 400 },
    );
  }

  const password =
    typeof (body as { password?: unknown })?.password === "string"
      ? (body as { password: string }).password
      : "";

  if (!password || !verifyPassword(password, row.passwordHash)) {
    return NextResponse.json(
      { error: "That password is incorrect." },
      { status: 403 },
    );
  }

  getDb().prepare("delete from users where id = ?").run(row.id);
  await endSession();

  return NextResponse.json({ ok: true });
}
