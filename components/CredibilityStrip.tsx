import { pilotLogos } from "@/lib/content";

export function CredibilityStrip() {
  return (
    <section
      aria-labelledby="pilot-heading"
      className="border-y border-white/[0.08] py-8"
    >
      <div className="shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <h2 id="pilot-heading" className="eyebrow shrink-0">
          Piloting with
        </h2>

        {/*
          PLACEHOLDER LOGO SLOTS
          Replace these dashed slots with approved pilot school and pilot team
          logos only after written permission. No third-party marks should be
          added without sign-off.
        */}
        <div className="flex flex-wrap items-stretch gap-3">
          {pilotLogos.map((slot) => (
            <div
              key={slot.label}
              className="flex h-14 w-[186px] items-center justify-center gap-3 rounded-xl border border-dashed border-white/[0.14] bg-white/[0.02] px-4"
            >
              <span className="h-5 w-5 rounded-md border border-white/[0.14]" aria-hidden="true" />
              <span className="flex flex-col">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                  {slot.label}
                </span>
                <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/50">
                  {slot.note}
                </span>
              </span>
            </div>
          ))}

          <p className="flex max-w-[128px] items-center font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-white/50 sm:pl-2">
            Real logos added after approval
          </p>
        </div>
      </div>
    </section>
  );
}
