import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ExploreResults } from "@/components/ExploreResults";
import { ExploreToolbar } from "@/components/ExploreToolbar";
import { getProfile, getSessionUser } from "@/lib/auth";
import type { AccountRole } from "@/lib/auth";
import { followingIds, getPerson, listProfiles } from "@/lib/people";
import { listSharePeople, listShorts } from "@/lib/shorts";
import { canonicalSport, ROLE_VALUES } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Explore — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

type SearchParams = Promise<{ q?: string; role?: string; sport?: string }>;

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const params = await searchParams;
  const role = ROLE_VALUES.includes(params.role as AccountRole)
    ? (params.role as AccountRole)
    : undefined;
  const sport = params.sport
    ? (canonicalSport(params.sport) ?? undefined)
    : undefined;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";

  // Adults only: a searchable list that includes minors is a target list.
  const people = listProfiles(
    user.id,
    {
      sport,
      role,
      query: query || undefined,
      adultsOnly: true,
    },
    60,
  );

  // The people row is for following next; "See all" opens the full list.
  const suggestedPeople = listProfiles(
    user.id,
    {
      sport,
      role,
      query: query || undefined,
      adultsOnly: true,
      notFollowing: true,
    },
    12,
  );

  const clips = listShorts(user.id, {
    sport,
    role,
    query: query || undefined,
    limit: 24,
  });

  const following = followingIds(user.id);
  const sharePeople = listSharePeople(user.id);

  return (
    <AppShell viewer={viewer} active="discover" wide variant="explore">
      <div className="pb-12 pt-5">
        <ExploreToolbar query={query} role={role} sport={sport} />
        <div className="mt-5">
          <ExploreResults
            key={`${query}|${role ?? ""}|${sport ?? ""}`}
            clips={clips}
            people={people}
            suggestedPeople={suggestedPeople}
            following={following}
            sharePeople={sharePeople}
          />
        </div>
      </div>
    </AppShell>
  );
}
