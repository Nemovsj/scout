import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { createReport, isReportReason, REPORT_REASONS } from "@/lib/safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS = ["user", "message", "post"] as const;

/**
 * POST /api/reports — { targetUserId?, targetKind, targetId?, reason, note? }.
 *
 * Reports queue for human review; nothing here punishes anyone automatically.
 * The reporter id is always taken from the session, never from the body.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body describing the report." },
      { status: 400 },
    );
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const reason = input.reason;

  if (!isReportReason(reason)) {
    return NextResponse.json(
      {
        error: "Choose a reason.",
        fields: { reason: `Use one of: ${Object.keys(REPORT_REASONS).join(", ")}` },
      },
      { status: 400 },
    );
  }

  const targetKind = input.targetKind;
  if (
    typeof targetKind !== "string" ||
    !KINDS.includes(targetKind as (typeof KINDS)[number])
  ) {
    return NextResponse.json(
      { error: "targetKind must be user, message, or post." },
      { status: 400 },
    );
  }

  const targetUserId =
    typeof input.targetUserId === "string" && input.targetUserId
      ? input.targetUserId
      : null;

  if (!targetUserId || !getPerson(targetUserId)) {
    return NextResponse.json(
      { error: "Say which member you are reporting." },
      { status: 400 },
    );
  }

  const targetId =
    typeof input.targetId === "string" && input.targetId ? input.targetId : null;

  const note =
    typeof input.note === "string" && input.note.trim()
      ? input.note.trim().slice(0, 500)
      : null;

  const id = createReport({
    reporterId: user.id,
    targetUserId,
    targetKind: targetKind as (typeof KINDS)[number],
    targetId,
    reason,
    note,
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
