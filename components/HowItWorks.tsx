import { Reveal } from "@/components/Reveal";
import { steps } from "@/lib/content";

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-heading"
      className="border-t border-white/10 py-16 sm:py-20"
    >
      <div className="shell grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-12">
        <Reveal>
          <p className="eyebrow flex items-center gap-2">
            <span className="dot" aria-hidden="true" />
            How it works
          </p>
          <h2
            id="how-heading"
            className="display mt-4 text-[clamp(2.2rem,3.4vw,3.1rem)]"
          >
            Three steps. No <em className="italic text-accent">guesswork</em>.
          </h2>
          <p className="mt-4 max-w-sm text-[12.5px] leading-6 text-white/55">
            From a first profile to a verified introduction, the process stays
            clear at every stage.
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-3 sm:gap-4">
          {steps.map((step, index) => (
            <Reveal key={step.index} delay={index * 0.09} className="h-full">
              <div className="step-card group h-full border-t border-white/[0.15] pt-4">
                <p className="step-number font-serif text-2xl leading-none text-accent">
                  {step.index}
                </p>
                <h3 className="mt-3 text-[13px] font-medium text-white/90">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[11.5px] leading-5 text-white/50">
                  {step.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
