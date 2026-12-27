import { MapPin, Shield } from "lucide-react";
import type { ReactNode } from "react";
import type { Athlete, Person } from "@/data/mock";
import { roleLabels } from "@/data/mock";
import { Avatar } from "./avatar";
import { Badge, VerifiedBadge } from "./badge";

type ProfilePerson = Person & Partial<Athlete>;

export function ProfileHeader({
  person,
  actions,
  cover = true,
}: {
  person: ProfilePerson;
  actions?: ReactNode;
  cover?: boolean;
}) {
  const meta = [
    person.sport,
    person.position,
    person.school,
    person.gradYear ? `Class of ${person.gradYear}` : undefined,
  ].filter(Boolean);

  return (
    <header className="overflow-hidden rounded-product border border-line bg-panel">
      {cover ? (
        <div
          aria-hidden="true"
          className="h-24 border-b border-line bg-tile sm:h-28"
        />
      ) : null}
      <div className={cover ? "px-5 pb-5" : "px-5 py-5"}>
        <div className={cover ? "-mt-9 flex items-end justify-between gap-4" : "flex items-end justify-between gap-4"}>
          <Avatar name={person.name} size="xl" className="ring-4 ring-panel" />
          <div className="mb-1 flex flex-wrap items-center gap-2">{actions}</div>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="pn-serif text-[30px] leading-none text-fg sm:text-[34px]">
              {person.name}
            </h1>
            {person.verified ? (
              <VerifiedBadge
                withLabel
                what="Confirmed identity and affiliation with the listed school or organization."
              />
            ) : null}
            {person.minor ? (
              <Badge variant="outline">
                <Shield aria-hidden="true" className="size-3" strokeWidth={1.75} />
                Minor · parent visible
              </Badge>
            ) : null}
          </div>

          <p className="mt-2 text-[13px] text-muted">{person.headline}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-data text-[10px] uppercase tracking-[0.08em] text-muted">
            <span>{roleLabels[person.role]}</span>
            {meta.map((item) => (
              <span key={item} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-muted/40">/</span>
                {item}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-muted/40">/</span>
              <MapPin aria-hidden="true" className="size-3" strokeWidth={1.75} />
              {person.location}
            </span>
          </div>

          {person.divisionGoal ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="lime">Goal · {person.divisionGoal}</Badge>
              <Badge>Eligible 2027</Badge>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
