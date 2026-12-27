"use client";

import { Check, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { roleLabels, viewers } from "@/data/mock";
import type { Role } from "@/data/mock";
import { cn } from "@/lib/cn";
import { useRole } from "./role-context";
import { useTheme } from "./use-theme";
import { Avatar, Card, SectionHeader, useToast } from "./ui";

const roleOrder: Role[] = ["athlete", "coach", "recruiter", "trainer", "parent"];

export function SettingsScreen() {
  const { role, viewer, setRole } = useRole();
  const { dark, setTheme } = useTheme();
  const { push } = useToast();

  const [privacy, setPrivacy] = useState({
    academics: true,
    parents: true,
    search: true,
  });
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    reminders: true,
  });

  return (
    <div className="mx-auto max-w-3xl">
      <header>
        <h1 className="pn-serif text-[30px] leading-none text-fg sm:text-[34px]">
          Settings
        </h1>
        <p className="mt-2 font-data text-[9.5px] uppercase tracking-[0.12em] text-muted">
          {viewer.name} · account & preferences
        </p>
      </header>

      <div className="mt-5 grid gap-4">
        <Card className="p-5">
          <SectionHeader
            title="Viewing as"
            meta="Preview the product for each role"
          />
          <p className="mt-2 text-[12px] leading-5 text-muted">
            Switching roles changes the navigation, labels, and permissions you
            see. It does not change your account.
          </p>
          <div
            role="group"
            aria-label="Preview role"
            className="mt-4 grid min-w-0 gap-2 sm:grid-cols-2"
          >
            {roleOrder.map((option) => {
              const active = option === role;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setRole(option);
                    push(`Viewing as ${roleLabels[option].toLowerCase()}`);
                  }}
                  className={cn(
                    "flex min-w-0 items-start gap-3 rounded-tile border p-3 text-left transition-colors",
                    active
                      ? "border-line-strong bg-tile"
                      : "border-line bg-panel hover:border-line-strong hover:bg-tile",
                  )}
                >
                  <Avatar name={viewers[option].name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] text-fg">
                        {roleLabels[option]}
                      </span>
                      {active ? (
                        <Check
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-lime-strong"
                          strokeWidth={2.25}
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted">
                      {viewers[option].headline}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Appearance" meta="Saved on this device" />
          <div
            role="group"
            aria-label="Theme"
            className="mt-4 grid grid-cols-2 gap-2"
          >
            {(["light", "dark"] as const).map((mode) => {
              const active = mode === "dark" ? dark : !dark;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(mode)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-2 rounded-control border text-[12px] capitalize transition-colors",
                    active
                      ? "border-line-strong bg-tile text-fg"
                      : "border-line bg-panel text-muted hover:border-line-strong hover:text-fg",
                  )}
                >
                  {mode === "dark" ? (
                    <Moon aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  ) : (
                    <Sun aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  )}
                  {mode}
                  {active ? (
                    <Check
                      aria-hidden="true"
                      className="size-3.5 text-lime-strong"
                      strokeWidth={2.25}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11.5px] leading-5 text-muted">
            Dark is the default. Light keeps the same type, borders, and accent.
          </p>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Privacy" meta="Who can see what" />
          <div className="mt-3">
            <SettingToggle
              title="Recruiters can see academics"
              description="GPA and test scores are shown to verified recruiter accounts."
              checked={privacy.academics}
              onChange={() =>
                setPrivacy((current) => ({
                  ...current,
                  academics: !current.academics,
                }))
              }
            />
            <SettingToggle
              title="Parents can view messages"
              description="Linked guardians can review coach and recruiter threads."
              checked={privacy.parents}
              onChange={() =>
                setPrivacy((current) => ({ ...current, parents: !current.parents }))
              }
            />
            <SettingToggle
              title="Appear in search results"
              description="Your profile is discoverable by role, sport, and location."
              checked={privacy.search}
              onChange={() =>
                setPrivacy((current) => ({ ...current, search: !current.search }))
              }
            />
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Notifications" meta="Choose what reaches you" />
          <div className="mt-3">
            <SettingToggle
              title="Email digest"
              description="A weekly summary of profile views, tryouts, and messages."
              checked={notifications.email}
              onChange={() =>
                setNotifications((current) => ({
                  ...current,
                  email: !current.email,
                }))
              }
            />
            <SettingToggle
              title="Push alerts"
              description="New messages and decisions from coaches."
              checked={notifications.push}
              onChange={() =>
                setNotifications((current) => ({ ...current, push: !current.push }))
              }
            />
            <SettingToggle
              title="Tryout reminders"
              description="A reminder 24 hours before an event you registered for."
              checked={notifications.reminders}
              onChange={() =>
                setNotifications((current) => ({
                  ...current,
                  reminders: !current.reminders,
                }))
              }
            />
          </div>
        </Card>

        <p className="pb-2 font-data text-[9px] uppercase tracking-[0.1em] text-muted">
          Demo only · preferences are stored in this session
        </p>
      </div>
    </div>
  );
}

function SettingToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-line py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[12.5px] text-fg">{title}</p>
        <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={onChange}
        className={cn(
          "mt-0.5 h-5 w-9 shrink-0 rounded-pill p-0.5 transition-colors",
          checked ? "bg-lime" : "border border-line bg-tile",
        )}
      >
        <span
          className={cn(
            "block size-4 rounded-full transition-transform duration-150",
            checked ? "translate-x-4 bg-lime-ink" : "bg-muted/60",
          )}
        />
      </button>
    </div>
  );
}
