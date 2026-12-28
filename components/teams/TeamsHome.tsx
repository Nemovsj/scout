"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import {
  isCoachRole,
  TEAM_ROLE_LABELS,
  TEAM_ROLES,
  type PendingRequest,
  type TeamRole,
  type TeamSummary,
} from "@/lib/team-shared";

function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function waitingText(request: PendingRequest) {
  const parts: string[] = [];
  if (request.waitingFor.includes("coach")) parts.push("a coach");
  if (request.waitingFor.includes("parent")) parts.push("a linked parent");
  return `Waiting for ${parts.join(" and ")} to approve.`;
}

/**
 * Teams landing page: my teams, waiting requests, join with an invite code,
 * and a test-only "start a team" form.
 */
export function TeamsHome({
  initial,
  isAdmin,
}: {
  initial: { teams: TeamSummary[]; pending: PendingRequest[] };
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [teams, setTeams] = useState(initial.teams);
  const [pending, setPending] = useState(initial.pending);

  const [code, setCode] = useState("");
  const [requestedRole, setRequestedRole] = useState<TeamRole>("athlete");
  const [parentEmail, setParentEmail] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [joinOk, setJoinOk] = useState("");

  const [teamName, setTeamName] = useState("");
  const [teamSport, setTeamSport] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState("");

  async function reloadLists() {
    const response = await fetch("/api/teams", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as {
      teams: TeamSummary[];
      pending: PendingRequest[];
    };
    setTeams(data.teams);
    setPending(data.pending);
  }

  async function handleJoin(event: FormEvent) {
    event.preventDefault();
    setJoinBusy(true);
    setJoinError("");
    setJoinOk("");
    try {
      const response = await fetch("/api/teams/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          requestedRole,
          parentEmail: requestedRole === "athlete" ? parentEmail : undefined,
          timeZone: localTimeZone(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        teamName?: string;
      };
      if (!response.ok) {
        setJoinError(data.error ?? "Could not send the request.");
        return;
      }
      setJoinOk(
        requestedRole === "athlete"
          ? `Request sent to ${data.teamName}. A coach and your linked parent both need to approve before you can see the team.`
          : `Request sent to ${data.teamName}. A coach needs to approve you.`,
      );
      setCode("");
      setParentEmail("");
      await reloadLists();
      router.refresh();
    } catch {
      setJoinError("Could not reach the server. Try again.");
    } finally {
      setJoinBusy(false);
    }
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setCreateBusy(true);
    setCreateError("");
    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: teamName, sport: teamSport }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        team?: { id: string };
      };
      if (!response.ok || !data.team) {
        setCreateError(data.error ?? "Could not create the team.");
        return;
      }
      router.push(`/teams/${data.team.id}`);
    } catch {
      setCreateError("Could not reach the server. Try again.");
    } finally {
      setCreateBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7">
      <p className="app-eyebrow">Team messaging · test version</p>
      <h1 className="app-h1 mt-1">Teams</h1>
      <p className="app-muted mt-2 text-sm leading-relaxed">
        Team group chat, coaches-only announcements and a shared calendar. There are no
        direct messages here. Every person is approved by a coach, and athletes also
        need a linked parent to approve them.
      </p>

      {isAdmin ? (
        <Link href="/admin/team-reports" className="app-btn-quiet mt-4">
          Open admin reports
        </Link>
      ) : null}

      <section className="mt-6" aria-labelledby="my-teams">
        <h2 id="my-teams" className="app-h2">
          Your teams
        </h2>
        {teams.length === 0 ? (
          <p className="app-muted mt-2 text-sm">
            You&apos;re not on a team yet. Join with an invite code below.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/teams/${team.id}`}
                  className="app-card flex items-center gap-3 p-4 transition-colors hover:bg-black/[0.02]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--accent-wash)] text-sm font-bold text-[var(--accent-strong)]">
                    {team.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">
                      {team.name}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-[var(--muted)]">
                      {TEAM_ROLE_LABELS[team.myRole]}
                      {team.sport ? ` · ${team.sport}` : ""}
                    </span>
                  </span>
                  {team.unread > 0 ? (
                    <span className="app-chip" aria-label={`${team.unread} unread alerts`}>
                      {team.unread} new
                    </span>
                  ) : null}
                  {isCoachRole(team.myRole) ? (
                    <span className="app-chip">Coach</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pending.length > 0 ? (
        <section className="mt-6" aria-labelledby="pending-teams">
          <h2 id="pending-teams" className="app-h2">
            Waiting for approval
          </h2>
          <ul className="mt-3 space-y-2">
            {pending.map((request) => (
              <li key={request.teamId} className="app-card p-4">
                <p className="text-[15px] font-semibold">{request.teamName}</p>
                <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                  Requested role: {TEAM_ROLE_LABELS[request.requestedRole]}
                </p>
                <p className="mt-2 text-[13px] text-[var(--muted)]">
                  {waitingText(request)} You can&apos;t see the team chat or calendar
                  until then.
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-6" aria-labelledby="join-team">
        <h2 id="join-team" className="app-h2">
          Join with an invite code
        </h2>
        <form onSubmit={handleJoin} className="app-card mt-3 space-y-3 p-4 sm:p-5">
          <div>
            <label htmlFor="invite-code" className="text-[13px] font-medium">
              Invite code
            </label>
            <input
              id="invite-code"
              name="code"
              className="app-field mt-1.5"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="e.g. 8F3A9C21"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={32}
              required
            />
          </div>
          <div>
            <label htmlFor="requested-role" className="text-[13px] font-medium">
              I am the…
            </label>
            <select
              id="requested-role"
              name="requestedRole"
              className="app-field mt-1.5"
              value={requestedRole}
              onChange={(event) => setRequestedRole(event.target.value as TeamRole)}
            >
              {TEAM_ROLES.map((role) => (
                <option key={role} value={role}>
                  {TEAM_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[12.5px] text-[var(--muted)]">
              A coach approves you and can change this role. Only the head coach can
              approve another head coach.
            </p>
          </div>
          {requestedRole === "athlete" ? (
            <div>
              <label htmlFor="parent-email" className="text-[13px] font-medium">
                Parent&apos;s email
              </label>
              <input
                id="parent-email"
                name="parentEmail"
                type="email"
                className="app-field mt-1.5"
                value={parentEmail}
                onChange={(event) => setParentEmail(event.target.value)}
                placeholder="parent@example.com"
                autoComplete="off"
                required
              />
              <p className="mt-1 text-[12.5px] text-[var(--muted)]">
                Your parent needs their own Scout account and must join this team as a
                parent (approved by a coach). Athletes can&apos;t access the team until
                that linked parent approves them.
              </p>
            </div>
          ) : null}
          {joinError ? (
            <p role="alert" className="text-[13px] text-[var(--danger)]">
              {joinError}
            </p>
          ) : null}
          {joinOk ? (
            <p role="status" className="text-[13px] text-[var(--ink)]">
              {joinOk}
            </p>
          ) : null}
          <button type="submit" className="app-btn w-full sm:w-auto" disabled={joinBusy}>
            {joinBusy ? "Sending request…" : "Request to join"}
          </button>
        </form>
      </section>

      <details className="app-card mt-6 p-4 sm:p-5">
        <summary className="cursor-pointer text-sm font-semibold">
          Start a new team (test only)
        </summary>
        <form onSubmit={handleCreate} className="mt-3 space-y-3">
          <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">
            For trying the test version: whoever creates a team becomes its head coach.
            Real teams would be created by Scout staff.
          </p>
          <div>
            <label htmlFor="new-team-name" className="text-[13px] font-medium">
              Team name
            </label>
            <input
              id="new-team-name"
              className="app-field mt-1.5"
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              placeholder="e.g. Harbor Wolves"
              maxLength={60}
              required
            />
          </div>
          <div>
            <label htmlFor="new-team-sport" className="text-[13px] font-medium">
              Sport (optional)
            </label>
            <input
              id="new-team-sport"
              className="app-field mt-1.5"
              value={teamSport}
              onChange={(event) => setTeamSport(event.target.value)}
              placeholder="Basketball"
              maxLength={40}
            />
          </div>
          {createError ? (
            <p role="alert" className="text-[13px] text-[var(--danger)]">
              {createError}
            </p>
          ) : null}
          <button
            type="submit"
            className="app-btn w-full sm:w-auto"
            disabled={createBusy}
          >
            {createBusy ? "Creating…" : "Create team"}
          </button>
        </form>
      </details>
    </div>
  );
}
