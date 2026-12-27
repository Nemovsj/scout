import type { ReactNode } from "react";
import { BadgeCheck, Play, Search } from "lucide-react";
import type { RoleMockKind } from "@/lib/content";

const frameLabels: Record<RoleMockKind, { title: string; aria: string }> = {
  athlete: {
    title: "Athlete profile",
    aria: "Illustrative athlete profile interface with sample stats and film",
  },
  coach: {
    title: "Tryout manager",
    aria: "Illustrative coach interface for managing a tryout and roster",
  },
  recruiter: {
    title: "Talent search",
    aria: "Illustrative recruiter interface for searching verified athletes",
  },
  trainer: {
    title: "Session requests",
    aria: "Illustrative trainer interface with a client request and availability",
  },
};

function MockFrame({
  kind,
  children,
}: {
  kind: RoleMockKind;
  children: ReactNode;
}) {
  return (
    <div
      role="img"
      aria-label={frameLabels[kind].aria}
      className="glass relative overflow-hidden p-4 sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
        <p className="card-label !text-white/50">
          <span className="dot" aria-hidden="true" />
          {frameLabels[kind].title}
        </p>
        <span className="rounded-pill border border-white/10 px-2 py-1 font-mono text-[7px] uppercase tracking-[0.12em] text-white/35">
          Preview
        </span>
      </div>
      <div className="pt-4" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

function AthleteMock() {
  return (
    <MockFrame kind="athlete">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] font-serif text-lg text-white/85">
          JM
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-medium text-white/90">
            Jordan Miles
            <BadgeCheck size={13} className="text-accent" />
          </p>
          <p className="mock-label mt-1">Guard · Class of 2027</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-pill border border-accent/20 bg-accent/[0.06] px-2 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-accent">
              Film ready
            </span>
            <span className="rounded-pill border border-white/10 px-2 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-white/45">
              Verified
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-white/[0.02] py-3 text-center">
        {[
          ["16.4", "PPG"],
          ["5.1", "APG"],
          ["3.9", "GPA"],
        ].map(([value, label]) => (
          <div key={label}>
            <p className="font-serif text-lg leading-none text-white/85">
              {value}
            </p>
            <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.14em] text-white/40">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          ["Full game", "02:14"],
          ["Skill work", "01:38"],
        ].map(([label, time]) => (
          <div
            key={label}
            className="relative flex h-[72px] items-end rounded-lg border border-white/[0.08] bg-white/[0.04] p-2"
          >
            <span className="grid size-6 place-items-center rounded-full border border-white/15 bg-ink/60 text-white/70">
              <Play size={9} className="ml-px" />
            </span>
            <span className="absolute bottom-2 right-2 font-mono text-[7px] text-white/40">
              {time}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.14em] text-white/30">
        Sample profile
      </p>
    </MockFrame>
  );
}

function CoachMock() {
  return (
    <MockFrame kind="coach">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white/90">
            Fall tryout · Varsity
          </p>
          <p className="mock-label mt-1">Basketball · Closes Nov 28</p>
        </div>
        <span className="rounded-pill border border-accent/25 bg-accent/[0.07] px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] text-accent">
          Open
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.12em] text-white/40">
          <span>Roster</span>
          <span className="text-white/60">12 / 15</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-4/5 rounded-full bg-accent/80" />
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {[
          ["AR", "A. Reyes · Guard", "New", true],
          ["MC", "M. Chen · Wing", "Reviewed", false],
          ["TB", "T. Brooks · Guard", "Reviewed", false],
        ].map(([initials, name, status, isNew]) => (
          <div
            key={name as string}
            className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] px-2.5 py-2"
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] font-mono text-[7px] text-white/60">
              {initials}
            </span>
            <p className="min-w-0 flex-1 truncate text-[10px] text-white/70">
              {name}
            </p>
            <span
              className={`rounded-pill border px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] ${
                isNew
                  ? "border-accent/20 text-accent"
                  : "border-white/10 text-white/35"
              }`}
            >
              {status}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/35">
        <span>34 interested</span>
        <span className="text-white/55">Manage tryout</span>
      </div>
    </MockFrame>
  );
}

function RecruiterMock() {
  return (
    <MockFrame kind="recruiter">
      <div className="flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3">
        <Search size={13} className="text-white/40" />
        <span className="truncate text-[11px] text-white/55">
          Guards · 2027 · Midwest
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {["D3", "Under 50 mi", "GPA 3.5+", "Film"].map((filter) => (
          <span
            key={filter}
            className="rounded-pill border border-white/[0.08] bg-white/[0.02] px-2 py-1 font-mono text-[7px] uppercase tracking-[0.08em] text-white/45"
          >
            {filter}
          </span>
        ))}
      </div>

      <div className="mt-3 space-y-1.5">
        {[
          ["JM", "Jordan Miles", "Guard · 6'2\"", "94%"],
          ["KN", "Kai Navarro", "Combo guard · 6'0\"", "91%"],
          ["SP", "Sam Patel", "Guard · 6'3\"", "87%"],
        ].map(([initials, name, meta, fit]) => (
          <div
            key={name}
            className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2"
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] font-mono text-[7px] text-white/60">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] text-white/75">{name}</p>
              <p className="mt-0.5 truncate font-mono text-[7px] uppercase tracking-[0.08em] text-white/35">
                {meta}
              </p>
            </div>
            <span className="rounded-pill border border-accent/20 bg-accent/[0.05] px-2 py-0.5 font-mono text-[7px] text-accent">
              {fit}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/35">
        <span>128 verified results</span>
        <span className="text-white/55">Shortlist</span>
      </div>
    </MockFrame>
  );
}

function TrainerMock() {
  return (
    <MockFrame kind="trainer">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white/90">
            1-on-1 ball handling
          </p>
          <p className="mock-label mt-1">Client request · 2h / week</p>
        </div>
        <span className="rounded-pill border border-accent/25 bg-accent/[0.07] px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] text-accent">
          New
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] font-mono text-[8px] text-white/60">
          AR
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] text-white/75">A. Reyes</p>
          <p className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-white/35">
            Guard · Class of 2027
          </p>
        </div>
        <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-accent">
          Matched
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.12em] text-white/40">
          <span>Availability</span>
          <span>This week</span>
        </div>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {["M", "T", "W", "T", "F"].map((day, index) => (
            <div
              key={`${day}-${index}`}
              className="rounded-md border border-white/[0.08] bg-white/[0.02] px-1 py-2 text-center"
            >
              <p className="font-mono text-[7px] uppercase tracking-[0.1em] text-white/35">
                {day}
              </p>
              <div
                className={`mx-auto mt-2 h-5 w-full rounded ${
                  index === 2 || index === 4 ? "bg-accent/65" : "bg-white/[0.08]"
                }`}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.14em] text-white/30">
        Sample availability
      </p>
    </MockFrame>
  );
}

export function RoleMock({ kind }: { kind: RoleMockKind }) {
  if (kind === "athlete") return <AthleteMock />;
  if (kind === "coach") return <CoachMock />;
  if (kind === "recruiter") return <RecruiterMock />;
  return <TrainerMock />;
}
