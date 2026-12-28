import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { readJson, teamErrorResponse } from "@/lib/team-http";
import { assertAdmin, setTeamReportStatus, TeamError } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/admin/team-reports/[reportId] — { status } admins only. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> },
) {
  try {
    const user = await getSessionUser();
    if (!user) throw new TeamError("You need to log in.", 401);
    assertAdmin(user);
    const { reportId } = await params;
    return NextResponse.json(
      setTeamReportStatus(user.id, reportId, await readJson(request)),
    );
  } catch (error) {
    return teamErrorResponse(error);
  }
}
