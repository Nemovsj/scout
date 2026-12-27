/** Explore skeleton: search, filter row, and a 4-column clip mosaic. */
export default function ExploreLoading() {
  return (
    <div className="app app-explore min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading Explore
      </span>

      <div className="app-frame app-frame-wide">
        <div className="app-rail" aria-hidden="true">
          <div className="app-skeleton size-8 rounded-lg" />
          <div className="mt-8 w-full space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="app-skeleton size-9 rounded-xl" />
                <div className="app-skeleton h-2 w-10 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="app-main app-main-wide pt-5" aria-hidden="true">
          <div className="app-skeleton h-11 w-full max-w-[620px] rounded-full" />

          <div className="mt-4 flex items-center justify-between gap-6 border-b app-rule pb-4">
            <div className="flex items-center gap-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="app-skeleton h-3 w-14 rounded-full"
                />
              ))}
            </div>
            <div className="app-skeleton h-8 w-28 rounded-full" />
          </div>

          <div className="explore-mosaic-scope mt-5">
            <div className="explore-mosaic">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className={`app-skeleton rounded-[4px] ${
                    index === 1 ? "explore-mosaic-feature" : ""
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
