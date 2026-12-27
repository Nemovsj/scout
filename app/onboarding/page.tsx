import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { getProfile, getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Set up your profile — Scout",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (profile) redirect("/dashboard");

  return (
    <div className="app min-h-svh">
      <header className="border-b app-rule">
        <div className="mx-auto flex max-w-[1000px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link
            href="/"
            aria-label="Scout home"
            className="app-ink"
          >
            <Logo />
          </Link>
          <p className="app-faint truncate text-[10px]">
            Signed in as {user.email}
          </p>
        </div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-[1000px] px-5 pb-24 pt-10 sm:px-8 sm:pt-14"
      >
        <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,520px)] lg:gap-20">
          <div>
            <p className="app-eyebrow">Setup</p>
            <h1 className="app-h1 mt-2">Tell us about you</h1>
            <p className="app-muted mt-3 text-[12px] leading-6">
              Your sport and role decide who shows up in your feed and who can
              find you on Scout.
            </p>
          </div>

          <div>
            <OnboardingFlow />
          </div>
        </div>
      </main>
    </div>
  );
}
