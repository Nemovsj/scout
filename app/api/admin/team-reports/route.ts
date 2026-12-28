import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { teamErrorResponse } from "@/lib/team-http";
import { assertAdmin, listTeamReports, TeamError } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/team-reports?status=open|resolved|dismissed — admins only. */
export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) throw new TeamError("You need to log in.", 401);
    assertAdmin(user);
    const status = new URL(request.url).searchParams.get("status") ?? undefined;
    return NextResponse.json({ reports: listTeamReports(status) });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
