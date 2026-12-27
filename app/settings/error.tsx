"use client";

import Link from "next/link";

/** Route error state when Settings cannot load. */
export default function SettingsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="app flex min-h-svh items-center justify-center px-6">
      <div className="w-full max-w-[380px] rounded-2xl bg-[var(--paper)] p-6 text-center">
        <h1 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
          Settings could not load
        </h1>
        <p className="mt-2 text-[13px] leading-5 text-[var(--muted)]">
          Check your connection and try again.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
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
