/** Messages skeleton: rail, conversation column, and an empty thread pane. */
export default function MessagesLoading() {
  return (
    <div className="app app-fill min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading messages
      </span>

      <div className="app-frame app-frame-full">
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

        <div className="app-main app-main-full" aria-hidden="true">
          <div className="flex h-full min-h-0 flex-1">
            <div className="hidden w-full shrink-0 border-r app-rule p-5 lg:block lg:w-[340px]">
              <div className="flex items-center justify-between">
                <div className="app-skeleton h-6 w-32 rounded-lg" />
                <div className="app-skeleton size-9 rounded-full" />
              </div>
              <div className="app-skeleton mt-4 h-10 w-full rounded-xl" />
              <div className="mt-5 space-y-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="app-skeleton size-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="app-skeleton h-3 w-2/3 rounded-full" />
                      <div className="app-skeleton h-2.5 w-1/2 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden flex-1 items-center justify-center lg:flex">
              <div className="app-skeleton h-4 w-56 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
