import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { updateEvent } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/teams/[id]/events/[eventId] — coaches only. Notifies members. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; eventId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, eventId } = await params;
    const event = await updateEvent(id, user.id, eventId, await readJson(request));
    return NextResponse.json({ event });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
