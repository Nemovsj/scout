import { NextResponse } from "next/server";
import { getProfile, startSession, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { normalizeEmail } from "@/lib/validation";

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

  const input = (body ?? {}) as Record<string, unknown>;
  const email = normalizeEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter your email and password." },
      { status: 400 },
    );
  }

  const user = getDb()
    .prepare("select id, email, password_hash as passwordHash from users where email = ?")
    .get(email) as
    | { id: string; email: string; passwordHash: string }
    | undefined;

  // Same message for unknown email and wrong password so the response cannot
  // be used to discover which emails have accounts.
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "That email and password don't match." },
      { status: 401 },
    );
  }

  await startSession(user.id);
  const profile = getProfile(user.id);

  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email },
    next: profile ? "/dashboard" : "/onboarding",
  });
}
