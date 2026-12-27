import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getPerson } from "@/lib/people";
import { canInteract, isBlockedBetween } from "@/lib/safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/posts/:id/tags — { userId }. Tags a member in your own post. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Say who to tag." }, { status: 400 });
  }

  const targetId =
    typeof (body as { userId?: unknown })?.userId === "string"
      ? (body as { userId: string }).userId
      : "";

  if (!targetId) {
    return NextResponse.json({ error: "Say who to tag." }, { status: 400 });
  }

  const { id } = await params;
  const database = getDb();
  const post = database
    .prepare("select user_id as authorId from posts where id = ?")
    .get(id) as { authorId: string } | undefined;

  if (!post) {
    return NextResponse.json({ error: "That post was not found." }, { status: 404 });
  }
  if (post.authorId !== user.id) {
    return NextResponse.json(
      { error: "You can only tag people in your own posts." },
      { status: 403 },
    );
  }
  if (targetId === user.id) {
    return NextResponse.json({ error: "You cannot tag yourself." }, { status: 400 });
  }
  if (!getPerson(targetId) || isBlockedBetween(user.id, targetId)) {
    return NextResponse.json({ error: "That member was not found." }, { status: 404 });
  }

  const decision = canInteract(user.id, targetId, "tag");
  if (!decision.allowed) {
    return NextResponse.json(
      { error: decision.reason ?? "You cannot tag this member." },
      { status: 403 },
    );
  }

  database
    .prepare(
      `insert into post_tags (post_id, user_id) values (?, ?)
       on conflict (post_id, user_id) do nothing`,
    )
    .run(id, targetId);

  return NextResponse.json({ ok: true }, { status: 201 });
}
