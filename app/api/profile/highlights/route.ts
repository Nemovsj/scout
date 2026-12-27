import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteHighlight, listHighlights, saveHighlight } from "@/lib/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/profile/highlights — create or update a highlight collection. */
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
      { error: "Send a highlight name and cover." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Send a highlight name and cover." },
      { status: 400 },
    );
  }

  const result = saveHighlight(user.id, body as Record<string, unknown>);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "Check the highlight.", fields: result.errors },
      { status: 400 },
    );
  }

  return NextResponse.json(
    { ok: true, highlight: result.highlight, highlights: listHighlights(user.id) },
    { status: 201 },
  );
}

/** DELETE /api/profile/highlights — { id }. */
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a highlight to remove." }, { status: 400 });
  }

  const id =
    typeof (body as { id?: unknown })?.id === "string"
      ? (body as { id: string }).id
      : "";

  if (!id || !deleteHighlight(user.id, id)) {
    return NextResponse.json({ error: "That highlight was not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, highlights: listHighlights(user.id) });
}
