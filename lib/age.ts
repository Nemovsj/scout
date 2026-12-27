/**
 * Age rules live in their own module so the database layer, validation, and
 * the safety layer can share one definition without importing each other in a
 * circle.
 */

export const ADULT_AGE = 18;

/**
 * A missing or unreadable age counts as a minor. That keeps a half-finished
 * profile from accidentally unlocking adult-only paths.
 */
export function isMinor(age: number | null | undefined) {
  return typeof age !== "number" || !Number.isFinite(age) || age < ADULT_AGE;
}
