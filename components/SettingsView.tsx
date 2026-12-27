"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import type { AccountRole } from "@/lib/auth";
import { exploreRoleLabel } from "@/lib/explore";
import type { Person } from "@/lib/people";
import type {
  UserSettings,
  Visibility,
  WhoCanMessage,
} from "@/lib/settings";
import { SPORTS } from "@/lib/sports";
import { ROLES } from "@/lib/validation";
import { useBackClose } from "@/lib/useBackClose";

type SectionId =
  | "account"
  | "profile"
  | "privacy"
  | "messaging"
  | "notifications";

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "account", label: "Account" },
  { id: "profile", label: "Profile" },
  { id: "privacy", label: "Privacy" },
  { id: "messaging", label: "Messaging" },
  { id: "notifications", label: "Notifications" },
];

type SavedData = {
  settings?: UserSettings;
  profile?: Record<string, unknown>;
  email?: string;
};

type SaveResult = { ok: boolean; data?: SavedData; error?: string };

type Helpers = {
  save: (key: string, body: Record<string, unknown>) => Promise<SaveResult>;
  savedKey: string | null;
  errors: Record<string, string>;
};

export type SettingsInitial = {
  email: string;
  name: string;
  username: string;
  role: AccountRole;
  sport: string;
  position: string;
  school: string;
  bio: string;
  age: number;
  settings: UserSettings;
  minor: boolean;
  blocked: Person[];
};

const INPUT = "app-field mt-1.5 h-10 w-full text-[13.5px]";
const SAVED_TEXT = "text-[12px] font-medium text-[var(--muted)]";

function Saved({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span role="status" className={SAVED_TEXT}>
      Saved
    </span>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-[12px] text-[var(--danger)]">
      {message}
    </p>
  );
}

