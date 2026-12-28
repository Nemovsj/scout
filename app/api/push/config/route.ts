import { NextResponse } from "next/server";
import { pushConfigured, getPushPublicKey } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/push/config — public VAPID key for the opt-in button. */
export async function GET() {
  const configured = pushConfigured();
  return NextResponse.json({
    configured,
    publicKey: configured ? getPushPublicKey() : null,
  });
}
