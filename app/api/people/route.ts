import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listProfiles, type PeopleFilter } from "@/lib/people";
import { ROLE_VALUES } from "@/lib/validation";
import type { AccountRole } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * People directory for the signed-in app.
 *
 * GET /api/people?sport=Basketball&role=coach&limit=24
 * Sport is matched case-insensitively; role must be one of the four account
 * roles. Emails are never included.
 *
 * Minors are never listed here. Until ages are verified and teams exist, a
 * browsable directory of children is the single easiest target list to scrape,
 * so the directory is adults-only for every viewer.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const filter: PeopleFilter = {};

  const sport = params.get("sport")?.trim();
  if (sport) filter.sport = sport;

  const role = params.get("role")?.trim();
  if (role) {
    if (!ROLE_VALUES.includes(role as AccountRole)) {
      return NextResponse.json(
        { error: "role must be player, coach, trainer, or scout." },
        { status: 400 },
      );
    }
    filter.role = role as AccountRole;
  }

  const limit = Math.min(
    Math.max(Number(params.get("limit") ?? 24) || 24, 1),
    100,
  );

  return NextResponse.json({
    people: listProfiles(user.id, { ...filter, adultsOnly: true }, limit),
  });
}
