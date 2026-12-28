import { NextResponse } from "next/server";
import { requireApiUser, teamErrorResponse } from "@/lib/team-http";
import { revokeInvite } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** DELETE /api/teams/[id]/invites/[inviteId] — coaches only. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; inviteId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, inviteId } = await params;
    return NextResponse.json(revokeInvite(id, user.id, inviteId));
  } catch (error) {
    return teamErrorResponse(error);
  }
}
