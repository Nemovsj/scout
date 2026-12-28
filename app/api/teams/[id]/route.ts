import { NextResponse } from "next/server";
import { requireApiUser, teamErrorResponse } from "@/lib/team-http";
import { getPendingTeamPage, getTeamBundle } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/teams/[id] — full team data for an active member.
 * Waiting members get only a minimal pending status, never team content.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    try {
      return NextResponse.json(getTeamBundle(id, user.id));
    } catch (error) {
      const pending = getPendingTeamPage(id, user.id);
      if (pending && error instanceof Error && (error as { status?: number }).status === 403) {
        return NextResponse.json({ pending }, { status: 403 });
      }
      throw error;
    }
  } catch (error) {
    return teamErrorResponse(error);
  }
}
