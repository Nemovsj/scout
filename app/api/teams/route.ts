import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { createTeam, listTeamsForUser } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/teams — my active teams and my waiting requests. */
export async function GET() {
  try {
    const user = await requireApiUser();
    return NextResponse.json(listTeamsForUser(user.id));
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** POST /api/teams — { name, sport? }. The creator becomes head coach. */
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const team = createTeam(user.id, await readJson(request));
    return NextResponse.json({ team }, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
