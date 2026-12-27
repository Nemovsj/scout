"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export type FilterSection = {
  id: string;
  title: string;
  options: { value: string; label: string; count?: number }[];
};

export function FilterPanel({
  sections,
  selected,
  onToggle,
  onClear,
  radius,
  onRadiusChange,
  className,
}: {
  sections: FilterSection[];
  selected: Record<string, string[]>;
  onToggle: (sectionId: string, value: string) => void;
  onClear?: () => void;
  radius?: number;
  onRadiusChange?: (value: number) => void;
  className?: string;
}) {
  return (
    <aside className={cn("grid gap-5", className)} aria-label="Filters">
      <div className="flex items-center justify-between">
        <h2 className="text-[12.5px] font-medium text-fg">Filters</h2>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-[11.5px] text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {typeof radius === "number" && onRadiusChange ? (
        <div className="grid gap-2 border-b border-line pb-5">
          <div className="flex items-center justify-between">
            <span className="font-data text-[10px] uppercase tracking-[0.1em] text-muted">
              Distance
            </span>
            <span className="font-data text-[10px] text-fg">{radius} mi</span>
          </div>
          <input
            type="range"
            min={25}
            max={1000}
            step={25}
            value={radius}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            aria-label="Search radius in miles"
            className="h-1 w-full cursor-pointer appearance-none rounded-pill bg-tile accent-[#c8f560]"
          />
        </div>
      ) : null}

      {sections.map((section, index) => (
        <details
          key={section.id}
          open={index < 3}
          className="group border-b border-line pb-4 last:border-0"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-[12px] text-fg">
            {section.title}
            <ChevronDown
              aria-hidden="true"
              className="size-3.5 text-muted transition-transform group-open:rotate-180"
              strokeWidth={1.75}
            />
          </summary>
          <div className="mt-2.5 grid gap-2">
            {section.options.map((option) => {
              const checked = (selected[section.id] ?? []).includes(option.value);
              return (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2.5 text-[12px] text-muted transition-colors hover:text-fg"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(section.id, option.value)}
                    className="size-3.5 rounded-[3px] border-line accent-[#c8f560]"
                  />
                  <span className="flex-1">{option.label}</span>
                  {typeof option.count === "number" ? (
                    <span className="font-data text-[10px] text-muted/70">
                      {option.count}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        </details>
      ))}

      <Button variant="outline" size="sm" className="w-full">
        Save this search
      </Button>
    </aside>
  );
}
