"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./use-theme";

/** Flips the `dark` class the tokens are scoped to. Dark is the default. */
export function ThemeToggle({ label = "Switch theme" }: { label?: string }) {
  const { dark, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-grid size-9 place-items-center rounded-full border border-line text-muted transition-colors duration-150 hover:border-line-strong hover:text-fg"
    >
      {dark ? <Sun className="size-4" strokeWidth={1.75} /> : <Moon className="size-4" strokeWidth={1.75} />}
    </button>
  );
}
