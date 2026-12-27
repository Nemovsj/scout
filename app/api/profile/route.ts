import { NextResponse } from "next/server";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSettings } from "@/lib/settings";
import {
  getEditableProfile,
  saveProfileBasics,
} from "@/lib/profile";
import { validateProfile } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  return NextResponse.json({
    profile: getProfile(user.id),
    editable: getEditableProfile(user.id),
  });
}

/** Saves onboarding answers. Re-submitting updates the existing profile. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with age, school, sport, and role." },
      { status: 400 },
    );
  }

  const { values, errors } = validateProfile(body);
  if (!values) {
    return NextResponse.json(
      { error: "Check the highlighted answers.", fields: errors },
      { status: 400 },
    );
  }

  const database = getDb();
  database
    .prepare(
      `insert into profiles (user_id, name, age, school, sport, role)
       values (@userId, @name, @age, @school, @sport, @role)
       on conflict (user_id) do update set
         name = excluded.name,
         age = excluded.age,
         school = excluded.school,
         sport = excluded.sport,
         role = excluded.role,
         updated_at = datetime('now')`,
    )
    .run({ userId: user.id, ...values });

  // Keep the multi-sport list in step with the single-sport column.
  database
    .prepare(
      `insert into profile_sports (user_id, sport, position)
       values (?, ?, 0)
       on conflict (user_id, sport) do nothing`,
    )
    .run(user.id, values.sport);

  // Creates default settings once: under-18 profiles start private with
  // messages from approved connections only.
  ensureSettings(user.id);

  return NextResponse.json(
    { ok: true, profile: values, next: "/dashboard" },
    { status: 201 },
  );
}

/**
 * PATCH /api/profile — saves the Edit profile form.
 * Partial updates are allowed; a null photo removes it.
 */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with the fields to change." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Send a JSON body with the fields to change." },
      { status: 400 },
    );
  }

  const result = saveProfileBasics(user.id, body as Record<string, unknown>);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "Check the highlighted fields.", fields: result.errors },
      { status: result.errors.name === "Finish your profile first." ? 409 : 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    editable: getEditableProfile(user.id),
    profile: getProfile(user.id),
  });
}
