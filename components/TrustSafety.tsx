import { BadgeCheck, Database, Lock, Users } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { trustPoints } from "@/lib/content";

const icons = [Users, BadgeCheck, Lock, Database];

export function TrustSafety() {
  return (
    <section
      id="safety"
      aria-labelledby="safety-heading"
      className="scroll-mt-24 border-t border-white/10 py-16 sm:py-20"
    >
      <div className="shell grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
        <Reveal>
          <p className="eyebrow flex items-center gap-2">
            <span className="dot" aria-hidden="true" />
            Trust and safety
          </p>
          <h2
            id="safety-heading"
            className="display mt-4 text-[clamp(2.2rem,3.5vw,3.2rem)]"
          >
            A safer place to be <em className="italic text-accent">seen</em>.
          </h2>
          <p className="mt-4 max-w-md text-[12.5px] leading-6 text-white/55">
            Many athletes on the platform are minors. The product is designed
            around that reality from the first account to the last message.
          </p>
          <p className="mt-5 max-w-md rounded-panel border border-white/[0.08] bg-white/[0.02] p-3.5 font-mono text-[8.5px] uppercase leading-relaxed tracking-[0.12em] text-white/55">
            Draft policy summary. Final safety and privacy policies require
            legal review before launch.
          </p>
        </Reveal>

        <div className="grid overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-2 sm:gap-px">
          {trustPoints.map((point, index) => {
            const Icon = icons[index] ?? Lock;
            return (
              <Reveal
                key={point.title}
                delay={0.08 + index * 0.055}
                direction={index % 2 === 0 ? "left" : "right"}
                className="h-full"
              >
                <div className="trust-cell group flex h-full flex-col bg-ink p-4 sm:p-5">
                  <Icon
                    size={15}
                    strokeWidth={1.6}
                    className="trust-icon text-accent"
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-[13px] font-medium text-white/90">
                    {point.title}
                  </h3>
                  <p className="mt-2 text-[11.5px] leading-5 text-white/50">
                    {point.body}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
