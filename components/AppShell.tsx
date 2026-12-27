import Link from "next/link";
import { BottomNav, NavRail } from "@/components/app/NavRail";
import type { ShellSection } from "@/components/app/NavRail";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import type { Person } from "@/lib/people";

export type { ShellSection };

/**
 * Chrome for the signed-in app: three zones on desktop (rail, reading column,
 * optional right rail). On phones and tablets the rail is replaced by a
 * bottom bar and the top bar keeps the logo and the viewer avatar.
 */
export function AppShell({
  viewer,
  active,
  aside,
  wide = false,
  full = false,
  variant = "default",
  bottomNav = true,
  children,
}: {
  viewer: Person;
  active?: ShellSection;
  aside?: React.ReactNode;
  /** Let the main column grow to Explore's wide canvas. */
  wide?: boolean;
  /** Fill the viewport height and the width beside the rail (Messages). */
  full?: boolean;
  variant?: "default" | "explore";
  /** Hide the bottom bar on pages that have their own save bar. */
  bottomNav?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`app min-h-svh${variant === "explore" ? " app-explore" : ""}${
        full ? " app-fill" : ""
      }${bottomNav ? "" : " app-no-bottom-nav"}`}
    >
      <header className="app-chrome app-mobile-header sticky top-0 z-40 border-b app-rule lg:hidden">
        <div className="flex items-center justify-between gap-4 px-4 py-2">
          <Link
            href="/dashboard"
            aria-label="Scout home"
            className="app-ink inline-flex min-h-11 items-center"
          >
            <Logo />
          </Link>
          <Link
            href="/profile"
            aria-label={`Your profile, ${viewer.name}`}
            className="app-icon-btn -mr-1"
          >
            <Avatar person={viewer} size={32} />
          </Link>
        </div>
      </header>

      <div
        className={`app-frame${wide ? " app-frame-wide" : ""}${
          full ? " app-frame-full" : ""
        }`}
      >
        <NavRail viewer={viewer} active={active} />

        <main
          id="main"
          className={`app-main${wide ? " app-main-wide" : ""}${
            full ? " app-main-full" : ""
          }`}
        >
          {children}
        </main>

        {aside ? (
          <aside className="app-aside" aria-label="Shortcuts">
            <div className="sticky top-0 max-h-svh overflow-y-auto pb-10 no-scrollbar">
              {aside}
            </div>
          </aside>
        ) : null}
      </div>

      {bottomNav ? <BottomNav active={active} /> : null}
    </div>
  );
}
