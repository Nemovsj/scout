import { Instagram, Linkedin, Youtube } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { footerColumns } from "@/lib/content";
import { site } from "@/lib/site";

const socials = [
  { label: "LinkedIn", href: "#", Icon: Linkedin },
  { label: "Instagram", href: "#", Icon: Instagram },
  { label: "YouTube", href: "#", Icon: Youtube },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 py-10 sm:py-12">
      <div className="shell">
        <div className="grid gap-9 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-8">
          <Reveal>
            <a
              href="#top"
              className="group inline-flex rounded-md"
              aria-label={`${site.name} home`}
            >
              <Logo />
            </a>
            <p className="mt-5 max-w-[15rem] text-[12px] leading-6 text-white/45">
              {site.tagline} Built as a first draft with placeholder content.
            </p>

            {/* PLACEHOLDER social links: add real profiles before launch. */}
            <div className="mt-6 flex items-center gap-2">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={`${label} (placeholder link)`}
                  className="social-link grid size-8 place-items-center rounded-full border border-white/10 text-white/45 transition-colors hover:border-white/25 hover:text-white"
                >
                  <Icon size={13} strokeWidth={1.6} aria-hidden="true" />
                </a>
              ))}
            </div>
          </Reveal>

          {footerColumns.map((column, index) => (
            <Reveal key={column.title} delay={0.06 + index * 0.04}>
              <nav aria-label={column.title}>
                <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/55">
                  {column.title}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="footer-link text-[12px] text-white/55 transition-colors hover:text-white"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.16} className="mt-9 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/50">
            © {year} {site.name}. Draft site with placeholder content.
          </p>
          <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/50">
            Designed for athletes, coaches, recruiters, and trainers.
          </p>
        </Reveal>
      </div>
    </footer>
  );
}
