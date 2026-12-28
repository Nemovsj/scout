import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { joinTeam } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/teams/join — { code, requestedRole, parentEmail?, timeZone? }.
 * Always creates a waiting request; a coach still has to approve the person
 * and their role. Athletes also need a linked parent's approval afterwards.
 */
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const result = joinTeam(user, await readJson(request));
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
