import Link from "next/link";
import { Reveal } from "@/components/Reveal";

/** Closing call to action: account creation replaces the old waitlist form. */
export function Access() {
  return (
    <section
      id="access"
      aria-labelledby="access-heading"
      className="relative scroll-mt-24 overflow-hidden border-t border-white/10 py-20 sm:py-24"
    >
      <div className="hero-atmosphere" aria-hidden="true">
        <div className="cta-glow" />
        <div className="hero-streaks opacity-25" />
        <div
          className="ambient-orb -left-16 top-10 size-64"
          style={{ animationDelay: "-5s" }}
        />
        <div
          className="ambient-orb -right-10 bottom-0 size-72"
          style={{ animationDelay: "-11s" }}
        />
        <div className="atmosphere-fade" />
      </div>

      <div className="shell relative text-center">
        <Reveal>
          <p className="eyebrow">Get started</p>
          <h2
            id="access-heading"
            className="display mx-auto mt-4 max-w-[18ch] text-[clamp(2.3rem,4.4vw,4rem)]"
          >
            Your next opportunity starts with being{" "}
            <em className="italic text-accent">seen</em>.
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="mx-auto mt-4 max-w-md font-mono text-[10.5px] leading-[1.8] text-white/55">
            Create your account and answer a few questions about your sport,
            school, and role.
            <br />
            Players, coaches, trainers, and scouts all welcome.
          </p>
        </Reveal>

        <Reveal delay={0.14}>
          <div className="mx-auto mt-8 flex w-full max-w-sm flex-col items-center gap-2 sm:max-w-none sm:flex-row sm:justify-center">
            <Link
              href="/signup"
              className="btn btn-primary h-12 w-full px-6 text-[12px] sm:w-auto"
            >
              Create your account
            </Link>
            <Link
              href="/login"
              className="btn btn-ghost h-12 w-full px-6 text-[12px] sm:w-auto"
            >
              Log in
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
