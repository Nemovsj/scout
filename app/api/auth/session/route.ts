import { NextResponse } from "next/server";
import { getProfile, getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ user: null, profile: null });
  }

  return NextResponse.json({ user, profile: getProfile(user.id) });
}
