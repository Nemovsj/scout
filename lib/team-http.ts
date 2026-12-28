import { NextResponse } from "next/server";
import { getProfile, getSessionUser, type SessionUser } from "@/lib/auth";
import { TeamError } from "@/lib/teams";

/** Signed-in user with a finished profile, or a TeamError the route can return. */
export async function requireApiUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new TeamError("You need to log in.", 401);
  if (!getProfile(user.id)) throw new TeamError("Finish your profile first.", 409);
  return user;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new TeamError("Send a JSON body.", 400);
  }
}

export function teamErrorResponse(error: unknown) {
  if (error instanceof TeamError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("[teams api]", error);
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}
