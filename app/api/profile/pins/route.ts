import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listPinnedPostIds, togglePin } from "@/lib/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/profile/pins — { postId }. Pins or unpins one of your own posts. */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a post to pin." }, { status: 400 });
  }

  const postId =
    typeof (body as { postId?: unknown })?.postId === "string"
      ? (body as { postId: string }).postId
      : "";

  if (!postId) {
    return NextResponse.json({ error: "Send a post to pin." }, { status: 400 });
  }

  const result = togglePin(user.id, postId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    pinned: Boolean(result.pinned),
    pinnedIds: listPinnedPostIds(user.id),
  });
}
