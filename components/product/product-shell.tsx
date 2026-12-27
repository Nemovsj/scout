"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Home,
  LogOut,
  MessageSquare,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import type { Role } from "@/data/mock";
import { roleLabels } from "@/data/mock";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site"
import { LogoMark } from "@/components/Logo";
import { AssistantPanel } from "./assistant-panel";
import { Avatar } from "./ui/avatar";
import { Dropdown } from "./ui/dropdown";
import { IconButton } from "./ui/button";
import { Tooltip } from "./ui/tooltip";
import { useRole } from "./role-context";
import { PortalScope } from "./portal-scope";
import { ThemeToggle } from "./theme-toggle";

const nav = [
  { href: "/app/feed", label: "Home", icon: Home },
  { href: "/app/network", label: "Network", icon: Users },
  { href: "/app/events", label: "Events", icon: CalendarDays },
  { href: "/app/messages", label: "Messages", icon: MessageSquare },
  { href: "/app/notifications", label: "Notifications", icon: Bell },
];

const mobileNav = [
  { href: "/app/feed", label: "Home", icon: Home },
  { href: "/app/network", label: "Network", icon: Users },
  { href: "/app/messages", label: "Messages", icon: MessageSquare },
];

const roles: Role[] = ["athlete", "coach", "recruiter", "trainer", "parent"];

export function ProductShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, viewer, setRole } = useRole();
  const [assistantOpen, setAssistantOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <PortalScope className="pn min-h-svh">
      <header className="sticky top-0 z-50 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1240px] items-center gap-2 px-4 sm:px-6">
          <Link href="/app/feed" className="flex shrink-0 items-center gap-1.5 pr-1 text-fg">
            <LogoMark className="size-6" />
            <span className="pn-serif text-[21px] leading-none tracking-[-0.02em]">
              {site.name}
            </span>
          </Link>

          <div className="hidden w-full max-w-[240px] pl-2 sm:block">
            <Link href="/app/search" className="block">
              <span className="relative flex h-9 items-center gap-2 rounded-pill border border-line bg-panel pl-8 pr-3 text-[12px] text-muted transition-colors hover:border-line-strong hover:text-fg">
                <Search aria-hidden="true" className="absolute left-2.5 size-3.5" strokeWidth={1.75} />
                Search athletes, teams, events
              </span>
            </Link>
          </div>

          <nav aria-label="Primary" className="ml-1 hidden items-center gap-0.5 md:flex">
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Tooltip key={item.href} label={item.label}>
                  <Link
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "grid size-9 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-tile hover:text-fg",
                      active && "text-lime-strong",
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-[17px]" strokeWidth={1.75} />
                  </Link>
                </Tooltip>
              );
            })}
            <Tooltip label="AI Assistant">
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                aria-label="Open AI Assistant"
                aria-haspopup="dialog"
                className="ml-0.5 flex h-9 items-center gap-1.5 rounded-pill border border-line px-2.5 text-muted transition-colors duration-150 hover:border-line-strong hover:text-fg"
              >
                <Sparkles aria-hidden="true" className="size-[17px]" strokeWidth={1.75} />
                <span className="hidden font-data text-[9px] uppercase tracking-[0.08em] xl:inline">
                  Assistant
                </span>
              </button>
            </Tooltip>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/app/search"
              aria-label="Search"
              className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-tile hover:text-fg sm:hidden"
            >
              <Search aria-hidden="true" className="size-[17px]" strokeWidth={1.75} />
            </Link>

            <div className="hidden items-center xl:flex">
              <Dropdown
                label="Preview role"
                trigger={
                  <button
                    type="button"
                    className="flex h-8 items-center gap-1.5 rounded-pill border border-line px-2.5 font-data text-[9.5px] uppercase tracking-[0.08em] text-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    Viewing as {roleLabels[role]}
                    <ChevronDown aria-hidden="true" className="size-3" strokeWidth={1.75} />
                  </button>
                }
                items={roles.map((option) => ({
                  label: `${roleLabels[option]}${option === role ? " · current" : ""}`,
                  onSelect: () => setRole(option),
                }))}
              />
            </div>

            <ThemeToggle />

            <Dropdown
              label="Account"
              trigger={
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex items-center gap-1.5 rounded-full"
                >
                  <Avatar name={viewer.name} size="sm" />
                  <ChevronDown aria-hidden="true" className="hidden size-3 text-muted sm:block" strokeWidth={1.75} />
                </button>
              }
              items={[
                {
                  label: "View profile",
                  icon: User,
                  onSelect: () =>
                    router.push(
                      role === "athlete" ? `/app/athletes/${viewer.id}` : "/app/network",
                    ),
                },
                {
                  label: "Settings",
                  icon: Settings,
                  onSelect: () => router.push("/app/settings"),
                },
                {
                  label: "Design system",
                  icon: Palette,
                  onSelect: () => router.push("/design"),
                },
                ...roles.map((option) => ({
                  label: `View as ${roleLabels[option].toLowerCase()}`,
                  onSelect: () => setRole(option),
                  separatorBefore: option === "athlete",
                })),
                {
                  label: "Sign out",
                  icon: LogOut,
                  danger: true,
                  separatorBefore: true,
                  onSelect: () => router.push("/login"),
                },
              ]}
            />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1240px] px-4 pb-24 pt-5 sm:px-6 md:pb-12">
        {children}
      </main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 items-center">
          {mobileNav.slice(0, 2).map((item) => (
            <MobileTab key={item.href} item={item} active={isActive(item.href)} />
          ))}
          <Link
            href="/app/feed#composer"
            className="flex flex-col items-center gap-1 py-2"
            aria-label="Create a post"
          >
            <span className="grid size-8 place-items-center rounded-full bg-lime text-lime-ink">
              <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
            </span>
            <span className="font-data text-[8.5px] uppercase tracking-[0.08em] text-muted">
              Post
            </span>
          </Link>
          {mobileNav.slice(2).map((item) => (
            <MobileTab key={item.href} item={item} active={isActive(item.href)} />
          ))}
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            aria-label="Open AI Assistant"
            aria-haspopup="dialog"
            className="flex flex-col items-center gap-1 py-2 text-muted transition-colors hover:text-fg"
          >
            <Sparkles aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
            <span className="font-data text-[8.5px] uppercase tracking-[0.06em]">
              Assistant
            </span>
          </button>
        </div>
      </nav>

      <AssistantPanel open={assistantOpen} onOpenChange={setAssistantOpen} />
    </PortalScope>
  );
}

function MobileTab({
  item,
  active,
}: {
  item: { href: string; label: string; icon: typeof Home };
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center gap-1 py-2 text-muted transition-colors",
        active && "text-fg",
      )}
    >
      <item.icon
        aria-hidden="true"
        className={cn("size-[18px]", active && "text-lime-strong")}
        strokeWidth={1.75}
      />
      <span className="font-data text-[8.5px] uppercase tracking-[0.06em]">
        {item.label}
      </span>
    </Link>
  );
}
