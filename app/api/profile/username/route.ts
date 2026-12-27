import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isUsernameAvailable, USERNAME_PATTERN } from "@/lib/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/profile/username?username=foo — live availability check. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const raw = new URL(request.url).searchParams.get("username") ?? "";
  const username = raw.trim().replace(/^@/, "").toLowerCase();

  if (!USERNAME_PATTERN.test(username)) {
    return NextResponse.json({
      username,
      available: false,
      reason: "Use 3–20 lowercase letters, numbers, dots, or underscores.",
    });
  }

  const available = isUsernameAvailable(username, user.id);
  return NextResponse.json({
    username,
    available,
    reason: available ? undefined : "That username is already taken.",
  });
}
