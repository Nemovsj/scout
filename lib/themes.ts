/**
 * Story backgrounds. Shared by the composer and the viewer, so a story saved
 * with a theme always renders the same gradient everywhere.
 */
export const STORY_THEMES = [
  {
    id: "ink",
    label: "Ink",
    gradient: "linear-gradient(160deg, #3d3d3d 0%, #000000 100%)",
  },
  {
    id: "graphite",
    label: "Graphite",
    gradient: "linear-gradient(160deg, #6e6e6e 0%, #1c1c1c 100%)",
  },
  {
    id: "slate",
    label: "Slate",
    gradient: "linear-gradient(150deg, #4a4a4a 0%, #0d0d0d 60%, #000000 100%)",
  },
  {
    id: "smoke",
    label: "Smoke",
    gradient: "linear-gradient(135deg, #8c8c8c 0%, #2e2e2e 100%)",
  },
  {
    id: "charcoal",
    label: "Charcoal",
    gradient: "linear-gradient(180deg, #1f1f1f 0%, #454545 100%)",
  },
  {
    id: "noir",
    label: "Noir",
    gradient: "linear-gradient(120deg, #000000 0%, #3d3d3d 100%)",
  },
  {
    id: "court",
    label: "Court",
    gradient: "linear-gradient(160deg, #4a6400 0%, #1b2400 100%)",
  },
  {
    id: "clay",
    label: "Clay",
    gradient: "linear-gradient(155deg, #a75f36 0%, #3d1d10 100%)",
  },
  {
    id: "dusk",
    label: "Dusk",
    gradient: "linear-gradient(150deg, #5b6390 0%, #232741 100%)",
  },
] as const;

export type StoryTheme = (typeof STORY_THEMES)[number]["id"];

export function isStoryTheme(value: unknown): value is StoryTheme {
  return STORY_THEMES.some((theme) => theme.id === value);
}

export function storyGradient(theme: string) {
  const found = STORY_THEMES.find((item) => item.id === theme);
  return found?.gradient ?? STORY_THEMES[0].gradient;
}

export function initials(name: string) {
  const parts = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** kabirv.sj@gmail.com -> "Kabirv Sj" when a profile has no stored name. */
export function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  const words = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));

  return words.join(" ").trim() || "Scout member";
}
