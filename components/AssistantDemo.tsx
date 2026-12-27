"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  BadgeCheck,
  GraduationCap,
  MoreHorizontal,
  Search,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { assistant } from "@/lib/content";
import { site } from "@/lib/site";

const examplePrompts = [
  "Find me a Division 3 team near me",
  "Find a trainer who specializes in one-on-one basketball",
];

export function AssistantDemo() {
  const windowRef = useRef<HTMLDivElement>(null);
  const inView = useInView(windowRef, { once: true, margin: "-90px" });
  const reduceMotion = useReducedMotion();
  const [typed, setTyped] = useState("");
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (!inView) return;

    if (reduceMotion) {
      setTyped(assistant.reply);
      setShowResults(true);
      return;
    }

    let index = 0;
    const timer = window.setInterval(() => {
      index = Math.min(index + 2, assistant.reply.length);
      setTyped(assistant.reply.slice(0, index));

      if (index >= assistant.reply.length) {
        window.clearInterval(timer);
        setShowResults(true);
      }
    }, 22);

    return () => window.clearInterval(timer);
  }, [inView, reduceMotion]);

  const isTyping = typed.length < assistant.reply.length;

  return (
    <section
      id="assistant"
      aria-labelledby="assistant-heading"
      className="relative scroll-mt-24 overflow-hidden border-t border-white/10 py-16 sm:py-20"
    >
      <div
        className="absolute right-0 top-1/3 size-[520px] rounded-full bg-accent/[0.05] blur-[130px]"
        style={{ animation: "orb-drift 18s ease-in-out infinite alternate" }}
        aria-hidden="true"
      />

      <div className="shell relative grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <Reveal>
          <p className="eyebrow flex items-center gap-2">
            <span className="dot" aria-hidden="true" />
            {assistant.eyebrow}
          </p>

          <h2
            id="assistant-heading"
            className="display mt-4 text-[clamp(2.2rem,3.7vw,3.4rem)]"
          >
            {assistant.headline.before}
            <em className="italic text-accent">
              {assistant.headline.emphasis}
            </em>
            {assistant.headline.after}
          </h2>

          <p className="mt-4 max-w-md text-[12.5px] leading-6 text-white/55">
            {assistant.description}
          </p>

          <div className="mt-6">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
              Try asking
            </p>
            <ul className="mt-3 space-y-2">
              {examplePrompts.map((prompt, index) => (
                <motion.li
                  key={prompt}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.55,
                    delay: reduceMotion ? 0 : index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="prompt-chip group flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-5 text-white/55"
                >
                  <Search
                    size={13}
                    className="mt-0.5 shrink-0 text-accent transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                  {prompt}
                </motion.li>
              ))}
            </ul>
          </div>

          <p className="mt-5 font-mono text-[9px] uppercase leading-relaxed tracking-[0.14em] text-white/50">
            Natural language · Region aware · Explained matches
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <div ref={windowRef} className="glass overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-lg bg-accent text-ink">
                  <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-white/85">
                    {site.name} Assistant
                  </p>
                  <p className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.14em] text-white/50">
                    AI beta · Sample conversation
                  </p>
                </div>
              </div>
              <MoreHorizontal
                size={15}
                className="text-white/30"
                aria-hidden="true"
              />
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex justify-end">
                <div className="max-w-[85%]">
                  <p className="mb-1.5 text-right font-mono text-[7px] uppercase tracking-[0.14em] text-white/50">
                    You
                  </p>
                  <p className="rounded-2xl rounded-br-md border border-white/[0.08] bg-white/[0.07] px-3.5 py-2.5 text-[11px] leading-5 text-white/80 sm:text-xs">
                    {assistant.prompt}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-accent/[0.12] text-accent">
                  <Sparkles size={11} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="min-h-[76px] text-[11px] leading-6 text-white/60 sm:text-xs">
                    <span className="sr-only">{assistant.reply}</span>
                    <span aria-hidden="true">
                      {typed}
                      {isTyping ? (
                        <span className="ml-0.5 inline-block h-3 w-[5px] translate-y-[1px] animate-caret-blink bg-accent align-middle" />
                      ) : null}
                    </span>
                  </p>

                  <div className="mt-3 grid gap-2" aria-hidden={!showResults}>
                    {assistant.results.map((result, index) => (
                      <motion.div
                        key={result.name}
                        initial={{ opacity: 0, y: 10 }}
                        animate={
                          showResults
                            ? { opacity: 1, y: 0 }
                            : { opacity: 0, y: 10 }
                        }
                        transition={{
                          duration: reduceMotion ? 0 : 0.5,
                          delay: reduceMotion ? 0 : index * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-white/55">
                              <GraduationCap
                                size={14}
                                aria-hidden="true"
                              />
                            </span>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate text-[12px] font-medium text-white/85">
                                {result.name}
                                <BadgeCheck
                                  size={11}
                                  className="shrink-0 text-accent"
                                  aria-hidden="true"
                                />
                              </p>
                              <p className="mt-1 truncate font-mono text-[8px] uppercase tracking-[0.1em] text-white/50">
                                {result.meta}
                              </p>
                            </div>
                          </div>
                          <span className="match-badge shrink-0 rounded-pill border border-accent/25 bg-accent/[0.07] px-2 py-1 font-mono text-[8px] text-accent">
                            {result.match}
                          </span>
                        </div>
                        <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-[10px] leading-relaxed text-white/55">
                          {result.why}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  <p className="mt-3 font-mono text-[8px] uppercase leading-relaxed tracking-[0.1em] text-white/50">
                    Sample results. Program names and distances are fictional.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] p-3 sm:p-4">
              <div
                className="flex items-center gap-2 rounded-pill border border-white/[0.1] bg-white/[0.03] py-1.5 pl-4 pr-1.5"
                aria-hidden="true"
              >
                <span className="truncate text-[10px] text-white/35">
                  Ask about teams, programs, or trainers
                </span>
                <span className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-accent text-ink">
                  <ArrowUp size={13} strokeWidth={2} />
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
