import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SettingsView } from "@/components/SettingsView";
import { getProfile, getSessionUser, type AccountRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getPerson } from "@/lib/people";
import { listBlockedByViewer } from "@/lib/safety";
import { ensureSettings, isMinorAccount } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Settings — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const settings = ensureSettings(user.id);
  const row = getDb()
    .prepare(
      `select name, username, role, sport, position, school, bio, age
       from profiles where user_id = ?`,
    )
    .get(user.id) as {
    name: string | null;
    username: string | null;
    role: AccountRole;
    sport: string;
    position: string | null;
    school: string;
    bio: string | null;
    age: number;
  };

  const blocked = listBlockedByViewer(user.id);

  return (
    <AppShell viewer={viewer} active="settings" wide>
      <SettingsView
        initial={{
          email: user.email,
          name: row.name?.trim() || viewer.name,
          username: row.username?.trim() || viewer.handle,
          role: row.role,
          sport: row.sport,
          position: row.position ?? "",
          school: row.school,
          bio: row.bio ?? "",
          age: row.age,
          settings,
          minor: isMinorAccount(user.id),
          blocked,
        }}
      />
    </AppShell>
  );
}
