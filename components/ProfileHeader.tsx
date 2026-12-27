import type { ReactNode } from "react";
import { Avatar } from "@/components/Avatar";
import { statLine } from "@/lib/explore";
import type { Person } from "@/lib/people";
import { ROLES } from "@/lib/validation";

/**
 * Soft banner gradients, picked from the person's name so every profile has a
 * stable cover without uploading an image. Warm tones sit on the cream canvas
 * without turning the page into a bright box.
 */
const BANNERS = [
  "linear-gradient(135deg, #fbe3d6 0%, #f7c7ad 55%, #f2a985 100%)",
  "linear-gradient(135deg, #fde8cf 0%, #f8d49a 55%, #f1bd68 100%)",
  "linear-gradient(135deg, #e7efe0 0%, #c9dcc0 55%, #aec8a2 100%)",
  "linear-gradient(135deg, #e3edf2 0%, #c2d9e4 55%, #a4c4d4 100%)",
  "linear-gradient(135deg, #efe4ef 0%, #dcc7df 55%, #c8abcf 100%)",
  "linear-gradient(135deg, #f2e9d8 0%, #e2d2ae 55%, #cfb985 100%)",
];

function bannerFor(name: string) {
  let hash = 2166136261;
  for (let index = 0; index < name.length; index += 1) {
    hash ^= name.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 3266489909);
  hash ^= hash >>> 16;

  const bucket = Math.floor(((hash >>> 0) / 4294967296) * BANNERS.length);
  return BANNERS[Math.min(bucket, BANNERS.length - 1)];
}

function formatHeight(cm: number) {
  const totalInches = Math.round(cm / 2.54);
  return `${Math.floor(totalInches / 12)}'${totalInches % 12}"`;
}

/**
 * Profile cover: banner, overlapping avatar, identity, and counts. Used for
 * the signed-in profile, the live editor preview, and other accounts. It sits
 * directly on the page canvas (no card box) so the profile reads as one
 * continuous page.
 */
export function ProfileHeader({
  person,
  posts,
  followers,
  following,
  followsYou = false,
  actions,
}: {
  person: Person;
  posts: number;
  followers: number;
  following: number;
  followsYou?: boolean;
  actions: ReactNode;
}) {
  const role =
    ROLES.find((item) => item.value === person.role)?.label ?? person.role;
  const sports =
    person.sports && person.sports.length > 0 ? person.sports : [person.sport].filter(Boolean);
  const stats = statLine(person);
  const isStaff = person.role !== "player";

  const personal: string[] = [];
  if (person.pronouns) personal.push(person.pronouns);
  if (person.city) personal.push(person.city);
  if (!isStaff && person.heightCm) personal.push(formatHeight(person.heightCm));
  if (!isStaff && person.weightKg) {
    const pounds = Math.round(person.weightKg * 2.20462);
    personal.push(`${pounds} lb`);
  }

  const meta = [person.school, person.age > 0 ? `Age ${person.age}` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <header className="relative">
      <div
        className="relative h-36 w-full overflow-hidden sm:h-48"
        style={
          person.coverUrl
            ? undefined
            : { backgroundImage: bannerFor(person.name) }
        }
        aria-hidden="true"
      >
        {person.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.coverUrl}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 18%, rgba(255,255,255,0.5), transparent 42%), radial-gradient(circle at 10% 95%, rgba(255,255,255,0.26), transparent 40%)",
            }}
          />
        )}
        <div
          className="absolute inset-x-0 bottom-0 h-16"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, transparent, var(--canvas))",
          }}
        />
      </div>

      <div className="px-3 pb-1 sm:px-5">
        <span className="relative -mt-12 inline-flex rounded-full bg-[var(--canvas)] p-1.5 sm:-mt-14">
          <Avatar person={person} size={92} />
        </span>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="app-h1">{person.name}</h1>
              {person.pronouns ? (
                <span className="app-faint text-[12.5px]">{person.pronouns}</span>
              ) : null}
              {followsYou ? <span className="app-chip">Follows you</span> : null}
            </div>
            <p className="app-muted mt-1 text-[13px]">
              @{person.handle}
              {person.city ? (
                <span className="app-faint"> · {person.city}</span>
              ) : null}
            </p>
            <p className="app-muted mt-2.5 text-[13.5px] font-medium">
              {role}
              {sports.length > 0 ? ` · ${sports.join(", ")}` : ""}
            </p>
            {stats ? (
              <p className="app-ink mt-1 text-[12.5px] font-medium">
                {stats}
              </p>
            ) : null}
            {person.bio ? (
              <p className="app-soft mt-2 max-w-[480px] whitespace-pre-wrap break-words text-[13.5px] leading-5">
                {person.bio}
              </p>
            ) : null}
            {personal.length > 0 || meta ? (
              <p className="app-faint mt-1.5 text-[12.5px]">
                {[personal.join(" · "), meta].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>

        <dl className="mt-5 flex items-center gap-7 border-t app-rule-soft pt-4">
          <Stat label="Posts" value={posts} />
          <Stat label="Followers" value={followers} />
          <Stat label="Following" value={following} />
        </dl>
      </div>
    </header>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="app-faint mt-1.5 text-[11.5px]">{label}</dt>
      <dd className="app-ink text-[18px] font-semibold leading-none tabular-nums">
        {value.toLocaleString("en-US")}
      </dd>
    </div>
  );
}
