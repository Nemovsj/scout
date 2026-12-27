"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SportPicker } from "@/components/SportPicker";
import { ROLES } from "@/lib/validation";
import type { AccountRole } from "@/lib/auth";
import { SPORTS } from "@/lib/sports";

type Draft = {
  name: string;
  age: string;
  school: string;
  sport: string;
  role: AccountRole | "";
};

const STEPS = ["About you", "Your sport", "Your role"] as const;
const LABEL = "app-muted block text-[10px] uppercase tracking-[0.14em]";
const ERROR = "mt-1.5 text-[11px] text-[var(--danger)]";

export function OnboardingFlow({
  initial,
  redirectTo,
  submitLabel,
}: {
  initial?: {
    name?: string | null;
    age: number;
    school: string;
    sport: string;
    role: string;
  } | null;
  /** Where to go after saving. Defaults to the server's suggested route. */
  redirectTo?: string;
  submitLabel?: string;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Draft>({
    name: initial?.name ?? "",
    age: initial ? String(initial.age) : "",
    school: initial?.school ?? "",
    sport: initial?.sport ?? "",
    role: (initial?.role as AccountRole | undefined) ?? "",
  });

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setServerError(null);
  }

  function validateStep(index: number) {
    const next: Record<string, string> = {};

    if (index === 0) {
      const name = draft.name.trim();
      if (name.length < 2 || name.length > 60) {
        next.name = "Enter your name (2–60 characters).";
      }
      const age = Number(draft.age);
      if (!Number.isInteger(age) || age < 13 || age > 100) {
        next.age = "Enter an age between 13 and 100.";
      }
      const school = draft.school.trim();
      if (school.length < 2 || school.length > 120) {
        next.school = "Enter your school or organization.";
      }
    }

    if (index === 1) {
      const sport = draft.sport.trim().toLowerCase();
      if (!SPORTS.some((value) => value.toLowerCase() === sport)) {
        next.sport = "Pick a sport from the list.";
      }
    }

    if (index === 2 && !draft.role) {
      next.role = "Choose the role that fits you best.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function goBack() {
    setServerError(null);
    setErrors({});
    setStep((current) => Math.max(current - 1, 0));
  }

  async function submit() {
    if (!validateStep(2) || saving) return;

    setSaving(true);
    setServerError(null);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          age: Number(draft.age),
          school: draft.school.trim(),
          sport: draft.sport,
          role: draft.role,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fields?: Record<string, string>;
        next?: string;
      };

      if (!response.ok) {
        setServerError(data.error ?? "Could not save your profile.");
        if (data.fields) {
          setErrors(data.fields);
          const firstStep = ["name", "age", "school"].some(
            (key) => key in data.fields!,
          )
            ? 0
            : "sport" in data.fields!
              ? 1
              : 2;
          setStep(firstStep);
        }
        return;
      }

      router.replace(redirectTo ?? data.next ?? "/dashboard");
      router.refresh();
    } catch {
      setServerError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 border-b app-rule pb-3">
        <p className="app-eyebrow">
          Step {step + 1} of {STEPS.length}
          <span className="app-ink ml-2 normal-case tracking-normal">
            {STEPS[step]}
          </span>
        </p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {STEPS.map((label, index) => (
            <span
              key={label}
              className={`h-px w-7 transition-colors duration-300 ${
                index <= step ? "bg-[var(--accent)]" : "bg-[var(--rule)]"
              }`}
            />
          ))}
        </div>
      </div>

      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (step === STEPS.length - 1) void submit();
          else goNext();
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 ? (
              <div className="grid gap-6">
                <div>
                  <label htmlFor="onboarding-name" className={LABEL}>
                    Name
                  </label>
                  <input
                    id="onboarding-name"
                    value={draft.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder="Alex Rivera"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "onboarding-name-error" : undefined}
                    className="app-field mt-1"
                  />
                  {errors.name ? (
                    <p id="onboarding-name-error" className={ERROR}>
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-6 sm:grid-cols-[110px_1fr]">
                  <div>
                    <label htmlFor="onboarding-age" className={LABEL}>
                      Age
                    </label>
                    <input
                      id="onboarding-age"
                      type="number"
                      inputMode="numeric"
                      min={13}
                      max={100}
                      value={draft.age}
                      onChange={(event) => update("age", event.target.value)}
                      placeholder="17"
                      aria-invalid={Boolean(errors.age)}
                      aria-describedby={errors.age ? "onboarding-age-error" : undefined}
                      className="app-field mt-1"
                    />
                    {errors.age ? (
                      <p id="onboarding-age-error" className={ERROR}>
                        {errors.age}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="onboarding-school" className={LABEL}>
                      School or organization
                    </label>
                    <input
                      id="onboarding-school"
                      value={draft.school}
                      onChange={(event) => update("school", event.target.value)}
                      placeholder="Northgate High School"
                      autoComplete="organization"
                      aria-invalid={Boolean(errors.school)}
                      aria-describedby={errors.school ? "onboarding-school-error" : undefined}
                      className="app-field mt-1"
                    />
                    {errors.school ? (
                      <p id="onboarding-school-error" className={ERROR}>
                        {errors.school}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <label htmlFor="onboarding-sport" className={LABEL}>
                  Which sport?
                </label>
                <div className="mt-2">
                  <SportPicker
                    value={draft.sport}
                    onChange={(sport) => update("sport", sport)}
                    error={errors.sport}
                  />
                </div>
                <p className="app-faint mt-4 text-[10.5px] leading-5">
                  Search and press Enter to select. {SPORTS.length} sports
                  covered.
                </p>
              </div>
            ) : null}

            {step === 2 ? (
              <fieldset aria-describedby={errors.role ? "onboarding-role-error" : undefined}>
                <legend className={LABEL}>What best describes you?</legend>
                <div className="mt-2">
                  {ROLES.map((role) => {
                    const selected = draft.role === role.value;
                    return (
                      <label key={role.value} className="block cursor-pointer">
                        <input
                          type="radio"
                          name="role"
                          value={role.value}
                          checked={selected}
                          onChange={() => update("role", role.value)}
                          className="peer sr-only"
                        />
                        <span className="flex items-start gap-3 border-b app-rule py-3.5 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)]">
                          <span
                            aria-hidden="true"
                            className={`mt-1 grid size-3.5 shrink-0 place-items-center rounded-full border transition-colors ${
                              selected
                                ? "border-[var(--accent)]"
                                : "border-[var(--rule)]"
                            }`}
                          >
                            {selected ? (
                              <span className="size-1.5 rounded-full bg-[var(--accent)]" />
                            ) : null}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block text-[12.5px] transition-colors ${
                                selected
                                  ? "app-ink font-medium"
                                  : "app-soft"
                              }`}
                            >
                              {role.label}
                            </span>
                            <span className="app-faint mt-0.5 block text-[11px] leading-5">
                              {role.blurb}
                            </span>
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.role ? (
                  <p id="onboarding-role-error" className={ERROR}>
                    {errors.role}
                  </p>
                ) : null}
              </fieldset>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0 || saving}
            className="app-btn-quiet h-8 gap-1.5 px-3.5 text-[11.5px]"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Back
          </button>

          <button
            type="submit"
            disabled={saving}
            className="app-btn h-8 px-4 text-[11.5px]"
          >
            {step === STEPS.length - 1
              ? saving
                ? "Saving…"
                : (submitLabel ?? "Create profile")
              : "Continue"}
            {step === STEPS.length - 1 ? null : (
              <ArrowRight size={13} aria-hidden="true" className="ml-1" />
            )}
          </button>
        </div>

        {serverError ? (
          <p role="alert" className={`mt-4 text-[11px] text-[var(--danger)]`}>
            {serverError}
          </p>
        ) : null}
      </form>
    </div>
  );
}
