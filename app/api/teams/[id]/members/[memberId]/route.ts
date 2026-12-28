import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { changeMemberRole, removeMember } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/teams/[id]/members/[memberId] — { role } coaches only. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await params;
    return NextResponse.json(
      changeMemberRole(id, user.id, memberId, await readJson(request)),
    );
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** DELETE /api/teams/[id]/members/[memberId] — remove a member. Coaches only. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await params;
    return NextResponse.json(removeMember(id, user.id, memberId));
  } catch (error) {
    return teamErrorResponse(error);
  }
}
