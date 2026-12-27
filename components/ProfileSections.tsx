import { ExternalLink } from "lucide-react";
import type { Person } from "@/lib/people";
import type { LayoutSection, LayoutSectionId } from "@/lib/profile";

function formatHeight(cm: number) {
  const total = Math.round(cm / 2.54);
  return `${Math.floor(total / 12)}′ ${total % 12}″`;
}

function formatWeight(kg: number) {
  return `${Math.round(kg * 2.20462)} lb`;
}

type DetailRow = { label: string; value: string };

function playerDetails(person: Person): DetailRow[] {
  const rows: DetailRow[] = [];
  if (person.position) rows.push({ label: "Position", value: person.position });
  if (person.classYear) rows.push({ label: "Class", value: `Class of ${person.classYear}` });
  if (person.heightCm) rows.push({ label: "Height", value: formatHeight(person.heightCm) });
  if (person.weightKg) rows.push({ label: "Weight", value: formatWeight(person.weightKg) });
  if (person.jerseyNumber) rows.push({ label: "Jersey", value: `#${person.jerseyNumber}` });
  return rows;
}

function staffDetails(person: Person): DetailRow[] {
  const rows: DetailRow[] = [];
  const org = person.organization || person.school;
  if (org) rows.push({ label: "Organization", value: org });
  if (person.title) rows.push({ label: "Title", value: person.title });
  if (person.experienceYears !== null && person.experienceYears !== undefined) {
    rows.push({
      label: "Experience",
      value: `${person.experienceYears} ${person.experienceYears === 1 ? "year" : "years"}`,
    });
  }
  return rows;
}

/**
 * Profile body sections, in the order and visibility chosen in Arrange.
 * Hidden personal fields are already null before this renders, because the
 * server redacts the person first.
 */
export function ProfileSections({
  person,
  layout,
}: {
  person: Person;
  layout: LayoutSection[];
}) {
  const isPlayer = person.role === "player";
  const detailRows = isPlayer ? playerDetails(person) : staffDetails(person);
  const sports =
    person.sports && person.sports.length > 0
      ? person.sports
      : [person.sport].filter(Boolean);
  // Hidden stats were removed by redactPersonFor for other viewers; owners
  // keep them out of the public body too.
  const stats = (person.stats ?? []).filter((stat) => stat.visible !== false);
  const links = person.links ?? [];
  const specialties = person.specialties ?? [];

  const blocks: Record<LayoutSectionId, React.ReactNode> = {
    highlights: null,
    details:
      detailRows.length === 0 && specialties.length === 0 ? null : (
        <div>
          {detailRows.length > 0 ? (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {detailRows.map((row) => (
                <div key={row.label}>
                  <dt className="app-faint text-[11.5px]">{row.label}</dt>
                  <dd className="app-ink mt-0.5 text-[13.5px] font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {specialties.length > 0 ? (
            <div className={detailRows.length > 0 ? "mt-3" : undefined}>
              <p className="app-faint text-[11.5px]">Specialties</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {specialties.map((item) => (
                  <span key={item} className="app-chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ),
    stats:
      stats.length === 0 ? null : (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="rounded-xl border app-rule bg-[var(--paper)] px-3.5 py-3"
            >
              <dd className="app-ink text-[19px] font-semibold leading-none tabular-nums">
                {stat.value}
              </dd>
              <dt className="app-muted mt-1.5 text-[11.5px]">{stat.label}</dt>
            </div>
          ))}
        </dl>
      ),
    sports:
      sports.length === 0 ? null : (
        <div className="flex flex-wrap gap-2">
          {sports.map((sport) => (
            <span
              key={sport}
              className="rounded-full border app-rule bg-[var(--paper)] px-3 py-1 text-[12.5px] font-medium text-[var(--ink)]"
            >
              {sport}
            </span>
          ))}
        </div>
      ),
    links:
      links.length === 0 ? null : (
        <ul className="divide-y app-rule-soft rounded-xl border app-rule bg-[var(--paper)]">
          {links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--paper-sunken)]"
              >
                <span className="min-w-0">
                  <span className="app-ink block truncate text-[13px] font-medium">
                    {link.label}
                  </span>
                  <span className="app-faint block truncate text-[11.5px]">
                    {link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </span>
                </span>
                <ExternalLink
                  size={14}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--faint)]"
                />
              </a>
            </li>
          ))}
        </ul>
      ),
  };

  const visible = layout.filter(
    (section) => section.visible && section.id !== "highlights",
  );
  if (visible.length === 0) return null;

  return (
    <div className="space-y-4 px-3 pb-2 pt-2 sm:px-5">
      {visible.map((section) => {
        const body = blocks[section.id];
        if (!body) return null;
        const label =
          section.id === "details"
            ? isPlayer
              ? "Athlete details"
              : "Staff details"
            : section.id === "stats"
              ? "Key stats"
              : section.id === "sports"
                ? "Sports"
                : "Links";
        return (
          <section key={section.id} aria-label={label} className="app-card p-4 sm:p-5">
            <h2 className="app-eyebrow mb-3">{label}</h2>
            {body}
          </section>
        );
      })}
    </div>
  );
}
