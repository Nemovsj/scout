import { Check } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { plans } from "@/lib/content";

export function Pricing() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="scroll-mt-24 border-t border-white/10 py-16 sm:py-20"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="dot" aria-hidden="true" />
              Pricing
            </p>
            <h2
              id="pricing-heading"
              className="display mt-4 text-[clamp(2.2rem,3.6vw,3.25rem)]"
            >
              Start free. Upgrade when it{" "}
              <em className="italic text-accent">matters</em>.
            </h2>
          </div>
          <p className="max-w-xs text-[12.5px] leading-6 text-white/50">
            Athletes always have a free profile. Paid plans are for deeper
            recruiting tools and team operations.
          </p>
        </Reveal>

        <div className="mt-9 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan, index) => (
            <Reveal key={plan.name} delay={index * 0.07} className="h-full">
              <div
                className={`plan-card group relative flex h-full flex-col overflow-hidden rounded-card border p-5 ${
                  plan.featured
                    ? "plan-card-featured border-accent/30 bg-accent/[0.035]"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/55">
                    {plan.name}
                  </h3>
                  {plan.badge ? (
                    <span className="plan-badge rounded-pill border border-accent/25 px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] text-accent">
                      {plan.badge}
                    </span>
                  ) : null}
                </div>

                <p className="mt-4 min-h-[2.5rem] font-serif text-[2.2rem] leading-none tracking-[-0.02em] text-white">
                  {plan.price}
                  <sup className="ml-0.5 align-top font-mono text-[9px] text-white/35">
                    *
                  </sup>
                  {plan.cadence ? (
                    <span className="ml-1.5 font-sans text-[10px] font-normal tracking-normal text-white/50">
                      {plan.cadence}
                    </span>
                  ) : null}
                </p>

                <p className="mt-2 min-h-[2rem] text-[11.5px] leading-5 text-white/55">
                  {plan.description}
                </p>

                <ul className="mt-4 flex-1 space-y-2 border-t border-white/[0.08] pt-4">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-[10.5px] leading-5 text-white/60"
                    >
                      <Check
                        size={12}
                        strokeWidth={2}
                        className="plan-check mt-1 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                <a
                  href="/signup"
                  className={`btn mt-5 h-10 w-full text-[11px] ${
                    plan.featured ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="mt-4 font-mono text-[8px] uppercase leading-relaxed tracking-[0.12em] text-white/50">
          * Placeholder pricing shown for layout. Plans and amounts will be
          confirmed before launch.
        </p>
      </div>
    </section>
  );
}
