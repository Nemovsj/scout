import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Compass, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { PostComposer } from "@/components/PostComposer";
import { StoriesRail } from "@/components/StoriesRail";
import { Suggestions } from "@/components/Suggestions";
import { getProfile, getSessionUser } from "@/lib/auth";
import { followCounts, getPerson, listSuggestions } from "@/lib/people";
import { listFeed, listStories } from "@/lib/social";
import { ROLES } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  const stories = listStories(user.id);
  const posts = listFeed(user.id, 30);
  const suggestions = listSuggestions(user.id, 5);
  const counts = followCounts(user.id);

  const role = ROLES.find((item) => item.value === viewer.role)?.label;

  return (
    <AppShell
      viewer={viewer}
      active="home"
      aside={
        <div className="space-y-4">
          <section className="app-card p-4" aria-labelledby="viewer-heading">
            <h2 id="viewer-heading" className="sr-only">
              Your account
            </h2>
            <div className="flex items-center gap-3">
              <Avatar person={viewer} size={44} />
              <div className="min-w-0">
                <p className="app-ink truncate text-[14px] font-semibold leading-tight">
                  {viewer.name}
                </p>
                <p className="app-faint mt-0.5 truncate text-[12px]">
                  @{viewer.handle}
                </p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t app-rule-soft pt-3">
              <div>
                <dt className="app-faint text-[11.5px]">Followers</dt>
                <dd className="app-ink mt-0.5 text-[16px] font-semibold leading-none tabular-nums">
                  {counts.followers}
                </dd>
              </div>
              <div>
                <dt className="app-faint text-[11.5px]">Following</dt>
                <dd className="app-ink mt-0.5 text-[16px] font-semibold leading-none tabular-nums">
                  {counts.following}
                </dd>
              </div>
            </dl>

            <Link href="/profile" className="app-btn-quiet mt-4 w-full">
              View profile
            </Link>
          </section>

          <Suggestions people={suggestions} />

          <section className="app-card p-4" aria-labelledby="sport-heading">
            <h2 id="sport-heading" className="app-eyebrow">
              Your sport
            </h2>
            <p className="app-ink mt-2 text-[15px] font-semibold leading-tight">
              {viewer.sport}
            </p>
            <p className="app-muted mt-1.5 text-[12.5px] leading-5">
              {role ?? viewer.role} · {viewer.school}
            </p>
            <Link
              href="/profile?edit=1"
              className="app-muted mt-3 inline-flex items-center gap-1 text-[12px] font-medium transition-colors hover:text-[var(--ink)]"
            >
              Edit your details
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </section>

          <p className="app-faint px-1 text-[11.5px] leading-5">
            Scout — built for athletes, coaches, trainers, and scouts.
          </p>
        </div>
      }
    >
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 pt-6">
        <div>
          <h1 className="app-h1 app-nunito">Your circle</h1>
        </div>
        <Link href="/discover" className="app-btn-quiet gap-1.5">
          <Compass size={15} strokeWidth={1.8} aria-hidden="true" />
          Find people
        </Link>
      </header>

      <div className="space-y-4">
        <StoriesRail viewer={viewer} groups={stories} />
        <PostComposer viewer={viewer} />

        {posts.length === 0 ? (
          <div className="app-card px-6 py-14 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-[var(--accent-wash)] text-[var(--accent-strong)]">
              <Sparkles size={19} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p className="app-h2 mt-4">Your feed starts here</p>
            <p className="app-muted mx-auto mt-2 max-w-[320px] text-[13.5px] leading-6">
              Share a result or film, or follow a few people in {viewer.sport} to
              see their work land here.
            </p>
            <Link href="/discover" className="app-btn mt-5">
              Find people
            </Link>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </AppShell>
  );
}
