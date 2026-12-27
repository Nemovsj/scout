"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const times = ["09:00", "10:00", "11:00", "12:00", "13:00"];

const bars = [
  {
    top: "10px",
    left: "0%",
    width: "34%",
    tone: "gray",
  },
  {
    top: "48px",
    left: "38%",
    width: "40%",
    tone: "green",
  },
  {
    top: "86px",
    left: "62%",
    width: "26%",
    tone: "gray",
  },
  {
    top: "124px",
    left: "76%",
    width: "20%",
    tone: "green",
  },
] as const;

export function TimelineCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const reduceMotion = useReducedMotion();

  return (
    <div ref={ref} className="glass flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <p className="card-label">
          <span className="dot" aria-hidden="true" />
          Recruiting timeline
        </p>
        <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-white/50">
          This week
        </span>
      </div>

      <div className="mt-5 flex justify-between font-mono text-[8px] uppercase tracking-[0.08em] text-white/50">
        {times.map((time) => (
          <span key={time}>{time}</span>
        ))}
      </div>

      <div className="relative mt-4 h-[158px] flex-1 overflow-hidden rounded-lg border border-white/[0.06] bg-white/[0.015]">
        <div className="absolute inset-0 grid grid-cols-5" aria-hidden="true">
          {times.map((time) => (
            <span key={time} className="border-r border-white/[0.05]" />
          ))}
        </div>

        <div className="timeline-scan" aria-hidden="true" />

        {bars.map((bar, index) => (
          <motion.span
            key={`${bar.top}-${bar.left}`}
            initial={{ scaleX: 0 }}
            animate={inView ? { scaleX: 1 } : { scaleX: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
              delay: reduceMotion ? 0 : 0.18 + index * 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`absolute h-[18px] origin-left rounded-full ${
              bar.tone === "green"
                ? "bg-accent/75"
                : "border border-white/[0.08] bg-white/[0.14]"
            }`}
            style={{ top: bar.top, left: bar.left, width: bar.width }}
            aria-hidden="true"
          />
        ))}

        <motion.span
          initial={{ scaleY: 0 }}
          animate={inView ? { scaleY: 1 } : { scaleY: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.9,
            delay: reduceMotion ? 0 : 0.5,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute bottom-0 left-[58%] top-0 w-px origin-top bg-accent/70"
          aria-hidden="true"
        >
          <span className="live-dot absolute left-1/2 top-[38px] size-1.5 -translate-x-1/2 rounded-full bg-accent" />
        </motion.span>
      </div>

      <div className="mt-auto flex items-center gap-4 border-t border-white/[0.06] pt-3.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-white/50">
          <span className="size-1.5 rounded-full bg-white/20" aria-hidden="true" />
          Outreach
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-white/50">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          Camps
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-white/50">
          <span className="size-1.5 rounded-full bg-white/20" aria-hidden="true" />
          Visits
        </span>
      </div>
    </div>
  );
}
