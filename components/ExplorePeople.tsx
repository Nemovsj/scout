"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { exploreRoleLabel, statLine } from "@/lib/explore";
import type { Person } from "@/lib/people";
import { useBackClose } from "@/lib/useBackClose";

function PersonCard({
  person,
  following,
  className = "",
}: {
  person: Person;
  following: boolean;
  className?: string;
}) {
  const stats = statLine(person);

  return (
    <li
      className={`flex flex-col gap-3 rounded-xl border app-rule bg-[var(--paper)] p-3 ${className}`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Link
          href={`/profile/${person.id}`}
          aria-label={`Open ${person.name}'s profile`}
          className="shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar person={person} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/profile/${person.id}`}
            className="block truncate text-[13.5px] font-semibold leading-tight text-[var(--ink)] hover:underline hover:underline-offset-2"
          >
            {person.name}
          </Link>
          <p className="mt-1 truncate text-[11.5px] text-[var(--muted)]">
            {exploreRoleLabel(person.role)} · {person.sport}
          </p>
          {person.school ? (
            <p className="mt-0.5 truncate text-[11.5px] text-[var(--faint)]">
              {person.school}
            </p>
          ) : null}
        </div>
      </div>

      {stats ? (
        <p className="truncate text-[11.5px] font-medium text-[var(--ink)]">
          {stats}
        </p>
      ) : null}

      <FollowButton
        userId={person.id}
        initialFollowing={following}
        accent
        className="mt-auto w-full"
      />
    </li>
  );
}

function PeopleDialog({
  people,
  following,
  onClose,
}: {
  people: Person[];
  following: Set<string>;
  onClose: () => void;
}) {
  const closeDialog = useBackClose(true, onClose);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeDialog();
      }
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeDialog]);

  return (
    <div
      className="app-portal app-explore app-modal fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="People to follow"
        className="app-modal-panel pop-in flex max-h-[84svh] w-[min(980px,94vw)] flex-col overflow-hidden rounded-2xl bg-[var(--paper)] text-[var(--ink)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b app-rule px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
              People to follow
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">
              {people.length} {people.length === 1 ? "person" : "people"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeDialog()}
            aria-label="Close people list"
            className="app-icon-btn -mr-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-sm:grid-cols-1">
            {people.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                following={following.has(person.id)}
                className="min-w-0"
              />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * One horizontal row of people worth following. "See all" opens the full
 * list in a dialog over Explore. No ages and no contact shortcuts here.
 */
export function ExplorePeopleRow({
  people,
  allPeople,
  following,
}: {
  /** Unfollowed suggestions for the horizontal row. */
  people: Person[];
  /** Full filtered list shown by "See all". */
  allPeople: Person[];
  following: Set<string>;
}) {
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  if (allPeople.length === 0) return null;

  return (
    <section
      className="mt-7 border-t app-rule pt-5"
      aria-labelledby="people-to-follow"
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="people-to-follow"
          className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink)]"
        >
          People to follow
        </h2>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-[12.5px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] hover:underline hover:underline-offset-4"
        >
          See all
        </button>
      </div>

      {people.length > 0 ? (
        <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
          {people.map((person) => (
            <PersonCard
              key={person.id}
              person={person}
              following={following.has(person.id)}
              className="w-[232px] shrink-0"
            />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[12.5px] text-[var(--muted)]">
          You already follow everyone here. Use See all to look again.
        </p>
      )}

      {open && portalReady
        ? createPortal(
            <PeopleDialog
              people={allPeople}
              following={following}
              onClose={() => setOpen(false)}
            />,
            document.body,
          )
        : null}
    </section>
  );
}
