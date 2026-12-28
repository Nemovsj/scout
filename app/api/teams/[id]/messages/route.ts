import { NextResponse } from "next/server";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { listMessages, postMessage } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/teams/[id]/messages?channel=chat|announcements */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const channel = new URL(request.url).searchParams.get("channel") ?? "chat";
    const messages = listMessages(id, user.id, channel);
    return NextResponse.json({ messages });
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/**
 * POST /api/teams/[id]/messages — { channel, body }.
 * Team chat: any active member (athletes 8am-8pm local only).
 * Announcements: coaches only. There is no direct-message variant.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const message = await postMessage(id, user.id, await readJson(request));
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
