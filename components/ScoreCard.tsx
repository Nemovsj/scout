"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AnimatedValue } from "@/components/AnimatedValue";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const linePath =
  "M 6 96 L 63 80 L 120 85 L 177 62 L 234 68 L 291 42 L 348 27";

export function ScoreCard() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="glass flex h-full flex-col p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="card-label">
          <span className="dot" aria-hidden="true" />
          Profile strength
        </p>

        <span className="inline-flex shrink-0 items-center gap-2 rounded-pill border border-accent/25 bg-accent/[0.07] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-accent">
          <span
            className="relative inline-flex h-3 w-5 items-center rounded-full bg-accent/25"
            aria-hidden="true"
          >
            <span className="live-dot absolute right-0.5 size-2 rounded-full bg-accent" />
          </span>
          AI match on
        </span>
      </div>

      <div className="relative mt-7 flex items-end gap-2">
        <div className="score-glow" aria-hidden="true" />
        <p
          aria-hidden="true"
          className="relative z-10 font-serif text-[4.75rem] leading-[0.8] tracking-[-0.03em] text-white sm:text-[5.75rem]"
        >
          <AnimatedValue value={85} duration={1400} />
        </p>
        <p className="relative z-10 pb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
          / 100
        </p>
        <span className="sr-only">85 out of 100</span>
      </div>

      <div className="mt-8 flex-1">
        <div className="relative h-[160px] w-full">
          <svg
            viewBox="0 0 360 120"
            className="h-full w-full overflow-visible text-accent"
            role="img"
            aria-label="Sample profile strength trend rising across the last seven days"
          >
            <defs>
              <linearGradient id="score-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[24, 60, 96].map((y) => (
              <line
                key={y}
                x1="6"
                x2="354"
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="1"
              />
            ))}

            <path
              d={`${linePath} L 348 120 L 6 120 Z`}
              fill="url(#score-area)"
            />

            <motion.path
              d={linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: reduceMotion ? 0 : 1.1, ease: "easeOut" }}
            />

            <circle cx="348" cy="27" r="3.5" fill="currentColor" />
            <circle
              className="score-endpoint"
              cx="348"
              cy="27"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.3"
            />
          </svg>
        </div>

        <div className="mt-3 flex justify-between font-mono text-[8px] uppercase tracking-[0.12em] text-white/50">
          {days.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-3">
        <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/50">
          Sample profile
        </p>
        <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/50">
          Last 7 days
        </p>
      </div>
    </div>
  );
}
