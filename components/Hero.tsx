import { Reveal } from "@/components/Reveal";
import { StatBlock } from "@/components/StatBlock";
import { stats } from "@/lib/content";

export function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="hero-atmosphere" aria-hidden="true">
        <div className="hero-light" />
        <div className="hero-beams" />
        <div className="hero-vignette" />
        <div className="hero-base" />
      </div>

      <div className="shell relative">
        <div className="flex min-h-[calc(100svh-72px)] flex-col justify-start pb-28 pt-12 sm:pt-14 lg:pb-36 lg:pt-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[150px_minmax(0,1fr)_150px] lg:items-start lg:gap-4 xl:grid-cols-[165px_minmax(0,1fr)_165px]">
            <Reveal className="hidden lg:flex lg:flex-col lg:gap-12 lg:pt-[10rem] xl:pt-[18rem]">
              <StatBlock value={stats[0].value} label={stats[0].label} />
              <StatBlock value={stats[2].value} label={stats[2].label} />
            </Reveal>

            <div className="text-center">
              <Reveal>
                {/*
                  HERO HEADLINE
                  Alternate lines:
                  1. "Your film, stats, and story. One *profile*."
                  2. "The next *opportunity* starts with being seen."
                */}
                <h1 className="display mx-auto text-[clamp(3rem,8vw,7rem)]">
                  Get seen <em className="italic text-accent">faster than</em>
                  <br className="hidden sm:block" /> the next tryout.
                </h1>
              </Reveal>

              <Reveal delay={0.08}>
                <p className="mx-auto mt-7 max-w-[28rem] font-mono text-[11px] leading-[1.9] tracking-[0.01em] text-white/55 sm:text-xs">
                  One profile for your stats, film, and goals.
                  <br />
                  Matched with teams, recruiters, and trainers by AI.
                </p>
              </Reveal>

              <Reveal delay={0.14}>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <a href="/signup" className="btn btn-primary w-full sm:w-auto">
                    Create your account
                  </a>
                  <a href="#assistant" className="btn btn-ghost w-full sm:w-auto">
                    Watch the demo
                  </a>
                </div>
              </Reveal>

              <Reveal delay={0.2}>
                <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 border-t border-white/10 pt-8 text-left lg:hidden">
                  {stats.map((stat) => (
                    <StatBlock
                      key={stat.label}
                      value={stat.value}
                      label={stat.label}
                    />
                  ))}
                </div>
              </Reveal>

              <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.12em] text-white/50">
                * Illustrative platform figures. Not live data.
              </p>
            </div>

            <Reveal
              className="hidden lg:flex lg:flex-col lg:gap-12 lg:pt-[10rem] xl:pt-[18rem]"
              delay={0.06}
            >
              <StatBlock value={stats[1].value} label={stats[1].label} />
              <StatBlock value={stats[3].value} label={stats[3].label} />
            </Reveal>
          </div>
        </div>
      </div>

      <div
        className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex"
        aria-hidden="true"
      >
        <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-white/35">
          Scroll
        </span>
        <span className="scroll-cue" />
      </div>
    </section>
  );
}
