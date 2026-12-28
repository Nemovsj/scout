import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AdminReports } from "@/components/teams/AdminReports";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getPerson } from "@/lib/people";
import { isAdminEmail, listTeamReports } from "@/lib/teams";

export const metadata: Metadata = {
  title: "Team reports — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

/**
 * Admin queue for team message and member reports.
 * Admins are listed in SCOUT_ADMIN_EMAILS; everyone else gets a 404.
 */
export default async function AdminTeamReportsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) notFound();
  if (!getProfile(user.id)) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const reports = listTeamReports();

  return (
    <AppShell viewer={viewer} active="settings" wide>
      <AdminReports initial={reports} />
    </AppShell>
  );
}