function Row({
  label,
  helper,
  status,
  children,
}: {
  label: string;
  helper?: string;
  status?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b app-rule py-4 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-[430px]">
          <p className="text-[13.5px] font-medium text-[var(--ink)]">
            {label}
          </p>
          {helper ? (
            <p className="mt-0.5 text-[12px] leading-5 text-[var(--muted)]">
              {helper}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2.5">{children}</div>
      </div>
      {status ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-2">{status}</div>
      ) : null}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-10 shrink-0 items-center justify-start disabled:cursor-not-allowed disabled:opacity-45 max-lg:h-11 max-lg:w-12 max-lg:justify-center"
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-10 items-center rounded-full transition-colors ${
          checked ? "bg-[var(--ink)]" : "bg-[var(--rule-strong)]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block size-[18px] rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[20px]" : "translate-x-[3px]"
          }`}
        />
      </span>
    </button>
  );
}

const SELECT =
  "app-field h-10 min-w-[200px] cursor-pointer text-[13.5px]";

function SectionHeading({
  title,
  helper,
}: {
  title: string;
  helper?: string;
}) {
  return (
    <div className="pb-2">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
        {title}
      </h2>
      {helper ? (
        <p className="mt-1 text-[12.5px] leading-5 text-[var(--muted)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------- Account ------------------------------- */

function DeleteAccountDialog({
  onClose,
}: {
  onClose: () => void;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeDialog = useBackClose(true, onClose);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) closeDialog();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeDialog, pending]);

  async function remove() {
    if (pending || !password) return;
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not delete the account.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="app app-modal fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) closeDialog();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Delete account"
        className="app-modal-panel pop-in w-full max-w-[400px] rounded-2xl bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[var(--shadow-pop)]"
      >
        <h2 className="text-[16px] font-semibold tracking-[-0.01em]">
          Delete your account?
        </h2>
        <p className="mt-2 text-[13px] leading-5 text-[var(--muted)]">
          This removes your profile, posts, clips, messages, and settings. This
          cannot be undone.
        </p>

        <label
          htmlFor="delete-password"
          className="mt-4 block text-[12.5px] font-medium text-[var(--ink)]"
        >
          Enter your password to confirm
        </label>
        <input
          id="delete-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
          className="app-field mt-1.5 h-10 w-full text-[13.5px]"
        />
        {error ? (
          <p role="alert" className="mt-2 text-[12px] text-[var(--danger)]">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => closeDialog()}
            disabled={pending}
            className="app-btn-quiet"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void remove()}
            disabled={pending || !password}
            className="inline-flex h-[2.35rem] items-center justify-center rounded-full bg-[var(--danger)] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            {pending ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AccountSection({
  initial,
  h,
}: {
  initial: SettingsInitial;
  h: Helpers;
}) {
  const [name, setName] = useState(initial.name);
  const [savedName, setSavedName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [savedUsername, setSavedUsername] = useState(initial.username);
  const [email, setEmail] = useState(initial.email);
  const [savedEmail, setSavedEmail] = useState(initial.email);
  const [emailPassword, setEmailPassword] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSaved, setEmailSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function saveName() {
    const value = name.trim().replace(/\s+/g, " ");
    if (value === savedName) return;
    const res = await h.save("name", { name: value });
    if (res.ok) {
      setSavedName(value);
      setName(value);
    }
  }

  async function saveUsername() {
    const value = username.trim().replace(/^@/, "").toLowerCase();
    if (value === savedUsername) return;
    const res = await h.save("username", { username: value });
    if (res.ok) {
      const stored =
        typeof res.data?.profile?.username === "string"
          ? res.data.profile.username
          : value;
      setSavedUsername(stored);
      setUsername(stored);
    }
  }

  async function changeEmail() {
    if (emailSaving) return;
    setEmailError(null);
    setEmailSaved(false);
    setEmailSaving(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: emailPassword,
          email: email.trim(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: string;
      };
      if (!response.ok) {
        setEmailError(data.error ?? "Could not change your email.");
        return;
      }
      const next = data.email ?? email.trim();
      setSavedEmail(next);
      setEmail(next);
      setEmailPassword("");
      setEmailSaved(true);
    } catch {
      setEmailError("Could not reach the server. Try again.");
    } finally {
      setEmailSaving(false);
    }
  }

  async function changePassword() {
    if (pwSaving) return;
    setPwError(null);
    setPwSaved(false);

    if (newPassword.length < 8) {
      setPwError("Use at least 8 characters for the new password.");
      return;
    }

    setPwSaving(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setPwError(data.error ?? "Could not update your password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwSaved(true);
    } catch {
      setPwError("Could not reach the server. Try again.");
    } finally {
      setPwSaving(false);
    }
  }

  const emailChanged =
    email.trim().toLowerCase() !== savedEmail.toLowerCase() && email.trim() !== "";

  return (
    <div>
      <SectionHeading title="Account" />

      <div className="border-b app-rule py-4">
        <label
          htmlFor="settings-name"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          Name
        </label>
        <input
          id="settings-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => void saveName()}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          maxLength={60}
          autoComplete="name"
          className={INPUT}
        />
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={h.savedKey === "name"} />
          <ErrorText message={h.errors.name} />
        </div>
      </div>

      <div className="border-b app-rule py-4">
        <label
          htmlFor="settings-username"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          Username
        </label>
        <div className="relative mt-1.5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13.5px] text-[var(--muted)]"
          >
            @
          </span>
          <input
            id="settings-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onBlur={() => void saveUsername()}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            maxLength={20}
            autoComplete="username"
            spellCheck={false}
            className="app-field mt-0 h-10 w-full pl-8 text-[13.5px]"
          />
        </div>
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={h.savedKey === "username"} />
          <ErrorText message={h.errors.username} />
        </div>
      </div>

      <div className="border-b app-rule py-4">
        <label
          htmlFor="settings-email"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          Email
        </label>
        <input
          id="settings-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailSaved(false);
            setEmailError(null);
          }}
          autoComplete="email"
          className={INPUT}
        />
        {emailChanged ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={emailPassword}
              onChange={(event) => {
                setEmailPassword(event.target.value);
                setEmailError(null);
              }}
              placeholder="Current password"
              aria-label="Current password to change email"
              autoComplete="current-password"
              className="app-field h-9 w-[200px] text-[13px]"
            />
            <button
              type="button"
              onClick={() => void changeEmail()}
              disabled={emailSaving || !emailPassword}
              className="app-btn h-9 text-[13px]"
            >
              {emailSaving ? "Saving…" : "Save email"}
            </button>
          </div>
        ) : null}
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={emailSaved && !emailChanged} />
          <ErrorText message={emailError ?? undefined} />
        </div>
      </div>

      <div className="border-b app-rule py-4">
        <p className="text-[13.5px] font-medium text-[var(--ink)]">Password</p>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-current-password" className="sr-only">
              Current password
            </label>
            <input
              id="settings-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPwError(null);
                setPwSaved(false);
              }}
              placeholder="Current password"
              autoComplete="current-password"
              className="app-field h-10 w-full text-[13.5px]"
            />
          </div>
          <div>
            <label htmlFor="settings-new-password" className="sr-only">
              New password
            </label>
            <input
              id="settings-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPwError(null);
                setPwSaved(false);
              }}
              placeholder="New password (8+ characters)"
              autoComplete="new-password"
              className="app-field h-10 w-full text-[13.5px]"
            />
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void changePassword()}
            disabled={pwSaving || !currentPassword || !newPassword}
            className="app-btn h-9 text-[13px]"
          >
            {pwSaving ? "Updating…" : "Update password"}
          </button>
          <Saved show={pwSaved} />
          <ErrorText message={pwError ?? undefined} />
        </div>
      </div>

      <Row
        label="Delete account"
        helper="Removes your profile, posts, clips, messages, and settings. This cannot be undone."
      >
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--rule-strong)] px-4 text-[13px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--paper-sunken)]"
        >
          Delete account
        </button>
      </Row>

      {deleteOpen ? (
        <DeleteAccountDialog onClose={() => setDeleteOpen(false)} />
      ) : null}
    </div>
  );
}

/* ------------------------------- Profile ------------------------------- */

function ProfileSection({
  initial,
  h,
}: {
  initial: SettingsInitial;
  h: Helpers;
}) {
  const [role, setRole] = useState<AccountRole>(initial.role);
  const [sport, setSport] = useState(initial.sport);
  const [position, setPosition] = useState(initial.position);
  const [savedPosition, setSavedPosition] = useState(initial.position);
  const [school, setSchool] = useState(initial.school);
  const [savedSchool, setSavedSchool] = useState(initial.school);
  const [bio, setBio] = useState(initial.bio);
  const [savedBio, setSavedBio] = useState(initial.bio);

  async function changeRole(value: AccountRole) {
    const previous = role;
    setRole(value);
    const res = await h.save("role", { role: value });
    if (!res.ok) setRole(previous);
  }

  async function changeSport(value: string) {
    const previous = sport;
    setSport(value);
    const res = await h.save("sport", { sport: value });
    if (!res.ok) setSport(previous);
  }

  async function savePosition() {
    const value = position.trim();
    if (value === savedPosition) return;
    const res = await h.save("position", { position: value });
    if (res.ok) {
      setSavedPosition(value);
      setPosition(value);
    }
  }

  async function saveSchool() {
    const value = school.trim().replace(/\s+/g, " ");
    if (value === savedSchool) return;
    const res = await h.save("school", { school: value });
    if (res.ok) {
      setSavedSchool(value);
      setSchool(value);
    }
  }

  async function saveBio() {
    const value = bio.trim();
    if (value === savedBio) return;
    const res = await h.save("bio", { bio: value });
    if (res.ok) {
      setSavedBio(value);
      setBio(value);
    }
  }

  const blurOnEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };

  return (
    <div>
      <SectionHeading title="Profile" />

      <Row
        label="Role"
        status={<ErrorText message={h.errors.role} />}
      >
        <Saved show={h.savedKey === "role"} />
        <select
          aria-label="Role"
          value={role}
          onChange={(event) =>
            void changeRole(event.target.value as AccountRole)
          }
          className={SELECT}
        >
          {ROLES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </Row>

      <Row
        label="Sport"
        status={<ErrorText message={h.errors.sport} />}
      >
        <Saved show={h.savedKey === "sport"} />
        <select
          aria-label="Sport"
          value={sport}
          onChange={(event) => void changeSport(event.target.value)}
          className={SELECT}
        >
          {SPORTS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </Row>

      <div className="border-b app-rule py-4">
        <label
          htmlFor="settings-position"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          Position
        </label>
        <input
          id="settings-position"
          value={position}
          onChange={(event) => setPosition(event.target.value)}
          onBlur={() => void savePosition()}
          onKeyDown={blurOnEnter}
          maxLength={40}
          placeholder="Guard, Forward, Goalkeeper…"
          className={INPUT}
        />
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={h.savedKey === "position"} />
          <ErrorText message={h.errors.position} />
        </div>
      </div>

      <div className="border-b app-rule py-4">
        <label
          htmlFor="settings-school"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          School or club
        </label>
        <input
          id="settings-school"
          value={school}
          onChange={(event) => setSchool(event.target.value)}
          onBlur={() => void saveSchool()}
          onKeyDown={blurOnEnter}
          maxLength={120}
          className={INPUT}
        />
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={h.savedKey === "school"} />
          <ErrorText message={h.errors.school} />
        </div>
      </div>

      <div className="border-b app-rule py-4 last:border-b-0">
        <label
          htmlFor="settings-bio"
          className="block text-[13.5px] font-medium text-[var(--ink)]"
        >
          Bio
        </label>
        <textarea
          id="settings-bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          onBlur={() => void saveBio()}
          maxLength={150}
          rows={3}
          placeholder="A short line about you, your game, or what you are looking for."
          className="app-field mt-1.5 w-full resize-none text-[13.5px] leading-5"
        />
        <div className="mt-1.5 flex min-h-[18px] items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Saved show={h.savedKey === "bio"} />
            <ErrorText message={h.errors.bio} />
          </div>
          <span className="text-[11.5px] tabular-nums text-[var(--faint)]">
            {bio.length}/150
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Privacy ------------------------------- */

const VISIBILITY_OPTIONS: { value: Visibility; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "connections", label: "Connections" },
  { value: "only_me", label: "Only me" },
];

type VisibilityKey =
  | "ageVisibility"
  | "schoolVisibility"
  | "pronounsVisibility"
  | "locationVisibility"
  | "heightVisibility"
  | "weightVisibility";

const PRIVACY_FIELDS: { key: VisibilityKey; label: string }[] = [
  { key: "ageVisibility", label: "Who can see your age" },
  { key: "schoolVisibility", label: "Who can see your school or club" },
  { key: "pronounsVisibility", label: "Who can see your pronouns" },
  { key: "locationVisibility", label: "Who can see your city" },
  { key: "heightVisibility", label: "Who can see your height" },
  { key: "weightVisibility", label: "Who can see your weight" },
];

const INTERACT_OPTIONS: { value: WhoCanMessage; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "connections", label: "Connections" },
  { value: "nobody", label: "No one" },
];

function PrivacySection({
  initial,
  h,
}: {
  initial: SettingsInitial;
  h: Helpers;
}) {
  const [isPrivate, setIsPrivate] = useState(initial.settings.isPrivate);
  const [visibility, setVisibility] = useState<Record<VisibilityKey, Visibility>>({
    ageVisibility: initial.settings.ageVisibility,
    schoolVisibility: initial.settings.schoolVisibility,
    pronounsVisibility: initial.settings.pronounsVisibility,
    locationVisibility: initial.settings.locationVisibility,
    heightVisibility: initial.settings.heightVisibility,
    weightVisibility: initial.settings.weightVisibility,
  });
  const [whoCanComment, setWhoCanComment] = useState<WhoCanMessage>(
    initial.settings.whoCanComment,
  );
  const [whoCanTag, setWhoCanTag] = useState<WhoCanMessage>(
    initial.settings.whoCanTag,
  );

  async function changePrivate(value: boolean) {
    const previous = isPrivate;
    setIsPrivate(value);
    const res = await h.save("isPrivate", { isPrivate: value });
    if (!res.ok) setIsPrivate(previous);
  }

  async function changeVisibility(key: VisibilityKey, value: Visibility) {
    const previous = visibility[key];
    setVisibility((current) => ({ ...current, [key]: value }));
    const res = await h.save(key, { [key]: value });
    if (!res.ok) {
      setVisibility((current) => ({ ...current, [key]: previous }));
    }
  }

  async function changeInteraction(
    key: "whoCanComment" | "whoCanTag",
    value: WhoCanMessage,
  ) {
    if (key === "whoCanComment") {
      const previous = whoCanComment;
      setWhoCanComment(value);
      const res = await h.save(key, { [key]: value });
      if (!res.ok) setWhoCanComment(previous);
    } else {
      const previous = whoCanTag;
      setWhoCanTag(value);
      const res = await h.save(key, { [key]: value });
      if (!res.ok) setWhoCanTag(previous);
    }
  }

  const visibilityOptions = initial.minor
    ? VISIBILITY_OPTIONS.filter((option) => option.value !== "everyone")
    : VISIBILITY_OPTIONS;
  const interactionOptions = initial.minor
    ? INTERACT_OPTIONS.filter((option) => option.value !== "everyone")
    : INTERACT_OPTIONS;

  return (
    <div>
      <SectionHeading
        title="Privacy"
        helper={
          initial.minor
            ? "Connections are people who follow each other. Under-18 accounts keep personal fields and comments to approved connections."
            : "Connections are people who follow each other."
        }
      />

      <Row
        label="Account"
        helper="Private accounts are visible only to your connections."
        status={<ErrorText message={h.errors.isPrivate} />}
      >
        <Saved show={h.savedKey === "isPrivate"} />
        <div
          role="group"
          aria-label="Account visibility"
          className="inline-flex rounded-full bg-[var(--paper-sunken)] p-1"
        >
          {[
            { value: false, label: "Public" },
            { value: true, label: "Private" },
          ].map((option) => {
            const active = isPrivate === option.value;
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={active}
                onClick={() => void changePrivate(option.value)}
                className={`h-8 rounded-full px-4 text-[12.5px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </Row>

      {PRIVACY_FIELDS.map((field) => {
        const value = initial.minor && visibility[field.key] === "everyone"
          ? "connections"
          : visibility[field.key];
        return (
          <Row
            key={field.key}
            label={field.label}
            status={<ErrorText message={h.errors[field.key]} />}
          >
            <Saved show={h.savedKey === field.key} />
            <select
              aria-label={field.label}
              value={value}
              onChange={(event) =>
                void changeVisibility(field.key, event.target.value as Visibility)
              }
              className={SELECT}
            >
              {visibilityOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Row>
        );
      })}

      <Row
        label="Who can comment on your posts and clips"
        helper={
          initial.minor
            ? "Under-18 accounts allow approved connections only."
            : undefined
        }
        status={<ErrorText message={h.errors.whoCanComment} />}
      >
        <Saved show={h.savedKey === "whoCanComment"} />
        <select
          aria-label="Who can comment on your posts and clips"
          value={
            initial.minor && whoCanComment === "everyone" ? "connections" : whoCanComment
          }
          onChange={(event) =>
            void changeInteraction("whoCanComment", event.target.value as WhoCanMessage)
          }
          className={SELECT}
        >
          {interactionOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Row>

      <Row
        label="Who can tag you"
        helper={
          initial.minor
            ? "Under-18 accounts allow approved connections only."
            : undefined
        }
        status={<ErrorText message={h.errors.whoCanTag} />}
      >
        <Saved show={h.savedKey === "whoCanTag"} />
        <select
          aria-label="Who can tag you"
          value={initial.minor && whoCanTag === "everyone" ? "connections" : whoCanTag}
          onChange={(event) =>
            void changeInteraction("whoCanTag", event.target.value as WhoCanMessage)
          }
          className={SELECT}
        >
          {interactionOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Row>
    </div>
  );
}

/* ------------------------------ Messaging ------------------------------ */

const MESSAGE_OPTIONS: { value: WhoCanMessage; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "connections", label: "People you follow" },
  { value: "nobody", label: "No one" },
];

function MessagingSection({
  initial,
  h,
}: {
  initial: SettingsInitial;
  h: Helpers;
}) {
  const [whoCanMessage, setWhoCanMessage] = useState<WhoCanMessage>(
    initial.settings.whoCanMessage,
  );
  const [messageRequests, setMessageRequests] = useState(
    initial.settings.messageRequests,
  );
  const [blocked, setBlocked] = useState<Person[]>(initial.blocked);
  const [blockedError, setBlockedError] = useState<string | null>(null);
  const [blockedSaved, setBlockedSaved] = useState(false);
  const [unblocking, setUnblocking] = useState<string | null>(null);

  async function changeWhoCanMessage(value: WhoCanMessage) {
    const previous = whoCanMessage;
    setWhoCanMessage(value);
    const res = await h.save("whoCanMessage", { whoCanMessage: value });
    if (!res.ok) setWhoCanMessage(previous);
  }

  async function changeMessageRequests(value: boolean) {
    const previous = messageRequests;
    setMessageRequests(value);
    const res = await h.save("messageRequests", { messageRequests: value });
    if (!res.ok) setMessageRequests(previous);
  }

  async function unblock(person: Person) {
    if (unblocking) return;
    setUnblocking(person.id);
    setBlockedError(null);
    setBlockedSaved(false);

    try {
      const response = await fetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: person.id, blocked: false }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setBlockedError(data.error ?? "Could not unblock this person.");
        return;
      }
      setBlocked((current) => current.filter((item) => item.id !== person.id));
      setBlockedSaved(true);
    } catch {
      setBlockedError("Could not reach the server. Try again.");
    } finally {
      setUnblocking(null);
    }
  }

  return (
    <div>
      <SectionHeading title="Messaging" />

      <Row
        label="Who can message you"
        helper={
          initial.minor
            ? "Under 18 accounts only accept messages from approved connections."
            : undefined
        }
        status={<ErrorText message={h.errors.whoCanMessage} />}
      >
        {!initial.minor ? (
          <Saved show={h.savedKey === "whoCanMessage"} />
        ) : null}
        <select
          aria-label="Who can message you"
          value={initial.minor ? "connections" : whoCanMessage}
          disabled={initial.minor}
          onChange={(event) =>
            void changeWhoCanMessage(event.target.value as WhoCanMessage)
          }
          className={`${SELECT} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {MESSAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Row>

      <Row
        label="Message requests"
        helper={
          initial.minor
            ? "Always on for under 18 accounts."
            : "People you do not follow can send a first message as a request."
        }
        status={<ErrorText message={h.errors.messageRequests} />}
      >
        {!initial.minor ? (
          <Saved show={h.savedKey === "messageRequests"} />
        ) : null}
        <Toggle
          label="Message requests"
          checked={initial.minor ? true : messageRequests}
          disabled={initial.minor || h.savedKey === "messageRequests"}
          onChange={(value) => void changeMessageRequests(value)}
        />
      </Row>

      <div className="py-4">
        <p className="text-[13.5px] font-medium text-[var(--ink)]">
          Blocked accounts
        </p>
        {blocked.length === 0 ? (
          <p className="mt-1 text-[12.5px] text-[var(--muted)]">
            No blocked accounts.
          </p>
        ) : (
          <ul className="mt-2.5 divide-y app-rule">
            {blocked.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 py-2.5 first:pt-0"
              >
                <Avatar person={person} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-[var(--ink)]">
                    {person.name}
                  </span>
                  <span className="block truncate text-[11.5px] text-[var(--muted)]">
                    {exploreRoleLabel(person.role)}
                    {person.school ? ` · ${person.school}` : ""}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void unblock(person)}
                  disabled={unblocking === person.id}
                  className="app-btn-quiet h-8 px-3 text-[12.5px]"
                >
                  {unblocking === person.id ? "Unblocking…" : "Unblock"}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1.5 flex min-h-[18px] items-center gap-2">
          <Saved show={blockedSaved} />
          <ErrorText message={blockedError ?? undefined} />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- Notifications ---------------------------- */

function NotificationsSection({
  initial,
  h,
}: {
  initial: SettingsInitial;
  h: Helpers;
}) {
  const [values, setValues] = useState({
    notifyFollows: initial.settings.notifyFollows,
    notifyLikes: initial.settings.notifyLikes,
    notifyComments: initial.settings.notifyComments,
    notifyMessages: initial.settings.notifyMessages,
  });

  const rows: {
    key: keyof typeof values;
    label: string;
    helper: string;
  }[] = [
    {
      key: "notifyFollows",
      label: "Follows",
      helper: "When someone follows you.",
    },
    {
      key: "notifyLikes",
      label: "Likes",
      helper: "When someone likes your post or clip.",
    },
    {
      key: "notifyComments",
      label: "Comments",
      helper: "When someone comments on your post or clip.",
    },
    {
      key: "notifyMessages",
      label: "Messages",
      helper: "When someone sends you a direct message.",
    },
  ];

  async function change(key: keyof typeof values, value: boolean) {
    const previous = values[key];
    setValues((current) => ({ ...current, [key]: value }));
    const res = await h.save(key, { [key]: value });
    if (!res.ok) {
      setValues((current) => ({ ...current, [key]: previous }));
    }
  }

  return (
    <div>
      <SectionHeading title="Notifications" />
      {rows.map((row) => (
        <Row
          key={row.key}
          label={row.label}
          helper={row.helper}
          status={<ErrorText message={h.errors[row.key]} />}
        >
          <Saved show={h.savedKey === row.key} />
          <Toggle
            label={`${row.label} notifications`}
            checked={values[row.key]}
            onChange={(value) => void change(row.key, value)}
          />
        </Row>
      ))}
    </div>
  );
}

/* -------------------------------- Shell -------------------------------- */

export function SettingsView({ initial }: { initial: SettingsInitial }) {
  const router = useRouter();
  const [section, setSection] = useState<SectionId>("account");
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const save = useCallback(
    async (key: string, body: Record<string, unknown>): Promise<SaveResult> => {
      setErrors((previous) => {
        if (!(key in previous)) return previous;
        const next = { ...previous };
        delete next[key];
        return next;
      });

      try {
        const response = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          field?: string;
          settings?: UserSettings;
          profile?: Record<string, unknown>;
        };

        if (!response.ok) {
          const message =
            typeof data.error === "string" ? data.error : "Could not save.";
          const field = typeof data.field === "string" ? data.field : key;
          setErrors((previous) => {
            const next = { ...previous, [key]: message };
            if (field !== key) next[field] = message;
            return next;
          });
          return { ok: false, error: message };
        }

        setSavedKey(key);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setSavedKey((current) => (current === key ? null : current));
        }, 2200);

        return { ok: true, data };
      } catch {
        const message = "Could not reach the server. Try again.";
        setErrors((previous) => ({ ...previous, [key]: message }));
        return { ok: false, error: message };
      }
    },
    [],
  );

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const helpers: Helpers = { save, savedKey, errors };

  return (
    <div className="px-1 pb-12 pt-6 sm:px-0">
      <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
        Settings
      </h1>

      <div className="mt-5 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-3 lg:sticky lg:top-6">
          <nav aria-label="Settings sections" className="flex flex-wrap gap-1 lg:flex-col">
            {SECTIONS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => setSection(item.id)}
                  className={`rounded-xl px-3.5 py-2 text-left text-[13.5px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-left text-[13px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--paper)] hover:text-[var(--ink)]"
          >
            <LogOut size={15} strokeWidth={1.8} aria-hidden="true" />
            Log out
          </button>
        </div>

        <div className="min-w-0 rounded-2xl bg-[var(--paper)] p-5 sm:p-6">
          {section === "account" ? (
            <AccountSection initial={initial} h={helpers} />
          ) : null}
          {section === "profile" ? (
            <ProfileSection initial={initial} h={helpers} />
          ) : null}
          {section === "privacy" ? (
            <PrivacySection initial={initial} h={helpers} />
          ) : null}
          {section === "messaging" ? (
            <MessagingSection initial={initial} h={helpers} />
          ) : null}
          {section === "notifications" ? (
            <NotificationsSection initial={initial} h={helpers} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
