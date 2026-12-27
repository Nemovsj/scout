import { Plus } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { faqs } from "@/lib/content";
import { site } from "@/lib/site";

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 border-t border-white/10 py-16 sm:py-20"
    >
      <div className="shell grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12">
        <Reveal>
          <p className="eyebrow flex items-center gap-2">
            <span className="dot" aria-hidden="true" />
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="display mt-4 text-[clamp(2.2rem,3.5vw,3.2rem)]"
          >
            Questions, <em className="italic text-accent">answered</em>.
          </h2>
          <p className="mt-4 max-w-xs text-[12.5px] leading-6 text-white/50">
            Something else on your mind? Reach the team at{" "}
            {/* PLACEHOLDER contact address */}
            <a
              href={`mailto:${site.email}`}
              className="text-white/75 underline decoration-white/20 underline-offset-4 transition-colors hover:text-accent"
            >
              {site.email}
            </a>
            .
          </p>
        </Reveal>

        <div className="border-t border-white/10">
          {faqs.map((faq, index) => (
            <Reveal key={faq.question} delay={index * 0.035}>
              <details className="faq-item group border-b border-white/10">
                <summary className="faq-summary flex cursor-pointer list-none items-start justify-between gap-6 py-4 text-[12.5px] leading-5 text-white/80 transition-colors hover:text-white">
                  {faq.question}
                  <Plus
                    size={16}
                    strokeWidth={1.6}
                    className="faq-chevron mt-0.5 shrink-0 text-white/35 group-open:text-accent"
                    aria-hidden="true"
                  />
                </summary>
                <div className="faq-answer pb-4 pr-8 text-[11.5px] leading-5 text-white/50">
                  <p>{faq.answer}</p>
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
