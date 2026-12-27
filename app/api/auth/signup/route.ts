import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, startSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { validateSignup } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with email and password." },
      { status: 400 },
    );
  }

  const { values, errors } = validateSignup(body);
  if (!values) {
    return NextResponse.json(
      { error: "Check the highlighted fields.", fields: errors },
      { status: 400 },
    );
  }

  const database = getDb();
  const existing = database
    .prepare("select id from users where email = ?")
    .get(values.email);

  if (existing) {
    return NextResponse.json(
      {
        error: "An account with that email already exists. Log in instead.",
        fields: { email: "That email is already registered." },
      },
      { status: 409 },
    );
  }

  const userId = randomUUID();
  database
    .prepare("insert into users (id, email, password_hash) values (?, ?, ?)")
    .run(userId, values.email, hashPassword(values.password));

  await startSession(userId);

  return NextResponse.json(
    { ok: true, user: { id: userId, email: values.email }, next: "/onboarding" },
    { status: 201 },
  );
}
