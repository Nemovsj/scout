import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import type { Person } from "@/lib/people";
import { ROLES } from "@/lib/validation";

function roleLabel(role: Person["role"]) {
  return ROLES.find((item) => item.value === role)?.label ?? role;
}

/**
 * Right-rail follow list: people in the viewer's sport they do not follow
 * yet. Rows, not cards, so the panel stays calm.
 */
export function Suggestions({ people }: { people: Person[] }) {
  return (
    <section aria-labelledby="suggestions-heading" className="app-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="suggestions-heading" className="app-eyebrow">
          Worth following
        </h2>
        <Link
          href="/discover"
          className="app-faint text-[12px] transition-colors hover:text-[var(--ink)]"
        >
          See all
        </Link>
      </div>

      {people.length === 0 ? (
        <p className="app-muted mt-3 text-[13px] leading-5">
          You follow everyone here. Explore other sports to find more people.
        </p>
      ) : (
        <ul className="mt-2">
          {people.map((person) => (
            <li
              key={person.id}
              className="flex items-center gap-2.5 border-b app-rule-soft py-3 last:border-b-0 last:pb-0"
            >
              <Link
                href={`/profile/${person.id}`}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl transition-opacity hover:opacity-85"
              >
                <Avatar person={person} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="app-ink block truncate text-[13px] font-semibold leading-tight">
                    {person.name}
                  </span>
                  <span className="app-faint mt-0.5 block truncate text-[11.5px]">
                    {roleLabel(person.role)} · {person.sport}
                  </span>
                </span>
              </Link>
              <FollowButton userId={person.id} initialFollowing={false} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
