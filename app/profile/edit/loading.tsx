/** Edit profile skeleton shown while the form data resolves. */
export default function EditProfileLoading() {
  return (
    <div className="app min-h-svh" aria-busy="true">
      <span className="sr-only" role="status">
        Loading edit profile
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

        <div className="app-main app-main-wide px-3 pt-5 sm:px-5" aria-hidden="true">
          <div className="flex items-center justify-between gap-3">
            <div className="app-skeleton h-10 w-36 rounded-full" />
            <div className="app-skeleton h-10 w-32 rounded-full" />
          </div>
          <div className="app-skeleton mt-4 h-6 w-36 rounded-lg" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="app-card p-5">
                <div className="app-skeleton h-4 w-28 rounded-full" />
                <div className="app-skeleton mt-4 h-10 w-full rounded-xl" />
                <div className="app-skeleton mt-3 h-10 w-full rounded-xl" />
                <div className="app-skeleton mt-3 h-10 w-2/3 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
