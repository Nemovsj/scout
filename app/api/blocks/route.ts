import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { blockUser, unblockUser } from "@/lib/safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/blocks — { userId, blocked? } toggles a block.
 *
 * A block is symmetric in effect: neither person can message or see the
 * other's posts afterwards. Children (and parents acting on their behalf)
 * need an immediate way to stop contact without waiting for a moderator.
 */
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
      { error: "Send a JSON body with userId." },
      { status: 400 },
    );
  }

  const input = (body ?? {}) as { userId?: unknown; blocked?: unknown };
  const userId = typeof input.userId === "string" ? input.userId : "";

  if (!userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  if (userId === user.id) {
    return NextResponse.json(
      { error: "You cannot block yourself." },
      { status: 400 },
    );
  }

  if (!getPerson(userId)) {
    return NextResponse.json({ error: "That member was not found." }, { status: 404 });
  }

  if (input.blocked === false) {
    return NextResponse.json(unblockUser(user.id, userId));
  }

  return NextResponse.json(blockUser(user.id, userId));
}
