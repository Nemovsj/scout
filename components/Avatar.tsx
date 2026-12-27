import { initials } from "@/lib/themes";
import type { Person } from "@/lib/people";

/**
 * Avatar: an uploaded photo when the profile has one, otherwise initials on a
 * soft tone picked from the name, with a hairline edge so it holds its shape
 * on both white cards and the canvas.
 */
const TONES = ["#e9f2c9", "#e2edf8", "#f7e5da", "#ece6f7", "#dff0e7", "#f5ecc9"];

function toneFor(name: string) {
  let hash = 2166136261;
  for (let index = 0; index < name.length; index += 1) {
    hash ^= name.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  // Mix the low bits too, so names that differ slightly do not collide.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 3266489909);
  hash ^= hash >>> 16;

  // Low bits of a 32-bit hash repeat across similar strings; map the whole
  // value instead.
  const bucket = Math.floor(((hash >>> 0) / 4294967296) * TONES.length);
  return TONES[Math.min(bucket, TONES.length - 1)];
}

export function Avatar({
  person,
  size = 32,
  className = "",
}: {
  person: Person;
  size?: number;
  className?: string;
}) {
  if (person.avatarUrl) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 overflow-hidden rounded-full bg-[var(--paper-sunken)] ring-1 ring-inset ring-black/10 ${className}`}
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={person.avatarUrl}
          alt=""
          className="size-full object-cover"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 select-none place-items-center rounded-full font-semibold text-[#0c0c0b] ring-1 ring-inset ring-black/10 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.33)),
        letterSpacing: "0.01em",
        backgroundColor: toneFor(person.name),
      }}
    >
      {initials(person.name)}
    </span>
  );
}
