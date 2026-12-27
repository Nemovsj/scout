import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ProfileEditor } from "@/components/ProfileEditor";
import { getProfile, getSessionUser } from "@/lib/auth";
import { followCounts, getPerson } from "@/lib/people";
import { getEditableProfile } from "@/lib/profile";
import { countUserPosts } from "@/lib/social";

export const metadata: Metadata = {
  title: "Edit profile — Scout",
};

export default async function EditProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const editable = getEditableProfile(user.id);
  if (!editable) redirect("/onboarding");

  const counts = followCounts(user.id);
  const posts = countUserPosts(user.id);

  return (
    <AppShell viewer={viewer} active="profile" wide bottomNav={false}>
      <div className="px-3 pb-28 pt-5 sm:px-5 lg:pb-10">
        <ProfileEditor
          initial={editable}
          counts={{ posts, followers: counts.followers, following: counts.following }}
        />
      </div>
    </AppShell>
  );
}
