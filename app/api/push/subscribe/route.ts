import { NextResponse } from "next/server";
import {
  deletePushSubscription,
  isValidPushSubscription,
  pushConfigured,
  savePushSubscription,
} from "@/lib/push";
import { requireApiUser, readJson, teamErrorResponse } from "@/lib/team-http";
import { TeamError } from "@/lib/teams";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/push/subscribe — { endpoint, keys: { p256dh, auth } } for the signed-in user. */
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await readJson(request);
    if (!isValidPushSubscription(body)) {
      throw new TeamError("That push subscription is not valid.", 400);
    }
    if (!pushConfigured()) {
      throw new TeamError("Web push keys are not configured on this server.", 503);
    }
    savePushSubscription(user.id, body);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return teamErrorResponse(error);
  }
}

/** DELETE /api/push/subscribe — { endpoint } removes only my own subscription. */
export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser();
    const body = (await readJson(request)) as { endpoint?: unknown };
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
    if (!endpoint || endpoint.length > 2048) {
      throw new TeamError("Send the subscription endpoint to remove.", 400);
    }
    deletePushSubscription(user.id, endpoint);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return teamErrorResponse(error);
  }
}
