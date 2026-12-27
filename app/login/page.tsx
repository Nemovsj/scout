import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getProfile, getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Log in — Scout",
  description: "Log in to your Scout athlete or recruiter profile.",
};

export default async function LoginPage() {
  const user = await getSessionUser();

  if (user) {
    redirect(getProfile(user.id) ? "/dashboard" : "/onboarding");
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      heading={
        <>
          Pick up where you <em className="italic text-accent">left off</em>.
        </>
      }
      blurb="Log in to your profile, your matches, and everything teams and recruiters can see."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
