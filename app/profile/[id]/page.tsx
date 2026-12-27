import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FollowButton } from "@/components/FollowButton";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileHighlights } from "@/components/ProfileHighlights";
import { ProfileReportButton } from "@/components/ProfileReportButton";
import { ProfileSections } from "@/components/ProfileSections";
import { ProfileShareButton } from "@/components/ProfileShareButton";
import { ProfileTabs } from "@/components/ProfileTabs";
import { Suggestions } from "@/components/Suggestions";
import { getProfile, getSessionUser } from "@/lib/auth";
import {
  canViewProfile,
  followCounts,
  getPerson,
  isFollowing,
  listSuggestions,
} from "@/lib/people";
import {
  getProfileLayout,
  listHighlights,
  listPinnedPostIds,
  listTaggedPosts,
  listUserClips,
} from "@/lib/profile";
import { checkMessaging, isBlockedBetween } from "@/lib/safety";
import { redactPersonFor } from "@/lib/settings";
import { countUserPosts, listUserPosts } from "@/lib/social";

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const person = getPerson(id);
  return {
    title: person
      ? `${person.name} (@${person.handle}) — Scout`
      : "Profile — Scout",
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const { id } = await params;
  if (id === user.id) redirect("/profile");

  const person = getPerson(id);
  if (
    !person ||
    isBlockedBetween(user.id, person.id) ||
    !canViewProfile(user.id, person)
  ) {
    notFound();
  }

  const counts = followCounts(person.id);
  const totalPosts = countUserPosts(person.id);
  const posts = listUserPosts(user.id, person.id, 60);
  const clips = listUserClips(user.id, person.id, 60);
  const tagged = listTaggedPosts(user.id, person.id, 60);
  const pinnedIds = listPinnedPostIds(person.id);
  const highlights = listHighlights(person.id);
  const following = isFollowing(user.id, person.id);
  const followsYou = isFollowing(person.id, user.id);
  const decision = checkMessaging(user.id, person.id);
  // Protected fields are removed before this viewer sees the person.
  const visiblePerson = redactPersonFor(user.id, person);
  const layout = getProfileLayout(person.id);

  const suggestions = listSuggestions(user.id, 6)
    .filter((item) => item.id !== person.id)
    .slice(0, 5);

  return (
    <AppShell
      viewer={viewer}
      aside={suggestions.length > 0 ? <Suggestions people={suggestions} /> : undefined}
    >
      <div className="bg-[var(--canvas)]">
        <ProfileHeader
          person={visiblePerson}
          posts={totalPosts}
          followers={counts.followers}
          following={counts.following}
          followsYou={followsYou}
          actions={
            <>
              <FollowButton
                userId={person.id}
                initialFollowing={following}
                size="md"
              />
              {decision.allowed ? (
                <Link
                  href={`/messages?with=${person.id}`}
                  className="app-btn gap-1.5"
                >
                  <MessageCircle size={15} strokeWidth={1.9} aria-hidden="true" />
                  Message
                </Link>
              ) : null}
              <ProfileShareButton
                userId={person.id}
                name={person.name}
                handle={person.handle}
              />
              <ProfileReportButton userId={person.id} name={person.name} />
            </>
          }
        />

        {layout.find((section) => section.id === "highlights")?.visible !== false ? (
          <div className="pt-3">
            <ProfileHighlights
              initial={highlights}
              posts={posts.map((post) => ({
                id: post.id,
                image: post.image,
                body: post.body,
              }))}
              isOwner={false}
            />
          </div>
        ) : null}

        <ProfileSections person={visiblePerson} layout={layout} />

        <ProfileTabs
          posts={posts}
          pinnedIds={pinnedIds}
          clips={clips}
          tagged={tagged}
          saved={null}
          isOwner={false}
          firstName={visiblePerson.name.split(" ")[0]}
          totalPosts={totalPosts}
        />
      </div>
    </AppShell>
  );
}
