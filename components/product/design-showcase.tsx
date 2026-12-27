"use client";

import {
  ArrowUpRight,
  Bell,
  Bookmark,
  CalendarDays,
  Check,
  Heart,
  Inbox,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { assistantResults, athletes, events, posts } from "@/data/mock";
import { site } from "@/lib/site";
import {
  Avatar,
  Badge,
  Button,
  ChatBubble,
  DataTable,
  Drawer,
  Dropdown,
  EmptyState,
  EventCard,
  Field,
  FilterPanel,
  IconButton,
  Input,
  Modal,
  PostCard,
  ProfileHeader,
  Progress,
  ResultCard,
  SearchInput,
  SectionHeader,
  Select,
  SkeletonCard,
  StatTile,
  StatusPill,
  Tabs,
  Textarea,
  Timeline,
  TimelineItem,
  useToast,
  VerifiedBadge,
} from "./ui";

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line py-6 first:border-0 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[12px] font-medium text-fg">{title}</h2>
        <p className="font-data text-[9.5px] uppercase tracking-[0.1em] text-muted">
          {note}
        </p>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DesignShowcase() {
  const { push } = useToast();
  const [tab, setTab] = useState("all");
  const [radius, setRadius] = useState(250);
  const [selected, setSelected] = useState<Record<string, string[]>>({
    sport: ["Basketball"],
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const jordan = athletes[0];

  const filterSections = [
    {
      id: "sport",
      title: "Sport",
      options: [
        { value: "Basketball", label: "Basketball", count: 32 },
        { value: "Soccer", label: "Soccer", count: 24 },
        { value: "Football", label: "Football", count: 19 },
        { value: "Volleyball", label: "Volleyball", count: 11 },
      ],
    },
    {
      id: "division",
      title: "Division",
      options: [
        { value: "D1", label: "Division I", count: 14 },
        { value: "D2", label: "Division II", count: 22 },
        { value: "D3", label: "Division III", count: 17 },
      ],
    },
  ];

  return (
    <div className="px-5 py-6 sm:px-6">
      <Section title="Buttons" note="primary · secondary · outline · ghost · danger">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Save changes</Button>
          <Button variant="secondary">Compare</Button>
          <Button variant="outline">Export</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="danger">Block account</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg" variant="primary">
            Large
          </Button>
          <div className="ml-1 flex items-center gap-1 border-l border-line pl-3">
            <IconButton label="Search">
              <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Notifications">
              <Bell aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Filter" variant="outline">
              <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>
      </Section>

      <Section title="Inputs" note="label · hint · error · select · textarea · search">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="ds-name" hint="Shown on your public profile.">
            <Input id="ds-name" defaultValue="Jordan Avery" />
          </Field>
          <Field label="School email" htmlFor="ds-email" error="Use a school email address.">
            <Input id="ds-email" defaultValue="jordan@example" aria-invalid />
          </Field>
          <Field label="Sport" htmlFor="ds-sport">
            <Select id="ds-sport" defaultValue="Basketball">
              <option>Basketball</option>
              <option>Soccer</option>
              <option>Football</option>
            </Select>
          </Field>
          <Field label="Search" htmlFor="ds-search">
            <SearchInput id="ds-search" placeholder="Search athletes" />
          </Field>
          <Field label="Note to coach" htmlFor="ds-note" className="sm:col-span-2">
            <Textarea id="ds-note" placeholder="Short, specific, no more than three sentences." />
          </Field>
        </div>
      </Section>

      <Section title="Tabs" note="keyboard arrow navigation">
        <Tabs
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "all", label: "All", count: 24 },
            { value: "following", label: "Following" },
            { value: "sport", label: "My sport" },
            { value: "nearby", label: "Nearby" },
          ]}
        />
        <p className="mt-3 font-data text-[10px] uppercase tracking-[0.1em] text-muted">
          Active tab · {tab}
        </p>
      </Section>

      <Section title="Badges and status" note="verified tooltip included">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Class of 2027</Badge>
          <Badge variant="outline">Sponsored</Badge>
          <Badge variant="lime">Goal · Division II</Badge>
          <StatusPill tone="open">Registration open</StatusPill>
          <StatusPill tone="live">Live now</StatusPill>
          <StatusPill tone="closed">Closed</StatusPill>
          <span className="inline-flex items-center gap-1.5 text-[12px] text-fg">
            Northgate Academy <VerifiedBadge withLabel />
          </span>
        </div>
      </Section>

      <Section title="Avatars" note="initials only, no stock photos">
        <div className="flex flex-wrap items-end gap-3">
          <Avatar name="Jordan Avery" size="xs" />
          <Avatar name="Maya Chen" size="sm" />
          <Avatar name="Andre Okafor" size="md" />
          <Avatar name="Sofia Reyes" size="lg" />
          <Avatar name="Priya Raman" size="xl" />
          <Avatar name="Quiet Placeholder" size="md" quiet />
        </div>
      </Section>

      <Section title="Stats and strength" note="monospace figures, lime for key data">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile label="PPG" value="18.4" accent />
          <StatTile label="APG" value="5.2" />
          <StatTile label="FG%" value="47.8" />
          <StatTile label="GPA" value="3.72" />
        </div>
        <div className="mt-4 rounded-product border border-line bg-panel p-4">
          <SectionHeader title="Profile strength" meta="Strong · 2 suggestions" />
          <Progress value={84} label="Complete" className="mt-3" />
          <Progress value={62} label="Film coverage" className="mt-2.5" />
        </div>
      </Section>

      <Section title="Table" note="roster and results data">
        <DataTable
          caption="Sample athlete results"
          rowKey={(row) => row.id}
          rows={athletes.slice(0, 4)}
          columns={[
            {
              key: "name",
              header: "Athlete",
              render: (row) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={row.name} size="sm" />
                  <div>
                    <p className="text-[12.5px] text-fg">{row.name}</p>
                    <p className="font-data text-[9px] uppercase tracking-[0.08em] text-muted">
                      {row.position}
                    </p>
                  </div>
                </div>
              ),
            },
            { key: "sport", header: "Sport", render: (row) => row.sport ?? "—" },
            { key: "year", header: "Class", render: (row) => row.gradYear ?? "—" },
            {
              key: "gpa",
              header: "GPA",
              align: "right",
              render: (row) => <span className="font-data">{row.gpa ?? "—"}</span>,
            },
          ]}
        />
      </Section>

      <Section title="Filters" note="saved searches sit below the controls">
        <FilterPanel
          sections={filterSections}
          selected={selected}
          radius={radius}
          onRadiusChange={setRadius}
          onToggle={(section, value) =>
            setSelected((current) => {
              const values = current[section] ?? [];
              return {
                ...current,
                [section]: values.includes(value)
                  ? values.filter((item) => item !== value)
                  : [...values, value],
              };
            })
          }
          onClear={() => setSelected({})}
        />
      </Section>

      <Section title="Overlays" note="modal · drawer · menu · toast">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Open modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open drawer
          </Button>
          <Dropdown
            label="Example menu"
            trigger={
              <Button variant="outline">
                Menu
                <MoreHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </Button>
            }
            items={[
              { label: "Save profile", icon: Bookmark, onSelect: () => push("Saved") },
              { label: "Add to watchlist", icon: UserPlus },
              { label: "Settings", icon: Settings, separatorBefore: true },
            ]}
          />
          <Button variant="primary" onClick={() => push("Tryout registration saved")}>
            Show toast
          </Button>
        </div>

        <Modal
          open={modalOpen}
          onOpenChange={setModalOpen}
          title="Request a session"
          description="Priya Raman · 60 minutes · $85"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setModalOpen(false);
                  push("Session request sent");
                }}
              >
                Send request
              </Button>
            </>
          }
        >
          <Field label="Preferred time" htmlFor="ds-session">
            <Select id="ds-session" defaultValue="Tue after 4pm">
              <option>Tue after 4pm</option>
              <option>Thu after 4pm</option>
              <option>Sat morning</option>
            </Select>
          </Field>
          <p className="mt-3 text-[11.5px] leading-5 text-muted">
            Requests are shared with the trainer. Nothing is confirmed until they
            reply.
          </p>
        </Modal>

        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title="Prospect quick view"
          description="Jordan Avery · Combo guard · 2027"
          footer={
            <>
              <Button variant="ghost">Message</Button>
              <Button variant="primary">Add to watchlist</Button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile label="PPG" value="18.4" />
            <StatTile label="GPA" value="3.72" />
          </div>
          <p className="mt-4 text-[12px] leading-5 text-muted">
            Three-sport availability, verified transcript, and two seasons of
            varsity film. Parent-visible messaging applies.
          </p>
          <div className="mt-4">
            <Progress value={84} label="Profile strength" />
          </div>
        </Drawer>
      </Section>

      <Section title="Post card" note="reactions save optimistically">
        <PostCard post={posts[0]} />
      </Section>

      <Section title="Profile header" note="serif name, monospace metadata">
        <ProfileHeader
          person={jordan}
          actions={
            <>
              <Button variant="outline" size="sm">
                Report
              </Button>
              <Button variant="primary" size="sm">
                Message
              </Button>
            </>
          }
        />
      </Section>

      <Section title="Timeline" note="season, award, camp, academic">
        <div className="rounded-product border border-line bg-panel p-4">
          <Timeline>
            {(jordan.timeline ?? []).slice(0, 3).map((item, index, list) => (
              <TimelineItem
                key={item.title}
                date={item.date}
                title={item.title}
                detail={item.detail}
                last={index === list.length - 1}
              />
            ))}
          </Timeline>
        </div>
      </Section>

      <Section title="Event card" note="registration progress and spots left">
        <EventCard event={events[0]} />
      </Section>

      <Section title="AI result card" note="why this matched · labeled actions">
        <ResultCard result={assistantResults.athlete[0]} />
      </Section>

      <Section title="Chat" note="direct, team, AI draft, parent-visible">
        <div className="grid gap-3 rounded-product border border-line bg-panel p-4">
          <ChatBubble from="them" author="Dana Whitfield" body="Send me your spring film when it is ready." time="9:24am" />
          <ChatBubble from="me" body="Uploading it tonight. The first two minutes are the district final." time="9:26am" />
          <ChatBubble from="me" ai body="Here is a two-line update you can send to Coach Whitfield." time="Draft" />
          <ChatBubble from="system" body="This conversation is parent-visible. Elena Ortiz is included." />
        </div>
      </Section>

      <Section title="Loading, empty, error" note="every data view needs all three">
        <div className="grid gap-3">
          <SkeletonCard />
          <EmptyState
            icon={Users}
            title="No athletes match these filters"
            description="Widen the radius or remove one filter to see more prospects."
            action={<Button size="sm">Clear filters</Button>}
          />
          <EmptyState
            tone="error"
            icon={Inbox}
            title="We could not load your feed"
            description="The connection dropped. Try again in a moment."
            action={<Button size="sm" variant="secondary">Retry</Button>}
          />
        </div>
      </Section>

      <Section title="Iconography" note="Lucide line icons only, 1.75 stroke">
        <div className="flex flex-wrap items-center gap-3 text-muted">
          {[Search, Bell, CalendarDays, MessageSquare, Sparkles, Heart, Bookmark, Users, Check, ArrowUpRight].map(
            (Icon, index) => (
              <span key={index} className="grid size-9 place-items-center rounded-full border border-line">
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </span>
            ),
          )}
        </div>
      </Section>

      <p className="border-t border-line pt-5 font-data text-[9.5px] uppercase tracking-[0.1em] text-muted">
        {site.name} design system · 26 components · one accent · two themes
      </p>
    </div>
  );
}
