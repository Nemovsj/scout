import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { toggleShortSave } from "@/lib/shorts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/shorts/:id/save — flips the viewer's save on a sports clip. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const { id } = await params;
  const result = toggleShortSave(id, user.id);

  if (!result) {
    return NextResponse.json(
      { error: "That clip is not available." },
      { status: 404 },
    );
  }

  return NextResponse.json(result);
}
