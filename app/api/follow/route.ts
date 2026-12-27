import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { getPerson, toggleFollow } from "@/lib/people";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/follow — { userId } flips the follow state for that member. */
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

  const userId =
    typeof (body as { userId?: unknown })?.userId === "string"
      ? ((body as { userId: string }).userId)
      : "";

  if (!userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  if (userId === user.id) {
    return NextResponse.json(
      { error: "You cannot follow yourself." },
      { status: 400 },
    );
  }

  if (!getPerson(userId)) {
    return NextResponse.json({ error: "That member was not found." }, { status: 404 });
  }

  const result = toggleFollow(user.id, userId);
  if (result.following) {
    createNotification({ userId, type: "follow", actorId: user.id, entityId: user.id });
  }
  return NextResponse.json(result);
}
