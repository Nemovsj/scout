import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { getPerson } from "@/lib/people";
import { checkMessaging } from "@/lib/safety";
import { redactPersonFor } from "@/lib/settings";
import { listThread, sendMessage } from "@/lib/social";
import { validateMessage } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/messages?with=<userId> — the thread with one member.
 *
 * Reads go through the same safety gate as writes. Otherwise a minor could
 * still be *reachable* by anyone who guesses an id, even if sending was
 * blocked.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const otherId = new URL(request.url).searchParams.get("with") ?? "";
  if (!otherId) {
    return NextResponse.json({ error: "Choose someone to message." }, { status: 400 });
  }

  const decision = checkMessaging(user.id, otherId);
  if (!decision.allowed) {
    const status = getPerson(otherId) ? 403 : 404;
    return NextResponse.json({ error: decision.reason }, { status });
  }

  const person = getPerson(otherId);
  if (!person) {
    return NextResponse.json({ error: "That member was not found." }, { status: 404 });
  }

  return NextResponse.json({
    person: redactPersonFor(user.id, person),
    messages: listThread(user.id, otherId),
  });
}

/** POST /api/messages — { to, body }. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with to and body." },
      { status: 400 },
    );
  }

  const input = (payload ?? {}) as Record<string, unknown>;
  const to = typeof input.to === "string" ? input.to : "";

  if (!to) {
    return NextResponse.json({ error: "Choose someone to message." }, { status: 400 });
  }

  const decision = checkMessaging(user.id, to);
  if (!decision.allowed) {
    const status = getPerson(to) ? 403 : 404;
    return NextResponse.json({ error: decision.reason }, { status });
  }

  const { values, errors } = validateMessage(input);
  if (!values) {
    return NextResponse.json(
      { error: "Check your message.", fields: errors },
      { status: 400 },
    );
  }

  const id = sendMessage({ from: user.id, to, body: values.body });
  createNotification({ userId: to, type: "message", actorId: user.id, entityId: id });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
