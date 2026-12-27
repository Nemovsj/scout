import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { toggleShortCommentLike } from "@/lib/shorts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/shorts/:id/comments/:commentId/like — flips a comment like. */
export async function POST(
  _request: Request,
  {
    params,
  }: { params: Promise<{ id: string; commentId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const { id, commentId } = await params;
  const result = toggleShortCommentLike(id, commentId, user.id);

  if (!result) {
    return NextResponse.json(
      { error: "That comment is not available." },
      { status: 404 },
    );
  }

  return NextResponse.json(result);
}
