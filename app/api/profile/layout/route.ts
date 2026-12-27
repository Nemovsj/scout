import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEditableProfile, saveLayout } from "@/lib/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/profile/layout — section order/visibility and stat order/visibility. */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with your layout." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Send a JSON body with your layout." }, { status: 400 });
  }

  const result = saveLayout(user.id, body as Record<string, unknown>);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "Check the layout.", fields: result.errors },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, editable: getEditableProfile(user.id) });
}
