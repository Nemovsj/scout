"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import type { AccountRole } from "@/lib/auth";
import { EXPLORE_FILTERS } from "@/lib/explore";
import { SPORTS } from "@/lib/sports";

function buildHref({
  query,
  role,
  sport,
}: {
  query?: string;
  role?: AccountRole;
  sport?: string;
}) {
  const params = new URLSearchParams();
  if (query?.trim()) params.set("q", query.trim());
  if (role) params.set("role", role);
  if (sport) params.set("sport", sport);
  const search = params.toString();
  return search ? `/discover?${search}` : "/discover";
}

/**
 * Explore controls: one search bar, one row of role filters, and the sport
 * picker at the right end. Search updates the URL as you type so filters stay
 * shareable and back/forward keep working.
 */
export function ExploreToolbar({
  query,
  role,
  sport,
}: {
  query: string;
  role?: AccountRole;
  sport?: string;
}) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const [pending, setPending] = useState(false);
  const syncedQuery = useRef(query);

  useEffect(() => {
    if (syncedQuery.current !== query) {
      syncedQuery.current = query;
      setText(query);
    }
  }, [query]);

  function navigate(
    options: {
      nextQuery?: string;
      nextRole?: AccountRole;
      nextSport?: string;
    } = {},
  ) {
    const href = buildHref({
      query: "nextQuery" in options ? options.nextQuery : text,
      role: "nextRole" in options ? options.nextRole : role,
      sport: "nextSport" in options ? options.nextSport : sport,
    });
    setPending(true);
    router.replace(href, { scroll: false });
  }

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === query) return;

    const timer = window.setTimeout(() => {
      const href = buildHref({ query: trimmed, role, sport });
      setPending(true);
      router.replace(href, { scroll: false });
    }, 240);

    return () => window.clearTimeout(timer);
  }, [text, query, role, sport, router]);

  useEffect(() => {
    setPending(false);
  }, [query, role, sport]);

  return (
    <div>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          navigate();
        }}
        className="relative max-w-[620px]"
      >
        <Search
          size={17}
          strokeWidth={1.9}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--faint)]"
        />
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search people, schools, sports"
          aria-label="Search people, schools, sports"
          autoComplete="off"
          className="explore-search h-11 w-full rounded-full border app-rule bg-[var(--paper)] pl-11 pr-11 text-[13.5px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--faint)]"
        />
        {text ? (
          <button
            type="button"
            onClick={() => {
              setText("");
              navigate({ nextQuery: "" });
            }}
            aria-label="Clear search"
            className="absolute right-3.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[var(--faint)] transition-colors hover:bg-black/[0.05] hover:text-[var(--ink)]"
          >
            <X size={15} aria-hidden="true" />
          </button>
        ) : pending ? (
          <span
            aria-hidden="true"
            className="absolute right-4 top-1/2 size-2 -translate-y-1/2 animate-pulse rounded-full bg-[var(--accent)]"
          />
        ) : null}
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b app-rule pb-3">
        <ul
          className="no-scrollbar flex items-center gap-5 overflow-x-auto"
          aria-label="Filter by role"
        >
          {EXPLORE_FILTERS.map((filter) => {
            const active = filter.value === role;
            return (
              <li key={filter.label} className="shrink-0">
                <Link
                  href={buildHref({ query, role: filter.value, sport })}
                  aria-current={active ? "true" : undefined}
                  className={`relative inline-flex h-7 items-center text-[13px] transition-colors max-lg:h-11 ${
                    active
                      ? "font-semibold text-[var(--accent-strong)]"
                      : "font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {filter.label}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-[var(--accent)] max-lg:bottom-0"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <label className="relative inline-flex shrink-0 items-center">
          <span className="sr-only">Filter by sport</span>
          <select
            value={sport ?? ""}
            onChange={(event) =>
              navigate({
                nextSport: event.target.value || undefined,
              })
            }
            className="h-8 cursor-pointer appearance-none rounded-full border app-rule bg-[var(--paper)] pl-3.5 pr-8 text-[12.5px] font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--rule-strong)] focus:border-[var(--ink)] max-lg:h-11"
          >
            <option value="">All sports</option>
            {SPORTS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
        </label>
      </div>
    </div>
  );
}
