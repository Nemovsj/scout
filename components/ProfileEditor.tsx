"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { ImageCropDialog } from "@/components/ImageCropDialog";
import { ProfileHeader } from "@/components/ProfileHeader";
import { SportPicker } from "@/components/SportPicker";
import type { AccountRole } from "@/lib/auth";
import type { EditableProfile } from "@/lib/profile";
import type { Person } from "@/lib/people";
import { sportHints, STAFF_SKILLS } from "@/lib/sport-details";
import { ROLES } from "@/lib/validation";
import { PHOTO_ACCEPT, isImageFile } from "@/lib/upload";

const FIELD = "app-field mt-1.5 text-[13.5px]";
const LABEL = "app-muted block text-[12px] font-medium";
const ERROR = "mt-1.5 text-[11.5px] text-[var(--danger)]";
const BIO_MAX = 150;
const LINKS_MAX = 5;
const STATS_MAX = 8;
const MAX_UPLOAD_BYTES = 25_000_000;

function heightParts(cm: number | null) {
  if (!cm) return { feet: "", inches: "" };
  const total = Math.round(cm / 2.54);
  return { feet: String(Math.floor(total / 12)), inches: String(total % 12) };
}

type UsernameCheck =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available" }
  | { status: "taken"; reason: string };

type LinkDraft = { label: string; url: string };

