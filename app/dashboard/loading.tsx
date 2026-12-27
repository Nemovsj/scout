/** Feed skeleton shown while the dashboard's server data resolves. */
export default function DashboardLoading() {
  return (
    <div className="app min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading your feed
      </span>

      <div className="app-frame">
        <div className="app-rail" aria-hidden="true">
          <div className="app-skeleton h-8 w-24 rounded-lg" />
          <div className="mt-8 space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="app-skeleton h-9 w-full rounded-xl"
              />
            ))}
          </div>
        </div>

        <div className="app-main pt-6" aria-hidden="true">
          <div className="app-skeleton h-3 w-32 rounded-full" />
          <div className="app-skeleton mt-3 h-9 w-56 rounded-lg" />

          <div className="mt-6 space-y-4">
            <div className="app-card p-4">
              <div className="flex items-center gap-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex flex-col items-center gap-2">
                    <div className="app-skeleton size-14 rounded-full" />
                    <div className="app-skeleton h-2.5 w-10 rounded-full" />
                  </div>
                ))}
              </div>
            </div>

            <div className="app-card p-4">
              <div className="flex items-center gap-3">
                <div className="app-skeleton size-10 rounded-full" />
                <div className="app-skeleton h-10 flex-1 rounded-full" />
              </div>
            </div>

            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="app-card p-5">
                <div className="flex items-center gap-3">
                  <div className="app-skeleton size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="app-skeleton h-3 w-40 rounded-full" />
                    <div className="app-skeleton h-2.5 w-28 rounded-full" />
                  </div>
                </div>
                <div className="app-skeleton mt-4 h-3 w-full rounded-full" />
                <div className="app-skeleton mt-2 h-3 w-4/5 rounded-full" />
                <div className="app-skeleton mt-4 h-10 w-40 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="app-aside" aria-hidden="true">
          <div className="app-card h-48 p-4" />
        </div>
      </div>
    </div>
  );
}
