import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { toggleLike } from "@/lib/social";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/posts/:id/like — flips the viewer's like. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const { id } = await params;
  const result = toggleLike(id, user.id);

  if (!result) {
    return NextResponse.json({ error: "That post no longer exists." }, { status: 404 });
  }

  if (result.liked) {
    const author = getDb()
      .prepare("select user_id as authorId from posts where id = ?")
      .get(id) as { authorId: string } | undefined;
    if (author) {
      createNotification({ userId: author.authorId, type: "like", actorId: user.id, entityId: id });
    }
  }

  return NextResponse.json(result);
}
