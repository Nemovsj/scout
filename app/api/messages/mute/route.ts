import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { setConversationMuted } from "@/lib/social";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/messages/mute — { userId, muted } mutes or unmutes one thread. */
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
      { error: "Send a JSON body with userId and muted." },
      { status: 400 },
    );
  }

  const input = (body ?? {}) as { userId?: unknown; muted?: unknown };
  const userId = typeof input.userId === "string" ? input.userId : "";

  if (!userId || userId === user.id || !getPerson(userId)) {
    return NextResponse.json(
      { error: "Choose a member to mute." },
      { status: 400 },
    );
  }

  const muted = Boolean(input.muted);
  setConversationMuted(user.id, userId, muted);

  return NextResponse.json({ ok: true, muted });
}
