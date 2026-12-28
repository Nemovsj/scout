import { NextResponse } from "next/server";
import { requireApiUser, teamErrorResponse } from "@/lib/team-http";
import { listTeamNotifications, markTeamNotificationsRead } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/teams/[id]/notifications — my in-app notifications for this team. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    return NextResponse.json(listTeamNotifications(id, user.id));
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** POST /api/teams/[id]/notifications — marks all of mine as read. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    return NextResponse.json(markTeamNotificationsRead(id, user.id));
  } catch (error) {
    return teamErrorResponse(error);
  }
}
