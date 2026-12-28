import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { createTeamReport } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/teams/[id]/reports — { targetKind: "message" | "member", targetId, reason, note? }.
 * Reports go to the admin queue; nothing is removed automatically.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const result = createTeamReport(id, user.id, await readJson(request));
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
