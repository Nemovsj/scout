import { NextResponse } from "next/server";
import { requireApiUser, teamErrorResponse } from "@/lib/team-http";
import { cancelEvent } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/teams/[id]/events/[eventId]/cancel — coaches only. Notifies members. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; eventId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, eventId } = await params;
    const event = await cancelEvent(id, user.id, eventId);
    return NextResponse.json({ event });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
