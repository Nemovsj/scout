import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TeamsHome } from "@/components/teams/TeamsHome";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { isAdminEmail, listTeamsForUser } from "@/lib/teams";

export const metadata: Metadata = {
  title: "Teams — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function TeamsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (!getProfile(user.id)) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const initial = listTeamsForUser(user.id);

  return (
    <AppShell viewer={viewer} active="teams">
      <TeamsHome initial={initial} isAdmin={isAdminEmail(user.email)} />
    </AppShell>
  );
}
