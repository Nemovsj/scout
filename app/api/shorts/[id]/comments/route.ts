import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import {
  canViewShort,
  countShortComments,
  createShortComment,
  listShortComments,
} from "@/lib/shorts";
import { canInteract } from "@/lib/safety";
import { validateShortComment } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/shorts/:id/comments — threaded comments for one clip. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const { id } = await params;
  if (!canViewShort(id, user.id)) {
    return NextResponse.json(
      { error: "That clip is not available." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    comments: listShortComments(id, user.id),
    total: countShortComments(id),
  });
}

/** POST /api/shorts/:id/comments — { body?, image?, parentId? }. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with your comment." },
      { status: 400 },
    );
  }

  const input = (payload ?? {}) as Record<string, unknown>;
  const { values, errors } = validateShortComment(input);
  if (!values) {
    return NextResponse.json(
      { error: Object.values(errors)[0] ?? "Check the comment.", fields: errors },
      { status: 400 },
    );
  }

  const { id } = await params;
  const parentId =
    typeof input.parentId === "string" && input.parentId.trim()
      ? input.parentId.trim()
      : null;

  const author = getDb()
    .prepare("select user_id as authorId from shorts where id = ?")
    .get(id) as { authorId: string } | undefined;

  if (!author) {
    return NextResponse.json(
      { error: "That clip or thread is not available." },
      { status: 404 },
    );
  }

  const decision = canInteract(user.id, author.authorId, "comment");
  if (!decision.allowed) {
    return NextResponse.json(
      { error: decision.reason ?? "You cannot comment on this clip." },
      { status: 403 },
    );
  }

  const commentId = createShortComment({
    shortId: id,
    userId: user.id,
    body: values.body,
    image: values.image,
    parentId,
  });

  if (!commentId) {
    return NextResponse.json(
      { error: "That clip or thread is not available." },
      { status: 404 },
    );
  }
  if (author) {
    createNotification({ userId: author.authorId, type: "comment", actorId: user.id, entityId: commentId });
  }

  return NextResponse.json(
    {
      ok: true,
      id: commentId,
      comments: listShortComments(id, user.id),
      total: countShortComments(id),
    },
    { status: 201 },
  );
}
