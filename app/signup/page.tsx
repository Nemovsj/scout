import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getProfile, getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create your account — Scout",
  description:
    "Create your Scout account and build a profile for stats, film, and goals.",
};

export default async function SignupPage() {
  const user = await getSessionUser();

  if (user) {
    redirect(getProfile(user.id) ? "/dashboard" : "/onboarding");
  }

  return (
    <AuthShell
      eyebrow="Create your account"
      heading={
        <>
          Get seen <em className="italic text-accent">faster than</em> the next
          tryout.
        </>
      }
      blurb="One profile for your stats, film, and goals. It takes less than a minute to set up."
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
