import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pencil, Settings } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProfileArrangeButton } from "@/components/ProfileArrangeButton";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileHighlights } from "@/components/ProfileHighlights";
import { ProfileSections } from "@/components/ProfileSections";
import { ProfileShareButton } from "@/components/ProfileShareButton";
import { ProfileTabs } from "@/components/ProfileTabs";
import { getProfile, getSessionUser } from "@/lib/auth";
import { followCounts, getPerson } from "@/lib/people";
import {
  getProfileLayout,
  listHighlights,
  listPinnedPostIds,
  listSavedClips,
  listTaggedPosts,
  listUserClips,
} from "@/lib/profile";
import { countUserPosts, listUserPosts } from "@/lib/social";

export const metadata: Metadata = {
  title: "Your profile — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; edit?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const { saved, edit } = await searchParams;
  if (edit === "1") redirect("/profile/edit");

  const counts = followCounts(user.id);
  const totalPosts = countUserPosts(user.id);
  const posts = listUserPosts(user.id, user.id, 60);
  const clips = listUserClips(user.id, user.id, 60);
  const tagged = listTaggedPosts(user.id, user.id, 60);
  const savedClips = listSavedClips(user.id, 60);
  const pinnedIds = listPinnedPostIds(user.id);
  const highlights = listHighlights(user.id);
  const layout = getProfileLayout(user.id);

  return (
    <AppShell viewer={viewer} active="profile">
      <div className="bg-[var(--canvas)]">
        <ProfileHeader
          person={viewer}
          posts={totalPosts}
          followers={counts.followers}
          following={counts.following}
          actions={
            <>
              <Link href="/profile/edit" className="app-btn-quiet gap-1.5">
                <Pencil size={13} aria-hidden="true" />
                Edit profile
              </Link>
              <ProfileArrangeButton sections={layout} stats={viewer.stats ?? []} />
              <ProfileShareButton
                userId={viewer.id}
                name={viewer.name}
                handle={viewer.handle}
              />
              <Link
                href="/settings"
                className="app-btn-quiet gap-1.5 lg:hidden"
              >
                <Settings size={14} aria-hidden="true" />
                Settings
              </Link>
            </>
          }
        />

        {saved ? (
          <p role="status" className="app-link px-3 py-3 text-[12.5px] sm:px-5">
            Profile saved.
          </p>
        ) : null}

        {layout.find((section) => section.id === "highlights")?.visible !== false ? (
          <div className="pt-3">
            <ProfileHighlights
              initial={highlights}
              posts={posts.map((post) => ({
                id: post.id,
                image: post.image,
                body: post.body,
              }))}
              isOwner
            />
          </div>
        ) : null}

        <ProfileSections person={viewer} layout={layout} />

        <ProfileTabs
          posts={posts}
          pinnedIds={pinnedIds}
          clips={clips}
          tagged={tagged}
          saved={savedClips}
          isOwner
          firstName={viewer.name.split(" ")[0]}
          totalPosts={totalPosts}
        />

        <p className="app-faint px-3 pb-8 text-center text-[11.5px] sm:px-5">
          Signed in as {user.email}
        </p>
      </div>
    </AppShell>
  );
}
