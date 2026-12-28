import Link from "next/link";
import {
  Compass,
  Home,
  MessageCircle,
  Plus,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import type { Person } from "@/lib/people";

export type ShellSection =
  | "home"
  | "discover"
  | "teams"
  | "messages"
  | "profile"
  | "settings";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", key: "home", icon: Home },
  { href: "/discover", label: "Explore", key: "discover", icon: Compass },
  { href: "/teams", label: "Teams", key: "teams", icon: Users },
  { href: "/messages", label: "Messages", key: "messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", key: "profile", icon: UserRound },
] as const;

const SETTINGS_ITEM = {
  href: "/settings",
  label: "Settings",
  key: "settings",
  icon: Settings,
} as const;

const MOBILE_ITEMS = [
  { href: "/dashboard", label: "Home", key: "home", icon: Home },
  { href: "/discover", label: "Explore", key: "discover", icon: Compass },
  { href: "/teams", label: "Teams", key: "teams", icon: Users },
  { href: "/dashboard#composer", label: "New post", key: "new", icon: Plus },
  { href: "/messages", label: "Messages", key: "messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", key: "profile", icon: UserRound },
] as const;

/**
 * Slim desktop rail: a narrow strip of icons with small labels underneath.
 * The content column gets the rest of the width, up to the page's own limit.
 */
export function NavRail({
  viewer,
  active,
}: {
  viewer: Person;
  active?: ShellSection;
}) {
  return (
    <aside className="app-rail" aria-label="Scout">
      <Link
        href="/dashboard"
        aria-label="Scout home"
        title="Scout home"
        className="app-ink grid place-items-center px-1"
      >
        <Logo showWordmark={false} />
      </Link>

      <nav aria-label="Sections" className="mt-7 w-full">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const current = item.key === active;
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  title={item.label}
                  className="app-nav-link"
                >
                  <span className="app-nav-icon">
                    <Icon size={19} strokeWidth={current ? 2 : 1.8} />
                  </span>
                  <span className="app-rail-label">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Link
        href="/dashboard#composer"
        className="app-rail-action mt-5"
        aria-label="New post"
        title="New post"
      >
        <span className="grid size-10 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform hover:scale-[1.05]">
          <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
        </span>
        <span className="app-rail-label">New post</span>
      </Link>

      <div className="mt-auto flex w-full flex-col items-center gap-2 pt-6">
        <Link
          href={SETTINGS_ITEM.href}
          aria-current={active === "settings" ? "page" : undefined}
          title={SETTINGS_ITEM.label}
          className="app-nav-link w-full"
        >
          <span className="app-nav-icon">
            <Settings
              size={19}
              strokeWidth={active === "settings" ? 2 : 1.8}
            />
          </span>
          <span className="app-rail-label">{SETTINGS_ITEM.label}</span>
        </Link>
        <Link
          href="/profile"
          aria-label={`Your profile, ${viewer.name}`}
          title={viewer.name}
          className="flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-1.5 transition-colors hover:bg-black/[0.04]"
        >
          <Avatar person={viewer} size={34} />
          <span className="app-rail-label">You</span>
        </Link>
      </div>
    </aside>
  );
}

/**
 * Bottom navigation for phones and tablets: Home, Explore, Teams, New post,
 * Messages, Profile. Settings sits on the Profile page. Desktop keeps the
 * rail unchanged.
 */
export function BottomNav({ active }: { active?: ShellSection }) {
  return (
    <nav aria-label="Primary mobile" className="app-bottom-nav lg:hidden">
      <ul className="app-bottom-nav-list">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const current =
            item.key !== "new" && item.key === active;
          return (
            <li key={item.key} className="min-w-0">
              <Link
                href={item.href}
                aria-label={item.label}
                aria-current={current ? "page" : undefined}
                className={`app-bottom-link${
                  item.key === "new" ? " app-bottom-link-new" : ""
                }${current ? " is-active" : ""}`}
              >
                <span className="app-bottom-icon">
                  <Icon
                    size={item.key === "new" ? 20 : 19}
                    strokeWidth={current || item.key === "new" ? 2.1 : 1.8}
                    aria-hidden="true"
                  />
                </span>
                <span className="app-bottom-label">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
