import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TeamPendingNotice, TeamView } from "@/components/teams/TeamView";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { getPendingTeamPage, getTeamBundle, TeamError } from "@/lib/teams";

export const metadata: Metadata = {
  title: "Team — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function TeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (!getProfile(user.id)) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const { id } = await params;

  // Waiting members see only their approval status, never team content.
  const pending = getPendingTeamPage(id, user.id);
  if (pending) {
    return (
      <AppShell viewer={viewer} active="teams">
        <TeamPendingNotice pending={pending} />
      </AppShell>
    );
  }

  let bundle;
  try {
    bundle = getTeamBundle(id, user.id);
  } catch (error) {
    if (error instanceof TeamError && (error.status === 403 || error.status === 404)) {
      notFound();
    }
    throw error;
  }

  return (
    <AppShell viewer={viewer} active="teams" wide>
      <TeamView initial={bundle} />
    </AppShell>
  );
}
