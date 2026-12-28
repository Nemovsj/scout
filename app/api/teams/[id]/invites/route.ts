import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { createInvite, listInvites } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/teams/[id]/invites — coaches only. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    return NextResponse.json({ invites: listInvites(id, user.id) });
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** POST /api/teams/[id]/invites — { expiresInHours? } coaches only. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const invite = createInvite(id, user.id, await readJson(request));
    return NextResponse.json({ invite }, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
