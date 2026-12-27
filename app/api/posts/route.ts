import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createPost, listFeed } from "@/lib/social";
import { validatePost } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/posts — the signed-in feed, newest first. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  return NextResponse.json({ posts: listFeed(user.id, 40) });
}

/** POST /api/posts — { body, image? }. */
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
      { error: "Send a JSON body with your post text." },
      { status: 400 },
    );
  }

  const { values, errors } = validatePost(body);
  if (!values) {
    return NextResponse.json(
      { error: "Check the post.", fields: errors },
      { status: 400 },
    );
  }

  const id = createPost({
    userId: user.id,
    body: values.body,
    image: values.image,
    video: values.video,
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
