import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createStory, listStories } from "@/lib/social";
import { STORY_THEMES } from "@/lib/themes";
import { validateStory } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const THEME_IDS = STORY_THEMES.map((theme) => theme.id);

/** GET /api/stories — active stories (last 24 hours), grouped by author. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  return NextResponse.json({ stories: listStories(user.id) });
}

/** POST /api/stories — { caption, theme, image? }. */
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
      { error: "Send a JSON body with a caption and theme." },
      { status: 400 },
    );
  }

  const { values, errors } = validateStory(body, THEME_IDS);
  if (!values) {
    return NextResponse.json(
      { error: "Check your story.", fields: errors },
      { status: 400 },
    );
  }

  const id = createStory({ userId: user.id, ...values });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
