"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Quiet sign-out control used at the bottom of the app rail. */
export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      title="Log out"
      className="w-full text-center text-[10px] leading-tight text-[var(--muted)] transition-colors hover:text-[var(--ink)] disabled:opacity-60"
    >
      {pending ? "Logging out..." : "Log out"}
    </button>
  );
}
