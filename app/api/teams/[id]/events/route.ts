import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { createEvent, getTeamBundle } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/teams/[id]/events — calendar for active members. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const { events } = getTeamBundle(id, user.id);
    return NextResponse.json({ events });
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** POST /api/teams/[id]/events — coaches only. Notifies all active members. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const event = await createEvent(id, user.id, await readJson(request));
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
