"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/site";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 30,
    mass: 0.25,
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function onScroll() {
      setScrolled(window.scrollY > 12);
    }

    onScroll();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 backdrop-blur-xl transition-[background-color,box-shadow] duration-500 ${
        scrolled
          ? "bg-ink/90 shadow-[0_1px_0_0_rgba(255,255,255,0.08)]"
          : "bg-ink/65"
      }`}
    >
      <nav
        aria-label="Primary"
        className="shell grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-4"
      >
        <a
          href="#top"
          className="group justify-self-start rounded-md"
          aria-label={`${site.name} home`}
        >
          <Logo />
        </a>

        <div className="hidden items-center gap-7 justify-self-center lg:flex">
          {site.nav.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="nav-link"
              aria-current={item.active ? "location" : undefined}
            >
              {item.active ? (
                <span className="dot pulse-dot" aria-hidden="true" />
              ) : null}
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center justify-self-end gap-2">
          <div className="hidden items-center rounded-pill border border-white/[0.12] bg-white/[0.03] p-1 pl-3 sm:flex">
            <Link
              href="/login"
              className="px-3 text-[12px] text-white/60 transition-colors hover:text-white"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="btn btn-white h-8 px-4 text-[11px] font-medium"
            >
              Create account
            </Link>
          </div>

          <Link
            href="/signup"
            className="btn btn-white h-9 px-4 text-[11px] sm:hidden"
          >
            Sign up
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-9 place-items-center rounded-full border border-white/[0.12] text-white/70 transition-colors hover:border-white/30 hover:text-white lg:hidden"
          >
            {open ? (
              <X size={16} aria-hidden="true" />
            ) : (
              <Menu size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-accent/70"
        style={{ scaleX: progress }}
      />

      {open ? (
        <div
          id="mobile-nav"
          className="animate-fade-up border-t border-white/10 bg-ink/95 px-5 py-5 backdrop-blur-xl lg:hidden"
        >
          <div className="flex flex-col">
            {site.nav.map((item, index) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${index * 45}ms` }}
                className="menu-item flex items-center gap-2 border-b border-white/[0.06] py-3.5 text-sm text-white/70 transition-colors hover:text-white"
              >
                {item.active ? (
                  <span className="dot" aria-hidden="true" />
                ) : null}
                {item.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${site.nav.length * 45}ms` }}
              className="menu-item mt-4 text-sm text-white/70 transition-colors hover:text-white"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${(site.nav.length + 1) * 45}ms` }}
              className="menu-item mt-3 text-sm text-white/70 transition-colors hover:text-white"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
