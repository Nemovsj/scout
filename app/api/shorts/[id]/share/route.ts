import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { recordShortShare } from "@/lib/shorts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/shorts/:id/share — { to } records sharing a clip with a member. */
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
      { error: "Send a JSON body with the person to share with." },
      { status: 400 },
    );
  }

  const input = (payload ?? {}) as Record<string, unknown>;
  const to = typeof input.to === "string" ? input.to.trim() : "";

  if (!to) {
    return NextResponse.json(
      { error: "Choose someone to share with." },
      { status: 400 },
    );
  }

  const { id } = await params;
  const result = recordShortShare(id, user.id, to);

  if (!result) {
    return NextResponse.json(
      { error: "That share is not available." },
      { status: 404 },
    );
  }

  return NextResponse.json(result);
}
