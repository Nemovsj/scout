import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { approveMember } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/teams/[id]/members/[memberId]/approve — { role } coaches only. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await params;
    return NextResponse.json(
      approveMember(id, user.id, memberId, await readJson(request)),
    );
  } catch (error) {
    return teamErrorResponse(error);
  }
}
