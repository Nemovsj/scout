"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type RevealDirection = "up" | "down" | "left" | "right" | "scale";

const offsets: Record<RevealDirection, { x?: number; y?: number; scale?: number }> = {
  up: { y: 18 },
  down: { y: -18 },
  left: { x: 18 },
  right: { x: -18 },
  scale: { scale: 0.97 },
};

export function Reveal({
  children,
  className,
  delay = 0,
  direction = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: RevealDirection;
}) {
  // Reduced-motion visibility is handled in globals.css so the server and
  // client always render identical markup. Switching wrappers here would
  // cause a hydration mismatch when the preference is known on the client.
  return (
    <motion.div
      className={className}
      data-reveal
      initial={{ opacity: 0, filter: "blur(8px)", ...offsets[direction] }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: 0.8,
        delay,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      }}
    >
      {children}
    </motion.div>
  );
}
