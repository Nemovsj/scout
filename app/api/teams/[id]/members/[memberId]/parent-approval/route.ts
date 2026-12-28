import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { setParentApproval } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/teams/[id]/members/[memberId]/parent-approval — { approve }.
 * Only the parent member whose email matches the athlete's listed parent email.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await params;
    return NextResponse.json(
      setParentApproval(id, user.id, memberId, await readJson(request)),
    );
  } catch (error) {
    return teamErrorResponse(error);
  }
}
