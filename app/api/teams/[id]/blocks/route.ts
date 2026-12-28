import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { setBlock } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/teams/[id]/blocks — { userId, blocked? } stops seeing each other's messages. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    return NextResponse.json(setBlock(id, user.id, await readJson(request)));
  } catch (error) {
    return teamErrorResponse(error);
  }
}
