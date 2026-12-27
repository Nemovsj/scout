"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Root error state shown when a route fails to load. */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="app flex min-h-svh items-center justify-center px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <div className="w-full max-w-[380px] rounded-2xl bg-[var(--paper)] p-6 text-center">
        <h1 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
          Something went wrong
        </h1>
        <p className="mt-2 text-[13px] leading-5 text-[var(--muted)]">
          Check your connection and try again.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={reset} className="app-btn">
            Try again
          </button>
          <Link href="/dashboard" className="app-btn-quiet">
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
