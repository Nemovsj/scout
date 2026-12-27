"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { SPORTS, searchSports } from "@/lib/sports";

const POPULAR = [
  "Basketball",
  "Soccer",
  "Football",
  "Baseball",
  "Track and Field",
  "Swimming",
  "Tennis",
];

/**
 * Searchable sport picker over the full catalog. Typing filters; Enter picks
 * the highlighted match. The list never renders in full, so the page does not
 * turn into a scrolling wall of sports.
 */
export function SportPicker({
  value,
  onChange,
  error,
  inputId = "onboarding-sport",
  placeholder,
}: {
  value: string;
  onChange: (sport: string) => void;
  error?: string;
  inputId?: string;
  placeholder?: string;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchSports(query), [query]);
  const showHint = open && query.trim().length === 0;

  function select(sport: string) {
    setQuery(sport);
    onChange(sport);
    setOpen(false);
    setActiveIndex(0);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) =>
        results.length === 0 ? 0 : Math.min(index + 1, results.length - 1),
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === "Enter" && open) {
      const choice = results[activeIndex] ?? results[0];
      if (choice) {
        event.preventDefault();
        select(choice);
      }
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div className="relative">
        <Search
          size={13}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[var(--faint)]"
        />
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls="sport-options"
          aria-autocomplete="list"
          aria-activedescendant={
            open && results[activeIndex]
              ? `sport-option-${activeIndex}`
              : undefined
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          autoComplete="off"
          value={query}
          placeholder={placeholder ?? `Search ${SPORTS.length} sports…`}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
            if (value) onChange("");
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="app-field app-field-search"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear sport"
            onClick={() => {
              setQuery("");
              onChange("");
              setActiveIndex(0);
              setOpen(true);
              inputRef.current?.focus();
            }}
            className="absolute right-0 top-1/2 -translate-y-1/2 text-[var(--faint)] transition-colors hover:text-[var(--ink)]"
          >
            <X size={13} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={`${inputId}-error`} className="mt-1.5 text-[11px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      {/* Quick picks keep the common answers one click away. */}
      {!value && !open ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {POPULAR.map((sport) => (
            <button
              key={sport}
              type="button"
              onClick={() => select(sport)}
              className="app-muted text-[11px] underline decoration-[var(--rule)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--ink)]"
            >
              {sport}
            </button>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="app-panel absolute z-20 mt-2 w-full overflow-hidden shadow-[0_24px_48px_-28px_rgba(23,23,15,0.4)]">
          {showHint ? (
            <p className="px-3.5 py-3 text-[11px] leading-5 app-faint">
              Start typing to search all {SPORTS.length} sports.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3.5 py-3 text-[11px] leading-5 app-faint">
              No match. Try a different spelling.
            </p>
          ) : (
            <ul
              id="sport-options"
              role="listbox"
              aria-label="Sports"
              className="max-h-56 overflow-y-auto py-1"
            >
              {results.map((sport, index) => (
                <li key={sport} role="option" aria-selected={sport === value}>
                  <button
                    type="button"
                    id={`sport-option-${index}`}
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(sport)}
                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[12px] transition-colors ${
                      index === activeIndex
                        ? "bg-[var(--ink)] text-[var(--paper)]"
                        : "app-soft"
                    }`}
                  >
                    {sport}
                    {sport === value ? (
                      <Check
                        size={12}
                        aria-hidden="true"
                        className="opacity-70"
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="app-faint border-t app-rule px-3.5 py-2 text-[9.5px] uppercase tracking-[0.12em]">
            {results.length > 0
              ? `${results.length} shown · Enter to select`
              : `${SPORTS.length} sports in the catalog`}
          </p>
        </div>
      ) : null}
    </div>
  );
}
