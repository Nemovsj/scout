/** Profile skeleton shown while the profile data resolves. */
export default function ProfileLoading() {
  return (
    <div className="app min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading profile
      </span>

      <div className="app-frame">
        <div className="app-rail" aria-hidden="true">
          <div className="app-skeleton size-8 rounded-lg" />
          <div className="mt-8 space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="app-skeleton h-9 w-full rounded-xl" />
            ))}
          </div>
        </div>

        <div className="app-main pt-5" aria-hidden="true">
          <div className="app-skeleton h-36 w-full rounded-2xl sm:h-48" />
          <div className="relative -mt-12 px-3 sm:-mt-14 sm:px-5">
            <div className="app-skeleton size-[104px] rounded-full border-4 border-[var(--canvas)]" />
            <div className="app-skeleton mt-4 h-8 w-48 rounded-lg" />
            <div className="app-skeleton mt-2 h-3 w-32 rounded-full" />
            <div className="app-skeleton mt-4 h-3 w-56 rounded-full" />
            <div className="mt-5 flex gap-2">
              <div className="app-skeleton h-9 w-28 rounded-full" />
              <div className="app-skeleton h-9 w-24 rounded-full" />
            </div>
            <div className="app-skeleton mt-5 h-12 w-full rounded-xl" />
            <div className="app-skeleton mt-4 h-11 w-full rounded-xl" />
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {Array.from({ length: 9 }).map((_, index) => (
                <div key={index} className="app-skeleton aspect-square rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
