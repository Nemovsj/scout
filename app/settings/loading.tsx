/** Settings skeleton: rail, section list, and a panel. */
export default function SettingsLoading() {
  return (
    <div className="app min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading settings
      </span>

      <div className="app-frame app-frame-wide">
        <div className="app-rail" aria-hidden="true">
          <div className="app-skeleton size-8 rounded-lg" />
          <div className="mt-8 w-full space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex flex-col items-center gap-1.5">
                <div className="app-skeleton size-9 rounded-xl" />
                <div className="app-skeleton h-2 w-10 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="app-main app-main-wide px-2 pt-6 sm:px-3" aria-hidden="true">
          <div className="app-skeleton h-6 w-28 rounded-lg" />
          <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="app-skeleton h-9 w-full rounded-lg" />
              ))}
            </div>
            <div className="rounded-2xl bg-[var(--paper)] p-6">
              <div className="app-skeleton h-5 w-32 rounded-lg" />
              <div className="mt-6 space-y-5">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <div className="app-skeleton h-3 w-24 rounded-full" />
                    <div className="app-skeleton h-10 w-full rounded-xl" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
