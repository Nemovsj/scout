"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  CalendarPlus,
  Check,
  Image as ImageIcon,
  MapPin,
  Settings,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { events, people, posts as seedPosts, viewers } from "@/data/mock";
import type { Post } from "@/data/mock";
import { cn } from "@/lib/cn";
import { eventDate } from "@/lib/format";
import { useRole } from "./role-context";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PostCard,
  Progress,
  SectionHeader,
  Select,
  SkeletonCard,
  StatusPill,
  Tabs,
  Textarea,
  useToast,
  VerifiedBadge,
} from "./ui";

const audience = ["Everyone", "Recruiters", "Team"];

export function FeedScreen() {
  const { role, viewer, label, setRole } = useRole();
  const { push } = useToast();
  const [tab, setTab] = useState("all");
  const [text, setText] = useState("");
  const [draftFor, setDraftFor] = useState("Everyone");
  const [localPosts, setLocalPosts] = useState<Post[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [attachment, setAttachment] = useState<{
    kind: "photo" | "video";
    label: string;
  } | null>(null);
  const [achievement, setAchievement] = useState("");
  const [tryoutId, setTryoutId] = useState("");
  const [achievementDraft, setAchievementDraft] = useState("");
  const [achievementOpen, setAchievementOpen] = useState(false);
  const [tryoutOpen, setTryoutOpen] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 420);
    return () => window.clearTimeout(timer);
  }, []);

  const allPosts = useMemo(() => [...localPosts, ...seedPosts], [localPosts]);
  const focusSport = viewer.sport ?? "Basketball";

  const visible = allPosts.filter((post) => {
    if (tab === "following") {
      return post.authorId === viewer.id || following.includes(post.authorId);
    }
    if (tab === "sport") {
      const author = people.find((person) => person.id === post.authorId);
      return post.tags.includes(focusSport) || author?.sport === focusSport;
    }
    if (tab === "nearby") {
      const author = people.find((person) => person.id === post.authorId);
      return post.sponsored || author?.location === viewer.location;
    }
    return true;
  });

  const suggested = people
    .filter(
      (person) =>
        person.id !== viewer.id &&
        person.role !== "parent" &&
        ["athlete", "coach", "recruiter", "trainer"].includes(person.role),
    )
    .slice(0, 3);

  const upcoming = events.slice(0, 2);
  const selectedTryout = events.find((event) => event.id === tryoutId) ?? null;
  const canPublish = Boolean(
    text.trim() || attachment || achievement || selectedTryout,
  );

  const roleStats: Record<string, { label: string; value: string }[]> = {
    athlete: [
      { label: "Profile", value: "84%" },
      { label: "Views", value: "1.8k" },
    ],
    coach: [
      { label: "Athletes", value: "18" },
      { label: "Tryouts", value: "3" },
    ],
    recruiter: [
      { label: "Saved", value: "48" },
      { label: "Watchlists", value: "6" },
    ],
    trainer: [
      { label: "Clients", value: "9" },
      { label: "Reviews", value: "38" },
    ],
    parent: [
      { label: "Linked", value: "1" },
      { label: "Forms", value: "4" },
    ],
  };

  function publish() {
    const body =
      text.trim() ||
      (attachment
        ? `Shared a new ${attachment.kind}.`
        : achievement
          ? "Added a new achievement."
          : selectedTryout
            ? "Shared an upcoming tryout."
            : "");
    if (!body) return;

    const tryoutDate = selectedTryout
      ? eventDate(selectedTryout.date)
      : null;

    setLocalPosts((current) => [
      {
        id: `local-${Date.now()}`,
        authorId: viewer.id,
        time: "now",
        kind:
          attachment?.kind ??
          (achievement ? "achievement" : selectedTryout ? "tryout" : "update"),
        body,
        tags: [focusSport],
        likes: 0,
        comments: 0,
        saves: 0,
        media: attachment ?? undefined,
        achievement: achievement || undefined,
        tryout:
          selectedTryout && tryoutDate
            ? {
                title: selectedTryout.title,
                date: `${tryoutDate.month} ${tryoutDate.day}`,
                location: selectedTryout.location.split(",")[0],
                eventId: selectedTryout.id,
              }
            : undefined,
      },
      ...current,
    ]);
    setText("");
    setAttachment(null);
    setAchievement("");
    setTryoutId("");
    push(draftFor === "Everyone" ? "Posted" : `Posted to ${draftFor.toLowerCase()}`);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_280px]">
      <aside className="hidden lg:block">
        <div className="sticky top-20 grid gap-5">
          <Card className="p-4">
            <div className="flex items-start justify-between">
              <Avatar name={viewer.name} size="lg" />
              <Badge>{label}</Badge>
            </div>
            <p className="pn-serif mt-3 text-[18px] leading-none text-fg">
              {viewer.name}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-4 text-muted">
              {viewer.headline}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              {(roleStats[role] ?? []).map((stat) => (
                <div key={stat.label}>
                  <p className="font-data text-[9px] uppercase tracking-[0.1em] text-muted">
                    {stat.label}
                  </p>
                  <p className="font-data text-[14px] text-fg">{stat.value}</p>
                </div>
              ))}
            </div>
            {role === "athlete" ? (
              <Progress value={84} label="Profile strength" className="mt-3" />
            ) : null}
            <Link
              href={role === "athlete" ? `/app/athletes/${viewer.id}` : "/app/network"}
              className="mt-3 inline-flex items-center gap-1 text-[11.5px] text-fg underline-offset-4 hover:underline"
            >
              View profile
              <ArrowUpRight aria-hidden="true" className="size-3" strokeWidth={1.75} />
            </Link>
          </Card>

          <nav aria-label="Shortcuts" className="grid gap-1">
            {[
              { label: "Saved posts", icon: Bookmark, href: "/app/feed" },
              { label: "Watchlist", icon: Users, href: "/app/network" },
              { label: "Settings", icon: Settings, href: "/app/settings" },
              { label: "Design system", icon: Sparkles, href: "/design" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-2.5 rounded-control px-2 py-1.5 text-[11.5px] text-muted transition-colors hover:bg-tile hover:text-fg"
              >
                <item.icon aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="border-t border-line pt-4">
            <p className="font-data text-[9px] uppercase tracking-[0.12em] text-muted">
              Preview role
            </p>
            <div className="mt-2 grid gap-1">
              {(Object.keys(viewers) as Array<keyof typeof viewers>).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === role}
                  onClick={() => setRole(option)}
                  className={cn(
                    "rounded-control px-2 py-1.5 text-left text-[11.5px] capitalize transition-colors hover:bg-tile hover:text-fg",
                    option === role ? "bg-tile text-fg" : "text-muted",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="pn-serif text-[30px] leading-none text-fg sm:text-[34px]">
              Home
            </h1>
            <p className="mt-2 font-data text-[9.5px] uppercase tracking-[0.12em] text-muted">
              {label} view · {viewer.location}
            </p>
          </div>
          <StatusPill tone="live">Season active</StatusPill>
        </div>

        <Card className="mt-5 p-4" plain>
          <div className="flex gap-3">
            <Avatar name={viewer.name} size="md" />
            <div className="min-w-0 flex-1">
              <label htmlFor="composer" className="sr-only">
                Create a post
              </label>
              <Textarea
                id="composer"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={
                  role === "athlete"
                    ? "Share progress, film, or an achievement"
                    : role === "coach"
                      ? "Post an announcement or a tryout"
                      : role === "recruiter"
                        ? "Share what you are looking for"
                        : "Share an update with your network"
                }
                className="min-h-[76px] resize-none border-0 bg-transparent px-0 py-1 text-[13.5px] focus:border-0"
              />
            </div>
          </div>

          {attachment || achievement || selectedTryout ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {attachment ? (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-pill border border-line bg-tile px-2.5 py-1 text-[10.5px] text-fg">
                  {attachment.kind === "photo" ? (
                    <ImageIcon aria-hidden="true" className="size-3" strokeWidth={1.75} />
                  ) : (
                    <Video aria-hidden="true" className="size-3" strokeWidth={1.75} />
                  )}
                  <span className="max-w-[170px] truncate">{attachment.label}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${attachment.kind}`}
                    onClick={() => setAttachment(null)}
                    className="text-muted hover:text-fg"
                  >
                    <X aria-hidden="true" className="size-3" strokeWidth={2} />
                  </button>
                </span>
              ) : null}

              {achievement ? (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-pill border border-line bg-tile px-2.5 py-1 text-[10.5px] text-fg">
                  <Trophy aria-hidden="true" className="size-3" strokeWidth={1.75} />
                  <span className="max-w-[170px] truncate">{achievement}</span>
                  <button
                    type="button"
                    aria-label="Remove achievement"
                    onClick={() => setAchievement("")}
                    className="text-muted hover:text-fg"
                  >
                    <X aria-hidden="true" className="size-3" strokeWidth={2} />
                  </button>
                </span>
              ) : null}

              {selectedTryout ? (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-pill border border-line bg-tile px-2.5 py-1 text-[10.5px] text-fg">
                  <CalendarPlus aria-hidden="true" className="size-3" strokeWidth={1.75} />
                  <span className="max-w-[170px] truncate">{selectedTryout.title}</span>
                  <button
                    type="button"
                    aria-label="Remove tryout"
                    onClick={() => setTryoutId("")}
                    className="text-muted hover:text-fg"
                  >
                    <X aria-hidden="true" className="size-3" strokeWidth={2} />
                  </button>
                </span>
              ) : null}
            </div>
          ) : null}

          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                setAttachment({ kind: "photo", label: file.name });
                push("Photo attached");
              }
              event.target.value = "";
            }}
          />
          <input
            ref={videoInput}
            type="file"
            accept="video/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                setAttachment({ kind: "video", label: file.name });
                push("Video attached");
              }
              event.target.value = "";
            }}
          />

          <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-line pt-2.5">
            {[
              { label: "Photo", icon: ImageIcon, onClick: () => photoInput.current?.click() },
              { label: "Video", icon: Video, onClick: () => videoInput.current?.click() },
              {
                label: "Achievement",
                icon: Trophy,
                onClick: () => setAchievementOpen(true),
              },
              {
                label: "Tryout",
                icon: CalendarPlus,
                onClick: () => setTryoutOpen(true),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                className="inline-flex items-center gap-1.5 rounded-pill px-2 py-1.5 text-[11px] text-muted transition-colors hover:bg-tile hover:text-fg"
                onClick={item.onClick}
              >
                <item.icon aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {item.label}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="composer-audience" className="sr-only">
                Audience
              </label>
              <select
                id="composer-audience"
                value={draftFor}
                onChange={(event) => setDraftFor(event.target.value)}
                className="h-7 rounded-pill border border-line bg-canvas px-2 font-data text-[9.5px] uppercase tracking-[0.06em] text-muted"
              >
                {audience.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <Button size="sm" variant="primary" onClick={publish} disabled={!canPublish}>
                Post
              </Button>
            </div>
          </div>
        </Card>

        <Modal
          open={achievementOpen}
          onOpenChange={setAchievementOpen}
          title="Add an achievement"
          description="Shown as a highlighted card in your post."
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setAchievementOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!achievementDraft.trim()}
                onClick={() => {
                  const next = achievementDraft.trim();
                  if (!next) return;
                  setAchievement(next);
                  setAchievementDraft("");
                  setAchievementOpen(false);
                  push("Achievement attached");
                }}
              >
                Add
              </Button>
            </>
          }
        >
          <Field
            label="Achievement"
            htmlFor="achievement-title"
            hint="Keep it specific — an honor, team, or result."
          >
            <Input
              id="achievement-title"
              value={achievementDraft}
              onChange={(event) => setAchievementDraft(event.target.value)}
              placeholder="All-Conference First Team"
              autoFocus
            />
          </Field>
        </Modal>

        <Modal
          open={tryoutOpen}
          onOpenChange={setTryoutOpen}
          title="Attach a tryout"
          description="Add the event details so the right people see them."
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setTryoutOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!selectedTryout}
                onClick={() => {
                  setTryoutOpen(false);
                  push("Tryout attached");
                }}
              >
                Add
              </Button>
            </>
          }
        >
          <Field label="Upcoming tryout" htmlFor="tryout-choice">
            <Select
              id="tryout-choice"
              value={tryoutId}
              onChange={(event) => setTryoutId(event.target.value)}
            >
              <option value="">Select an event</option>
              {events.map((event) => {
                const { month, day } = eventDate(event.date);
                return (
                  <option key={event.id} value={event.id}>
                    {event.title} · {month} {day}
                  </option>
                );
              })}
            </Select>
          </Field>
          <p className="mt-3 text-[11.5px] leading-5 text-muted">
            Attaching an event does not register you. Registration stays a separate step.
          </p>
        </Modal>

        <div className="mt-5">
          <Tabs
            value={tab}
            onValueChange={setTab}
            items={[
              { value: "all", label: "All" },
              { value: "following", label: "Following" },
              { value: "sport", label: "My sport" },
              { value: "nearby", label: "Nearby" },
            ]}
          />
        </div>

        <div className="mt-4 grid gap-3">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : visible.length ? (
            visible.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <EmptyState
              icon={Users}
              title="Nothing in this view yet"
              description="Follow more people or switch back to All to see the rest of your network."
              action={
                <Button size="sm" variant="secondary" onClick={() => setTab("all")}>
                  Back to all
                </Button>
              }
            />
          )}
        </div>
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-20 grid gap-5">
          <Card className="p-4">
            <SectionHeader title="People to follow" meta="Suggested for you" />
            <ul className="mt-3 grid gap-3">
              {suggested.map((person) => {
                const isFollowing = following.includes(person.id);
                return (
                  <li key={person.id} className="flex items-center gap-2.5">
                    <Avatar name={person.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 truncate text-[12px] text-fg">
                        {person.name}
                        {person.verified ? <VerifiedBadge /> : null}
                      </p>
                      <p className="truncate font-data text-[9px] uppercase tracking-[0.08em] text-muted">
                        {person.position ?? person.role}
                        {person.school ? ` · ${person.school}` : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={isFollowing ? "ghost" : "outline"}
                      onClick={() => {
                        setFollowing((current) =>
                          isFollowing
                            ? current.filter((id) => id !== person.id)
                            : [...current, person.id],
                        );
                        push(isFollowing ? `Unfollowed ${person.name}` : `Following ${person.name}`);
                      }}
                    >
                      {isFollowing ? (
                        <Check aria-hidden="true" className="size-3" strokeWidth={2} />
                      ) : (
                        <UserPlus aria-hidden="true" className="size-3" strokeWidth={1.75} />
                      )}
                      {isFollowing ? "Following" : "Follow"}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {suggested.length > 0 && following.length === suggested.length ? (
              <p className="mt-3 border-t border-line pt-3 text-[11px] leading-5 text-muted">
                You&apos;re following everyone we suggested. New people will appear as
                your network grows.
              </p>
            ) : null}
          </Card>

          <Card className="p-4">
            <SectionHeader
              title="Upcoming tryouts"
              action={
                <Link href="/app/events" className="text-[10.5px] text-muted hover:text-fg">
                  All events
                </Link>
              }
            />
            <ul className="mt-3 divide-y divide-line">
              {upcoming.map((event) => {
                const { month, day } = eventDate(event.date);
                return (
                  <li key={event.id}>
                    <Link
                      href={`/app/events/${event.id}`}
                      className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="grid w-9 shrink-0 place-items-center rounded-[8px] border border-line bg-canvas py-1">
                        <span className="font-data text-[8px] uppercase tracking-[0.08em] text-muted">
                          {month}
                        </span>
                        <span className="font-data text-[13px] leading-none text-fg">{day}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] text-fg">{event.title}</span>
                        <span className="mt-0.5 flex items-center gap-1 font-data text-[9px] uppercase tracking-[0.06em] text-muted">
                          <MapPin aria-hidden="true" className="size-2.5" strokeWidth={1.75} />
                          {event.location.split(",")[0]}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          <div className="rounded-product border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline">Sponsored</Badge>
              <span className="font-data text-[9px] uppercase tracking-[0.1em] text-muted">
                Recovery
              </span>
            </div>
            <p className="mt-2.5 text-[12px] font-medium text-fg">PeakForm Recovery</p>
            <p className="mt-1 text-[11.5px] leading-5 text-muted">
              Student pricing on compression sessions at three Austin locations
              through December.
            </p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => push("Opening PeakForm")}>
              View studio
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