export function ProfileEditor({
  initial,
  counts,
}: {
  initial: EditableProfile;
  counts: { posts: number; followers: number; following: number };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [pronouns, setPronouns] = useState(initial.pronouns);
  const [bio, setBio] = useState(initial.bio);
  const [role, setRole] = useState<AccountRole>(initial.role);
  const [school, setSchool] = useState(initial.school);
  const [city, setCity] = useState(initial.city);
  const [sports, setSports] = useState<string[]>(initial.sports);
  const [sportPickerKey, setSportPickerKey] = useState(0);
  const [position, setPosition] = useState(initial.position);
  const [classYear, setClassYear] = useState(initial.classYear);
  const initialHeight = heightParts(initial.heightCm);
  const [heightFeet, setHeightFeet] = useState(initialHeight.feet);
  const [heightInches, setHeightInches] = useState(initialHeight.inches);
  const [weightLb, setWeightLb] = useState(
    initial.weightKg ? String(Math.round(initial.weightKg * 2.20462)) : "",
  );
  const [jerseyNumber, setJerseyNumber] = useState(initial.jerseyNumber);
  const [stats, setStats] = useState<{ id?: string; label: string; value: string }[]>(
    (initial.stats ?? []).map((stat) => ({
      id: stat.id,
      label: stat.label,
      value: stat.value,
    })),
  );
  const [organization, setOrganization] = useState(initial.organization);
  const [title, setTitle] = useState(initial.title);
  const [experienceYears, setExperienceYears] = useState(initial.experienceYears);
  const [specialties, setSpecialties] = useState(initial.specialties.join(", "));
  const [links, setLinks] = useState<LinkDraft[]>(
    initial.links.map((link) => ({ label: link.label, url: link.url })),
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initial.avatarUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(initial.coverUrl);
  const [crop, setCrop] = useState<{
    file: File;
    aspect: number;
    target: "avatar" | "cover";
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [check, setCheck] = useState<UsernameCheck>({ status: "idle" });
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const savedTimer = useRef<number | null>(null);

  const bioLength = Array.from(bio).length;
  const hints = sportHints(sports[0]);
  const isPlayer = role === "player";
  const skillHints = STAFF_SKILLS[role] ?? [];

  useEffect(
    () => () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    },
    [],
  );

  /* Live username availability check. */
  useEffect(() => {
    const normalized = username.trim().replace(/^@/, "").toLowerCase();
    if (normalized === initial.username) {
      setCheck({ status: "idle" });
      return;
    }
    if (!/^[a-z0-9._]{3,20}$/.test(normalized)) {
      setCheck({
        status: "taken",
        reason: "Use 3–20 lowercase letters, numbers, dots, or underscores.",
      });
      return;
    }

    const controller = new AbortController();
    setCheck({ status: "checking" });
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/profile/username?username=${encodeURIComponent(normalized)}`,
          { signal: controller.signal },
        );
        const data = (await response.json().catch(() => ({}))) as {
          available?: boolean;
          reason?: string;
        };
        if (data.available) setCheck({ status: "available" });
        else
          setCheck({
            status: "taken",
            reason: data.reason ?? "That username is not available.",
          });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setCheck({ status: "idle" });
        }
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [initial.username, username]);

  function clearError(key: string) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaved(false);
  }

  function addSport(sport: string) {
    if (!sport) return;
    setSports((current) =>
      current.includes(sport) ? current : [...current, sport],
    );
    setSportPickerKey((key) => key + 1);
    clearError("sports");
  }

  function removeSport(sport: string) {
    setSports((current) => current.filter((item) => item !== sport));
    clearError("sports");
  }

  function addLink() {
    if (links.length >= LINKS_MAX) return;
    setLinks((current) => [...current, { label: "", url: "" }]);
    clearError("links");
  }

  function updateLink(index: number, key: keyof LinkDraft, value: string) {
    setLinks((current) =>
      current.map((link, i) => (i === index ? { ...link, [key]: value } : link)),
    );
    clearError("links");
  }

  function removeLink(index: number) {
    setLinks((current) => current.filter((_, i) => i !== index));
    clearError("links");
  }

  function addStat() {
    if (stats.length >= STATS_MAX) return;
    setStats((current) => [...current, { label: "", value: "" }]);
    clearError("stats");
  }

  function updateStat(index: number, key: "label" | "value", value: string) {
    setStats((current) =>
      current.map((stat, i) => (i === index ? { ...stat, [key]: value } : stat)),
    );
    clearError("stats");
  }

  function removeStat(index: number) {
    setStats((current) => current.filter((_, i) => i !== index));
    clearError("stats");
  }

  function addSpecialty(skill: string) {
    const list = specialties
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (list.some((item) => item.toLowerCase() === skill.toLowerCase())) return;
    setSpecialties([...list, skill].join(", "));
    clearError("specialties");
  }

  function pickFile(
    event: React.ChangeEvent<HTMLInputElement>,
    target: "avatar" | "cover",
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isImageFile(file)) {
      setErrors((current) => ({
        ...current,
        [target]: "Use a JPG, PNG, WebP, or HEIC photo.",
      }));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrors((current) => ({
        ...current,
        [target]: "That photo is too large. Use one under 25 MB.",
      }));
      return;
    }
    setErrors((current) => {
      const next = { ...current };
      delete next[target];
      return next;
    });
    setCrop({ file, aspect: target === "avatar" ? 1 : 3, target });
  }

  async function save() {
    if (saving) return;

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name.";
    if (sports.length === 0) nextErrors.sports = "Pick at least one sport.";
    const cleanedLinks = links
      .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
      .filter((link) => link.url || link.label);
    for (const link of cleanedLinks) {
      if (!link.url) {
        nextErrors.links = "Each link needs a URL.";
        break;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setServerError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          pronouns: pronouns.trim(),
          bio,
          role,
          school: school.trim(),
          city: city.trim(),
          sports,
          links: cleanedLinks,
          avatar: avatarUrl,
          cover: coverUrl,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fields?: Record<string, string>;
        editable?: EditableProfile;
      };

      if (!response.ok) {
        if (data.fields) setErrors(data.fields);
        setServerError(data.error ?? "Could not save your profile.");
        return;
      }

      // Details are a second request so each form keeps its own rules by role.
      const detailsPayload = isPlayer
        ? {
            position: position.trim(),
            classYear: classYear.trim() === "" ? null : Number(classYear),
            heightCm:
              heightFeet === ""
                ? null
                : Math.round(
                    (Number(heightFeet) * 12 + Number(heightInches || 0)) * 2.54,
                  ),
            weightKg:
              weightLb.trim() === ""
                ? null
                : Math.round(Number(weightLb) / 2.20462),
            jerseyNumber: jerseyNumber.trim(),
            stats: stats
              .filter((stat) => stat.label.trim() || stat.value.trim())
              .map((stat) => ({
                ...(stat.id ? { id: stat.id } : {}),
                label: stat.label.trim(),
                value: stat.value.trim(),
              })),
          }
        : {
            organization: organization.trim(),
            title: title.trim(),
            experienceYears:
              experienceYears.trim() === "" ? null : Number(experienceYears),
            specialties: specialties
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          };

      const detailResponse = await fetch("/api/profile/details", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(detailsPayload),
      });
      const detailData = (await detailResponse.json().catch(() => ({}))) as {
        error?: string;
        fields?: Record<string, string>;
      };
      if (!detailResponse.ok) {
        if (detailData.fields) setErrors(detailData.fields);
        setServerError(detailData.error ?? "Could not save your details.");
        return;
      }

      if (data.editable) {
        setUsername(data.editable.username);
        setLinks(
          data.editable.links.map((link) => ({
            label: link.label,
            url: link.url,
          })),
        );
      }
      setErrors({});
      setSaved(true);
      router.refresh();
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
      savedTimer.current = window.setTimeout(() => setSaved(false), 2600);
    } catch {
      setServerError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const previewPerson = useMemo<Person>(
    () => ({
      id: initial.id,
      name: name.trim() || "Your name",
      handle: username.trim().replace(/^@/, "").toLowerCase() || initial.username,
      school: school.trim(),
      sport: sports[0] ?? "",
      sports,
      role,
      age: 0,
      bio: bio.trim() || null,
      avatarUrl,
      coverUrl,
      pronouns: pronouns.trim() || null,
      city: city.trim() || null,
      position: role === "player" ? initial.position || null : null,
      classYear: role === "player" && initial.classYear ? Number(initial.classYear) : null,
      keyStat:
        role === "player" && initial.stats?.[0]
          ? `${initial.stats[0].value} ${initial.stats[0].label}`.trim()
          : null,
    }),
    [
      avatarUrl,
      bio,
      city,
      coverUrl,
      initial.classYear,
      initial.id,
      initial.position,
      initial.stats,
      initial.username,
      name,
      pronouns,
      role,
      school,
      sports,
      username,
    ],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link href="/profile" className="app-btn-quiet gap-1.5">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to profile
          </Link>
          <div className="flex items-center gap-3">
            {saved ? (
              <span role="status" className="app-muted text-[12.5px] font-medium">
                Saved
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || check.status === "taken" || check.status === "checking"}
              className="app-btn"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>

        <h1 className="app-h2">Edit profile</h1>

        {serverError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--paper)] px-4 py-3 text-[12.5px] text-[var(--danger)]"
          >
            {serverError}
          </p>
        ) : null}

        <div className="mt-5 space-y-4">
          {/* Photos */}
          <section className="app-card p-4 sm:p-5" aria-labelledby="photos-heading">
            <h2 id="photos-heading" className="text-[14px] font-semibold text-[var(--ink)]">
              Photos
            </h2>

            <div className="mt-4">
              <p className={LABEL}>Cover banner</p>
              <div className="relative mt-2 h-32 overflow-hidden rounded-2xl border app-rule bg-[var(--paper-sunken)] sm:h-40">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverUrl} alt="Cover preview" className="size-full object-cover" loading="lazy" decoding="async" />
                ) : (
                  <div className="flex size-full items-center justify-center bg-[var(--paper-sunken)] text-[12.5px] text-[var(--faint)]">
                    No cover photo yet
                  </div>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <input
                  ref={coverInput}
                  id="cover-input"
                  type="file"
                  accept={PHOTO_ACCEPT}
                  className="sr-only"
                  onChange={(event) => pickFile(event, "cover")}
                />
                <button
                  type="button"
                  onClick={() => coverInput.current?.click()}
                  className="app-btn-quiet h-8 px-3 text-[12px]"
                >
                  <ImagePlus size={14} aria-hidden="true" />
                  {coverUrl ? "Change cover" : "Upload cover"}
                </button>
                {coverUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCoverUrl(null);
                      setSaved(false);
                    }}
                    className="app-action h-8 text-[12px]"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
              {errors.cover ? <p className={ERROR}>{errors.cover}</p> : null}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-t app-rule-soft pt-4">
              <div className="size-[84px] shrink-0 overflow-hidden rounded-full border app-rule bg-[var(--paper-sunken)]">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="Profile photo preview" className="size-full object-cover" loading="lazy" decoding="async" />
                ) : (
                  <div className="grid size-full place-items-center text-[11px] text-[var(--faint)]">
                    No photo
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={LABEL}>Profile photo</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarInput}
                    id="avatar-input"
                    type="file"
                    accept={PHOTO_ACCEPT}
                    className="sr-only"
                    onChange={(event) => pickFile(event, "avatar")}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInput.current?.click()}
                    className="app-btn-quiet h-8 px-3 text-[12px]"
                  >
                    <ImagePlus size={14} aria-hidden="true" />
                    {avatarUrl ? "Change photo" : "Upload photo"}
                  </button>
                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarUrl(null);
                        setSaved(false);
                      }}
                      className="app-action h-8 text-[12px]"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                {errors.avatar ? <p className={ERROR}>{errors.avatar}</p> : null}
              </div>
            </div>
          </section>

          {/* Basics */}
          <section className="app-card p-4 sm:p-5" aria-labelledby="basics-heading">
            <h2 id="basics-heading" className="text-[14px] font-semibold text-[var(--ink)]">
              About you
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-name" className={LABEL}>
                  Name
                </label>
                <input
                  id="edit-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearError("name");
                  }}
                  maxLength={60}
                  autoComplete="name"
                  className={FIELD}
                />
                {errors.name ? <p className={ERROR}>{errors.name}</p> : null}
              </div>

              <div>
                <label htmlFor="edit-username" className={LABEL}>
                  Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 mt-[3px] -translate-y-1/2 text-[13.5px] text-[var(--faint)]">
                    @
                  </span>
                  <input
                    id="edit-username"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value.replace(/^@/, "").toLowerCase());
                      clearError("username");
                    }}
                    maxLength={20}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className={`${FIELD} pl-7`}
                  />
                  <span className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2">
                    {check.status === "checking" ? (
                      <Loader2 size={14} className="animate-spin text-[var(--faint)]" aria-label="Checking username" />
                    ) : check.status === "available" ? (
                      <Check size={14} className="text-[var(--ink)]" aria-label="Username available" />
                    ) : null}
                  </span>
                </div>
                {check.status === "available" ? (
                  <p className="mt-1.5 text-[11.5px] text-[var(--muted)]">Username is available.</p>
                ) : null}
                {check.status === "taken" ? (
                  <p className={ERROR}>{check.reason}</p>
                ) : null}
                {errors.username ? <p className={ERROR}>{errors.username}</p> : null}
              </div>

              <div>
                <label htmlFor="edit-pronouns" className={LABEL}>
                  Pronouns <span className="app-faint font-normal">(optional)</span>
                </label>
                <input
                  id="edit-pronouns"
                  value={pronouns}
                  onChange={(event) => {
                    setPronouns(event.target.value);
                    clearError("pronouns");
                  }}
                  maxLength={30}
                  placeholder="she/her, he/him, they/them"
                  className={FIELD}
                />
                {errors.pronouns ? <p className={ERROR}>{errors.pronouns}</p> : null}
              </div>

              <div>
                <label htmlFor="edit-role" className={LABEL}>
                  Role
                </label>
                <select
                  id="edit-role"
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value as AccountRole);
                    clearError("role");
                  }}
                  className={`${FIELD} cursor-pointer`}
                >
                  {ROLES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {errors.role ? <p className={ERROR}>{errors.role}</p> : null}
              </div>

              <div>
                <label htmlFor="edit-school" className={LABEL}>
                  School or club
                </label>
                <input
                  id="edit-school"
                  value={school}
                  onChange={(event) => {
                    setSchool(event.target.value);
                    clearError("school");
                  }}
                  maxLength={120}
                  className={FIELD}
                />
                {errors.school ? <p className={ERROR}>{errors.school}</p> : null}
              </div>

              <div>
                <label htmlFor="edit-city" className={LABEL}>
                  City
                </label>
                <input
                  id="edit-city"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value);
                    clearError("city");
                  }}
                  maxLength={80}
                  placeholder="San Jose"
                  autoComplete="address-level2"
                  className={FIELD}
                />
                {errors.city ? <p className={ERROR}>{errors.city}</p> : null}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="edit-bio" className={LABEL}>
                  Bio
                </label>
                <span
                  className={`text-[11.5px] tabular-nums ${
                    bioLength > BIO_MAX ? "text-[var(--danger)]" : "text-[var(--faint)]"
                  }`}
                >
                  {bioLength}/{BIO_MAX}
                </span>
              </div>
              <textarea
                id="edit-bio"
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  clearError("bio");
                }}
                rows={3}
                placeholder={"Line breaks and emoji are welcome.\nTell people how you play."}
                className={`${FIELD} resize-y leading-6`}
              />
              {bioLength > BIO_MAX ? (
                <p className={ERROR}>Keep your bio to {BIO_MAX} characters.</p>
              ) : null}
              {errors.bio ? <p className={ERROR}>{errors.bio}</p> : null}
            </div>
          </section>

          {/* Sports */}
          <section className="app-card p-4 sm:p-5" aria-labelledby="sports-heading">
            <h2 id="sports-heading" className="text-[14px] font-semibold text-[var(--ink)]">
              Sports
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {sports.map((sport) => (
                <span
                  key={sport}
                  className="inline-flex items-center gap-1.5 rounded-full border app-rule bg-[var(--paper)] py-1 pl-3 pr-1.5 text-[12.5px] font-medium text-[var(--ink)]"
                >
                  {sport}
                  <button
                    type="button"
                    onClick={() => removeSport(sport)}
                    aria-label={`Remove ${sport}`}
                    disabled={sports.length === 1}
                    className="grid size-5 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-black/[0.06] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-4">
              <label htmlFor="edit-sports" className={LABEL}>
                Add a sport
              </label>
              <div className="mt-1.5 max-w-[360px]">
                <SportPicker
                  key={sportPickerKey}
                  inputId="edit-sports"
                  value=""
                  placeholder="Search all sports…"
                  onChange={addSport}
                />
              </div>
            </div>
            {errors.sports ? <p className={ERROR}>{errors.sports}</p> : null}
          </section>

          {/* Athlete or staff details */}
          <section className="app-card p-4 sm:p-5" aria-labelledby="details-heading">
            <h2 id="details-heading" className="text-[14px] font-semibold text-[var(--ink)]">
              {isPlayer ? "Athlete details" : "Staff details"}
            </h2>
            <p className="app-muted mt-1 text-[12.5px] leading-5">
              {isPlayer
                ? `Fields match ${sports[0] ?? "your sport"} and the player role.`
                : "These fields match your coach, trainer, or recruiter role."}
            </p>

            {isPlayer ? (
              <>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="edit-position" className={LABEL}>
                      Position
                    </label>
                    <input
                      id="edit-position"
                      list="position-options"
                      value={position}
                      onChange={(event) => {
                        setPosition(event.target.value);
                        clearError("position");
                      }}
                      maxLength={40}
                      placeholder={
                        hints.positions[0]
                          ? `e.g. ${hints.positions[0]}`
                          : "e.g. Forward"
                      }
                      className={FIELD}
                    />
                    {errors.position ? <p className={ERROR}>{errors.position}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="edit-class-year" className={LABEL}>
                      Class year
                    </label>
                    <input
                      id="edit-class-year"
                      type="number"
                      inputMode="numeric"
                      min={2015}
                      max={2045}
                      value={classYear}
                      onChange={(event) => {
                        setClassYear(event.target.value);
                        clearError("classYear");
                      }}
                      placeholder="2028"
                      className={FIELD}
                    />
                    {errors.classYear ? <p className={ERROR}>{errors.classYear}</p> : null}
                  </div>

                  <div>
                    <span className={LABEL}>Height</span>
                    <div className="mt-1.5 flex gap-2">
                      <select
                        aria-label="Height feet"
                        value={heightFeet}
                        onChange={(event) => {
                          setHeightFeet(event.target.value);
                          clearError("heightCm");
                        }}
                        className="app-field h-10 flex-1 cursor-pointer text-[13.5px]"
                      >
                        <option value="">Feet</option>
                        {[3, 4, 5, 6, 7, 8].map((value) => (
                          <option key={value} value={value}>
                            {value}′
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Height inches"
                        value={heightInches}
                        disabled={heightFeet === ""}
                        onChange={(event) => {
                          setHeightInches(event.target.value);
                          clearError("heightCm");
                        }}
                        className="app-field h-10 flex-1 cursor-pointer text-[13.5px] disabled:opacity-50"
                      >
                        <option value="">Inches</option>
                        {Array.from({ length: 12 }, (_, value) => (
                          <option key={value} value={value}>
                            {value}″
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.heightCm ? <p className={ERROR}>{errors.heightCm}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="edit-weight" className={LABEL}>
                      Weight (lb)
                    </label>
                    <input
                      id="edit-weight"
                      type="number"
                      inputMode="numeric"
                      min={55}
                      max={550}
                      value={weightLb}
                      onChange={(event) => {
                        setWeightLb(event.target.value);
                        clearError("weightKg");
                      }}
                      placeholder="160"
                      className={FIELD}
                    />
                    {errors.weightKg ? <p className={ERROR}>{errors.weightKg}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="edit-jersey" className={LABEL}>
                      Jersey number
                    </label>
                    <input
                      id="edit-jersey"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={99}
                      value={jerseyNumber}
                      onChange={(event) => {
                        setJerseyNumber(event.target.value);
                        clearError("jerseyNumber");
                      }}
                      placeholder="12"
                      className={FIELD}
                    />
                    {errors.jerseyNumber ? <p className={ERROR}>{errors.jerseyNumber}</p> : null}
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className={LABEL}>Key stats</span>
                    <span className="app-faint text-[11.5px] tabular-nums">
                      {stats.length}/{STATS_MAX}
                    </span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {stats.map((stat, index) => (
                      <div
                        key={stat.id ?? index}
                        className="grid grid-cols-[1fr_1fr_auto] items-center gap-2"
                      >
                        <input
                          aria-label={`Stat ${index + 1} label`}
                          list="stat-options"
                          value={stat.label}
                          onChange={(event) => updateStat(index, "label", event.target.value)}
                          maxLength={24}
                          placeholder={hints.stats[index % hints.stats.length] ?? "PPG"}
                          className="app-field h-9 text-[13px]"
                        />
                        <input
                          aria-label={`Stat ${index + 1} value`}
                          value={stat.value}
                          onChange={(event) => updateStat(index, "value", event.target.value)}
                          maxLength={24}
                          placeholder="9.6"
                          className="app-field h-9 text-[13px]"
                        />
                        <button
                          type="button"
                          onClick={() => removeStat(index)}
                          aria-label={`Remove stat ${index + 1}`}
                          className="app-icon-btn border app-rule text-[var(--muted)]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  {stats.length < STATS_MAX ? (
                    <button
                      type="button"
                      onClick={addStat}
                      className="app-btn-quiet mt-2.5 h-8 px-3 text-[12px]"
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add stat
                    </button>
                  ) : null}
                  <p className="app-faint mt-2 text-[11.5px] leading-5">
                    {hints.stats.length > 0
                      ? `Suggestions for ${sports[0] ?? "your sport"}: ${hints.stats.join(", ")}`
                      : "Add a short label and value, such as PPG and 9.6."}
                  </p>
                  {errors.stats ? <p className={ERROR}>{errors.stats}</p> : null}
                </div>

                <datalist id="position-options">
                  {hints.positions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                <datalist id="stat-options">
                  {hints.stats.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-organization" className={LABEL}>
                    Organization
                  </label>
                  <input
                    id="edit-organization"
                    value={organization}
                    onChange={(event) => {
                      setOrganization(event.target.value);
                      clearError("organization");
                    }}
                    maxLength={120}
                    placeholder={school || "Club, school, or company"}
                    className={FIELD}
                  />
                  {errors.organization ? <p className={ERROR}>{errors.organization}</p> : null}
                </div>

                <div>
                  <label htmlFor="edit-title" className={LABEL}>
                    Title
                  </label>
                  <input
                    id="edit-title"
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);
                      clearError("title");
                    }}
                    maxLength={60}
                    placeholder={
                      role === "coach"
                        ? "Head Coach"
                        : role === "trainer"
                          ? "Performance Trainer"
                          : "Regional Recruiter"
                    }
                    className={FIELD}
                  />
                  {errors.title ? <p className={ERROR}>{errors.title}</p> : null}
                </div>

                <div>
                  <label htmlFor="edit-experience" className={LABEL}>
                    Experience (years)
                  </label>
                  <input
                    id="edit-experience"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={70}
                    value={experienceYears}
                    onChange={(event) => {
                      setExperienceYears(event.target.value);
                      clearError("experienceYears");
                    }}
                    placeholder="8"
                    className={FIELD}
                  />
                  {errors.experienceYears ? (
                    <p className={ERROR}>{errors.experienceYears}</p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="edit-specialties" className={LABEL}>
                    Specialties
                  </label>
                  <input
                    id="edit-specialties"
                    value={specialties}
                    onChange={(event) => {
                      setSpecialties(event.target.value);
                      clearError("specialties");
                    }}
                    placeholder="Player development, Film review"
                    className={FIELD}
                  />
                  {skillHints.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {skillHints.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => addSpecialty(skill)}
                          className="rounded-full border app-rule bg-[var(--paper)] px-2.5 py-1 text-[11.5px] text-[var(--muted)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                        >
                          + {skill}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <p className="app-faint mt-2 text-[11.5px] leading-5">
                    Separate specialties with commas.
                  </p>
                  {errors.specialties ? <p className={ERROR}>{errors.specialties}</p> : null}
                </div>
              </div>
            )}
          </section>

          {/* Links */}
          <section className="app-card p-4 sm:p-5" aria-labelledby="links-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="links-heading" className="text-[14px] font-semibold text-[var(--ink)]">
                Links
              </h2>
              <span className="app-faint text-[11.5px] tabular-nums">
                {links.length}/{LINKS_MAX}
              </span>
            </div>
            <p className="app-muted mt-1 text-[12.5px] leading-5">
              Highlight reels, team pages, or a Hudl profile.
            </p>

            <div className="mt-3 space-y-3">
              {links.map((link, index) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[150px_1fr_auto] sm:items-end">
                  <div>
                    <label htmlFor={`link-label-${index}`} className="app-faint text-[11px]">
                      Label
                    </label>
                    <input
                      id={`link-label-${index}`}
                      value={link.label}
                      onChange={(event) => updateLink(index, "label", event.target.value)}
                      maxLength={40}
                      placeholder="Highlight reel"
                      className="app-field mt-1 h-9 text-[13px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`link-url-${index}`} className="app-faint text-[11px]">
                      URL
                    </label>
                    <div className="relative">
                      <Link2
                        size={13}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--faint)]"
                      />
                      <input
                        id={`link-url-${index}`}
                        value={link.url}
                        onChange={(event) => updateLink(index, "url", event.target.value)}
                        inputMode="url"
                        placeholder="https://"
                        className="app-field mt-1 h-9 pl-8 text-[13px]"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLink(index)}
                    aria-label={`Remove link ${index + 1}`}
                    className="app-icon-btn mb-0.5 border app-rule text-[var(--muted)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {links.length < LINKS_MAX ? (
              <button
                type="button"
                onClick={addLink}
                className="app-btn-quiet mt-3 h-8 px-3 text-[12px]"
              >
                <Plus size={14} aria-hidden="true" />
                Add link
              </button>
            ) : null}
            {errors.links ? <p className={ERROR}>{errors.links}</p> : null}
          </section>

          <div className="flex items-center justify-end gap-2 pb-2">
            <Link href="/profile" className="app-btn-quiet">
              Cancel
            </Link>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || check.status === "taken" || check.status === "checking"}
              className="app-btn"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      {/* Live preview */}
      <aside className="lg:sticky lg:top-6" aria-label="Live profile preview">
        <p className="app-eyebrow mb-2">Live preview</p>
        <div className="overflow-hidden rounded-[1.25rem] border app-rule bg-[var(--canvas)] shadow-[var(--shadow-card)]">
          <ProfileHeader
            person={previewPerson}
            posts={counts.posts}
            followers={counts.followers}
            following={counts.following}
            actions={
              <span className="app-btn-quiet h-8 px-3 text-[12px]">Edit profile</span>
            }
          />
          {links.length > 0 ? (
            <ul className="space-y-1.5 px-5 pb-5 pt-1">
              {links
                .filter((link) => link.url.trim())
                .map((link, index) => (
                  <li key={index} className="flex items-center gap-2 text-[12.5px]">
                    <Link2 size={13} aria-hidden="true" className="text-[var(--faint)]" />
                    <span className="app-ink font-medium">
                      {link.label.trim() || link.url.trim()}
                    </span>
                    <span className="app-faint truncate">{link.url.trim()}</span>
                  </li>
                ))}
            </ul>
          ) : null}
        </div>
        <p className="app-faint mt-2 px-1 text-[11.5px] leading-5">
          This is how your profile header will look. Changes appear here before
          you save.
        </p>
      </aside>

      {crop ? (
        <ImageCropDialog
          file={crop.file}
          aspect={crop.aspect}
          title={crop.target === "avatar" ? "Crop profile photo" : "Crop cover banner"}
          onCancel={() => setCrop(null)}
          onDone={(dataUrl) => {
            if (crop.target === "avatar") setAvatarUrl(dataUrl);
            else setCoverUrl(dataUrl);
            setSaved(false);
            setCrop(null);
          }}
        />
      ) : null}

      {/* Phone and tablet save bar: stays above the keyboard. */}
      <div className="app-sticky-actions">
        {saved ? (
          <span
            role="status"
            className="app-muted mr-auto text-[12.5px] font-medium"
          >
            Saved
          </span>
        ) : serverError ? (
          <span
            role="alert"
            className="mr-auto line-clamp-1 text-[12px] text-[var(--danger)]"
          >
            {serverError}
          </span>
        ) : null}
        <Link href="/profile" className="app-btn-quiet">
          Cancel
        </Link>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || check.status === "taken" || check.status === "checking"}
          className="app-btn"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
