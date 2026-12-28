import { NextResponse } from "next/server";
import { requireApiUser, teamErrorResponse } from "@/lib/team-http";
import { removeMessage } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** DELETE /api/teams/[id]/messages/[messageId] — coaches only (soft delete). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; messageId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, messageId } = await params;
    return NextResponse.json(removeMessage(id, user.id, messageId));
  } catch (error) {
    return teamErrorResponse(error);
  }
}
