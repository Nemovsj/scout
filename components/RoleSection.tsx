import { Check } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import type { RoleContent } from "@/lib/content";

export function RoleCard({
  role,
  delay = 0,
}: {
  role: RoleContent;
  delay?: number;
}) {
  return (
    <Reveal className="h-full" delay={delay}>
      <article
        id={role.id}
        aria-labelledby={`${role.id}-heading`}
        className="role-card group flex h-full scroll-mt-28 flex-col rounded-card border border-white/[0.09] bg-white/[0.02] p-5 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <span className="font-mono text-[9px] tracking-[0.1em] text-accent">
            {role.index}
          </span>
          <span className="h-px w-6 bg-white/20" aria-hidden="true" />
          <span className="eyebrow">{role.label}</span>
        </div>

        <h3
          id={`${role.id}-heading`}
          className="display mt-4 text-[clamp(1.7rem,2.5vw,2.35rem)]"
        >
          {role.headline.before}
          <em className="italic text-accent">{role.headline.emphasis}</em>
          {role.headline.after}
        </h3>

        <p className="mt-3 text-[12.5px] leading-6 text-white/55">
          {role.description}
        </p>

        <ul className="mt-4 grid gap-1.5 border-t border-white/[0.07] pt-4">
          {role.bullets.map((bullet, index) => (
            <li
              key={bullet}
              style={{ transitionDelay: `${index * 35}ms` }}
              className="role-bullet flex items-start gap-2 text-[11.5px] leading-5 text-white/65"
            >
              <Check
                size={13}
                strokeWidth={1.8}
                className="role-check mt-0.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              {bullet}
            </li>
          ))}
        </ul>
      </article>
    </Reveal>
  );
}
