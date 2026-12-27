import type { AccountRole } from "@/lib/auth";
import type { Person } from "@/lib/people";

/**
 * Explore's role labels. The stored role value stays "scout" for privacy and
 * API compatibility; members see the clearer word "Recruiter".
 */
export const EXPLORE_ROLE_LABELS: Record<AccountRole, string> = {
  player: "Player",
  coach: "Coach",
  trainer: "Trainer",
  scout: "Recruiter",
};

export const EXPLORE_FILTERS: { label: string; value?: AccountRole }[] = [
  { label: "All", value: undefined },
  { label: "Players", value: "player" },
  { label: "Coaches", value: "coach" },
  { label: "Trainers", value: "trainer" },
  { label: "Recruiters", value: "scout" },
];

export function exploreRoleLabel(role: Person["role"] | string) {
  return (
    EXPLORE_ROLE_LABELS[role as AccountRole] ??
    `${role.charAt(0).toUpperCase()}${role.slice(1)}`
  );
}

/** Player stat parts: position, class year, and one key stat when known. */
export function statParts(person: Person): string[] {
  if (person.role !== "player") return [];

  const parts: string[] = [];
  if (person.position) parts.push(person.position);
  if (person.classYear) parts.push(`Class of ${person.classYear}`);
  if (person.keyStat) parts.push(person.keyStat);
  return parts;
}

export function statLine(person: Person) {
  return statParts(person).join(" · ");
}
