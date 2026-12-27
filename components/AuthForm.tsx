"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";

type Mode = "login" | "signup";

const copy = {
  login: {
    title: "Log in",
    submit: "Log in",
    submitting: "Logging in...",
    switchText: "New to Scout?",
    switchLink: "Create an account",
    switchHref: "/signup",
  },
  signup: {
    title: "Create your account",
    submit: "Create account",
    submitting: "Creating account...",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchHref: "/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const text = copy[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    setFieldErrors({});

    if (mode === "signup" && password.length < 8) {
      setFieldErrors({ password: "Use at least 8 characters." });
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fields?: Record<string, string>;
        next?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        if (data.fields) setFieldErrors(data.fields);
        return;
      }

      router.replace(data.next ?? "/onboarding");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
      <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/55">
        {text.title}
      </h2>

      <div className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="auth-email"
            className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/50"
          >
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            placeholder="you@email.com"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
            className="field mt-2 disabled:cursor-not-allowed disabled:opacity-60"
          />
          {fieldErrors.email ? (
            <p
              id="auth-email-error"
              className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-white/70"
            >
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/50"
          >
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "auth-password-error" : undefined
              }
              className="field mt-0 pr-12 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-white/45 transition-colors hover:text-white"
            >
              {showPassword ? (
                <EyeOff size={15} aria-hidden="true" />
              ) : (
                <Eye size={15} aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p
              id="auth-password-error"
              className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-white/70"
            >
              {fieldErrors.password}
            </p>
          ) : null}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary mt-6 h-12 w-full text-[12px] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? text.submitting : text.submit}
      </button>

      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: reduceMotion ? 0 : 0.3 }}
            className="mt-4 font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-white/70"
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <p className="mt-6 border-t border-white/10 pt-5 text-center text-[11.5px] text-white/50">
        {text.switchText}{" "}
        <Link
          href={text.switchHref}
          className="text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
        >
          {text.switchLink}
        </Link>
      </p>
    </form>
  );
}
