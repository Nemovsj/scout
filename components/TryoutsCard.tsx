"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";

const rows = [
  {
    initials: "WB",
    title: "Fall showcase: guards",
    meta: "Basketball · Nov 24",
    status: "Open",
  },
  {
    initials: "GH",
    title: "Open turf: midfielders",
    meta: "Soccer · Nov 28",
    status: "Closing soon",
  },
  {
    initials: "MC",
    title: "Pitcher development day",
    meta: "Baseball · Dec 02",
    status: "Full",
  },
  {
    initials: "EC",
    title: "Winter strength trial",
    meta: "Track · Dec 09",
    status: "Draft",
  },
] as const;

const statusStyles: Record<string, string> = {
  Open: "border-accent/25 bg-accent/[0.08] text-accent",
  "Closing soon": "border-white/[0.15] bg-white/[0.06] text-white/70",
  Full: "border-white/10 text-white/50",
  Draft: "border-dashed border-white/[0.14] text-white/50",
};

export function TryoutsCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const reduceMotion = useReducedMotion();

  return (
    <div ref={ref} className="glass flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <p className="card-label">
          <span className="dot" aria-hidden="true" />
          Tryouts
        </p>
        <MoreHorizontal
          size={14}
          className="text-white/35"
          aria-hidden="true"
        />
      </div>

      <div className="mt-4 flex-1 space-y-1.5">
        {rows.map((row, index) => (
          <motion.div
            key={row.title}
            initial={{ opacity: 0, x: -12 }}
            animate={inView ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
            whileHover={reduceMotion ? undefined : { x: 2 }}
            transition={{
              duration: reduceMotion ? 0 : 0.55,
              delay: reduceMotion ? 0 : 0.12 + index * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2.5 transition-colors hover:border-white/[0.14] hover:bg-white/[0.045]"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] font-mono text-[8px] tracking-wide text-white/70">
              {row.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-medium leading-tight text-white/85">
                {row.title}
              </p>
              <p className="mt-1 truncate font-mono text-[8px] uppercase tracking-[0.1em] text-white/55">
                {row.meta}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-pill border px-2 py-[3px] font-mono text-[7px] uppercase tracking-[0.08em] ${
                statusStyles[row.status] ?? statusStyles.Draft
              }`}
            >
              {row.status}
            </span>
          </motion.div>
        ))}
      </div>

      <p className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-[8px] uppercase tracking-[0.14em] text-white/50">
        Sample tryouts
      </p>
    </div>
  );
}
