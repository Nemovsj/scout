import type { Metadata } from "next";
import Link from "next/link";
import { DesignShowcase } from "@/components/product/design-showcase";
import { PortalScope } from "@/components/product/portal-scope";
import { ThemeToggle } from "@/components/product/theme-toggle";
import { ToastProvider, buttonVariants } from "@/components/product/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Design system — ${site.name}`,
  description: "Product tokens and components in light and dark mode.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  return (
    <div className="pn min-h-svh">
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
          <div>
            <p className="font-data text-[10px] uppercase tracking-[0.14em] text-muted">
              {site.name} · product design system
            </p>
            <h1 className="pn-serif mt-2 text-[34px] leading-none text-fg sm:text-[42px]">
              Components, states, and themes
            </h1>
            <p className="mt-2 max-w-xl text-[12.5px] leading-5 text-muted">
              Every primitive used in the signed-in app, rendered in light and dark.
              Change the accent once in the tokens and the whole surface follows.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/app/feed"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Open product
            </Link>
          </div>
        </header>

        <div className="mt-7 grid gap-7 xl:grid-cols-2">
          {(["light", "dark"] as const).map((theme) => (
            <section
              key={theme}
              aria-labelledby={`${theme}-panel`}
              className="overflow-hidden rounded-[20px] border border-line-strong"
            >
              <div className="flex items-center justify-between border-b border-line bg-panel px-5 py-3">
                <h2
                  id={`${theme}-panel`}
                  className="font-data text-[10px] uppercase tracking-[0.14em] text-fg"
                >
                  {theme} theme
                </h2>
                <span className="font-data text-[9px] uppercase tracking-[0.1em] text-muted">
                  {theme === "light" ? "#FFFFFF ground" : "#050505 ground"}
                </span>
              </div>
              <PortalScope className="pn" theme={theme}>
                <ToastProvider>
                  <DesignShowcase />
                </ToastProvider>
              </PortalScope>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
