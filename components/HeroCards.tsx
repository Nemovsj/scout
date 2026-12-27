import { ScoreCard } from "@/components/ScoreCard";
import { TimelineCard } from "@/components/TimelineCard";
import { TryoutsCard } from "@/components/TryoutsCard";

const particles = [
  { left: "5%", top: "16%", size: 2, delay: "0s" },
  { left: "18%", top: "78%", size: 3, delay: "-2.4s" },
  { left: "38%", top: "8%", size: 2, delay: "-4.1s" },
  { left: "68%", top: "82%", size: 2, delay: "-1.2s" },
  { left: "88%", top: "24%", size: 3, delay: "-3.3s" },
  { left: "94%", top: "68%", size: 2, delay: "-5.2s" },
] as const;

export function HeroCards() {
  return (
    <div className="relative isolate">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {particles.map((particle) => (
          <span
            key={`${particle.left}-${particle.top}`}
            className="dust"
            style={{
              left: particle.left,
              top: particle.top,
              width: particle.size,
              height: particle.size,
              animationDelay: particle.delay,
            }}
          />
        ))}
      </div>

      <div className="stage-glow" aria-hidden="true" />

      <div className="relative mx-auto grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[1fr_1.2fr_1fr]">
        <div className="card-float card-float-left hidden h-full lg:block">
          <div className="card-tilt-left h-full">
            <TryoutsCard />
          </div>
        </div>

        <div className="card-float card-float-center relative z-10 mx-auto h-full w-full max-w-[520px] lg:-mt-1 lg:max-w-none">
          <ScoreCard />
        </div>

        <div className="card-float card-float-right hidden h-full lg:block">
          <div className="card-tilt-right h-full">
            <TimelineCard />
          </div>
        </div>
      </div>
    </div>
  );
}
