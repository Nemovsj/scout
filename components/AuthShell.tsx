import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/site";

/**
 * Shared chrome for /login and /signup: product context on the left, the
 * account card on the right. Both pages render inside this shell.
 */
export function AuthShell({
  eyebrow,
  heading,
  blurb,
  children,
}: {
  eyebrow: string;
  heading: ReactNode;
  blurb: string;
  children: ReactNode;
}) {
  return (
    <div className="auth-shell relative min-h-svh overflow-hidden">
      <div className="hero-atmosphere" aria-hidden="true">
        <div className="cta-glow" />
        <div className="hero-streaks opacity-20" />
        <div
          className="ambient-orb -left-16 top-24 size-64"
          style={{ animationDelay: "-5s" }}
        />
        <div
          className="ambient-orb -right-10 bottom-0 size-72"
          style={{ animationDelay: "-11s" }}
        />
        <div className="atmosphere-fade" />
      </div>

      <div className="shell relative flex min-h-svh flex-col">
        <header className="flex items-center justify-between py-4 sm:py-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-md"
            aria-label={`${site.name} home`}
          >
            <Logo />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/55 transition-colors hover:text-white"
          >
            Back to home
          </Link>
        </header>

        <main id="main" className="flex flex-1 items-center pb-16 pt-4">
          <div className="grid w-full gap-10 lg:grid-cols-[1fr_minmax(0,430px)] lg:items-center lg:gap-20">
            <div className="max-w-md">
              <p className="eyebrow flex items-center gap-2">
                <span className="dot" aria-hidden="true" />
                {eyebrow}
              </p>
              <h1 className="display mt-4 text-[clamp(2.4rem,5vw,3.8rem)]">
                {heading}
              </h1>
              <p className="mt-4 text-[12.5px] leading-6 text-white/55">
                {blurb}
              </p>

              <ul className="mt-7 hidden gap-2.5 lg:grid">
                {[
                  "One profile for stats, film, and goals",
                  "Matched with teams, recruiters, and trainers",
                  "Built for players, coaches, trainers, and scouts",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-[11px] text-white/45"
                  >
                    <span className="dot opacity-60" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass rounded-card p-5 sm:p-8">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
