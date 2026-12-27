import type { AccountRole } from "@/lib/auth";
import { SPORTS } from "@/lib/sports";

export const ROLES: { value: AccountRole; label: string; blurb: string }[] = [
  { value: "player", label: "Player", blurb: "Build a profile and get seen." },
  {
    value: "coach",
    label: "Coach",
    blurb: "Find talent and run your program.",
  },
  {
    value: "trainer",
    label: "Personal trainer",
    blurb: "Take on clients that fit your focus.",
  },
  {
    value: "scout",
    label: "Scout",
    blurb: "Search verified athletes and film.",
  },
];

export const ROLE_VALUES = ROLES.map((role) => role.value);

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

/** Returns the canonical sport name from the list, or null when it is unknown. */
export function canonicalSport(value: unknown) {
  const name = normalizeText(value);
  if (!name) return null;

  const lower = name.toLowerCase();
  return SPORTS.find((sport) => sport.toLowerCase() === lower) ?? null;
}

export type FieldErrors = Record<string, string>;

export type SignupInput = { email: string; password: string };

export function validateSignup(body: unknown): {
  values?: SignupInput;
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const email = normalizeEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";
  const errors: FieldErrors = {};

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.email = "Enter a valid email address.";
  }

  if (password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (password.length > 200) {
    errors.password = "That password is too long.";
  }

  if (Object.keys(errors).length > 0) return { errors };

  return { values: { email, password }, errors };
}

export type ProfileInput = {
  name: string;
  age: number;
  school: string;
  sport: string;
  role: AccountRole;
};

export function validateProfile(body: unknown): {
  values?: ProfileInput;
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const name = normalizeText(input.name);
  if (name.length < 2 || name.length > 60) {
    errors.name = "Enter your name (2–60 characters).";
  }

  const age = Number(input.age);
  if (!Number.isInteger(age) || age < 13 || age > 100) {
    errors.age = "Enter an age between 13 and 100.";
  }

  const school = normalizeText(input.school);
  if (school.length < 2 || school.length > 120) {
    errors.school = "Enter your school or organization (2–120 characters).";
  }

  const sport = canonicalSport(input.sport);
  if (!sport) {
    errors.sport = "Pick a sport from the list.";
  }

  const role = input.role;
  if (typeof role !== "string" || !ROLE_VALUES.includes(role as AccountRole)) {
    errors.role = "Choose your role.";
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    values: {
      name,
      age,
      school,
      sport: sport as string,
      role: role as AccountRole,
    },
    errors,
  };
}

/* ------------------------------------------------------------------ */
/* Social content                                                      */
/* ------------------------------------------------------------------ */

const IMAGE_DATA_PATTERN = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i;
const MAX_IMAGE_LENGTH = 2_000_000;

/** Accepts a small inline image (data URL) or a remote image URL. */
export function normalizeImage(value: unknown): {
  image: string | null;
  error?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { image: null };
  }

  if (typeof value !== "string") {
    return { image: null, error: "Attach a valid image." };
  }

  const image = value.trim();

  if (image.length > MAX_IMAGE_LENGTH) {
    return { image: null, error: "That image is too large. Use one under 1.5 MB." };
  }

  if (IMAGE_DATA_PATTERN.test(image) || /^https?:\/\/\S+$/i.test(image)) {
    return { image };
  }

  return { image: null, error: "Attach an image file or a valid image URL." };
}

const VIDEO_DATA_PATTERN =
  /^data:video\/(mp4|quicktime|webm|x-m4v);base64,[a-z0-9+/=\s]+$/i;
const MAX_VIDEO_LENGTH = 30_000_000;

/** Accepts a short inline video (data URL, including MOV) or a remote URL. */
export function normalizeVideo(value: unknown): {
  video: string | null;
  error?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { video: null };
  }

  if (typeof value !== "string") {
    return { video: null, error: "Attach a valid video." };
  }

  const video = value.trim();

  if (video.length > MAX_VIDEO_LENGTH) {
    return { video: null, error: "That video is too large. Use one under 20 MB." };
  }

  if (VIDEO_DATA_PATTERN.test(video) || /^https?:\/\/\S+$/i.test(video)) {
    return { video };
  }

  return { video: null, error: "Attach an MP4, MOV, or WebM video." };
}

export type PostInput = {
  body: string;
  image: string | null;
  video: string | null;
};

export function validatePost(body: unknown): {
  values?: PostInput;
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const errors: FieldErrors = {};
  const text = typeof input.body === "string" ? input.body.trim() : "";
  const { image, error } = normalizeImage(input.image);
  const { video, error: videoError } = normalizeVideo(input.video);

  if (error) errors.image = error;
  if (videoError) errors.video = videoError;
  if (image && video) errors.video = "Attach one photo or one video, not both.";
  if (text.length === 0 && !image && !video) {
    errors.body = "Write something or add a photo or video.";
  }
  if (text.length > 2200) {
    errors.body = "Keep it under 2,200 characters.";
  }

  if (Object.keys(errors).length > 0) return { errors };

  return { values: { body: text, image, video }, errors };
}

const COMMENT_IMAGE_DATA_PATTERN =
  /^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i;
const GIF_PATTERN = /(data:image\/gif)|(\.gif($|[?#]))/i;

/**
 * Comments allow photos, not GIFs. Anything GIF-shaped is refused with a
 * clear message; ordinary photos must be a small png/jpeg/webp or https URL.
 */
export function normalizeCommentImage(value: unknown): {
  image: string | null;
  error?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { image: null };
  }

  if (typeof value !== "string") {
    return { image: null, error: "Attach a valid image." };
  }

  const image = value.trim();

  if (GIF_PATTERN.test(image)) {
    return { image: null, error: "GIFs are not allowed. Add a photo instead." };
  }

  if (image.length > MAX_IMAGE_LENGTH) {
    return { image: null, error: "That image is too large. Use one under 1.5 MB." };
  }

  if (COMMENT_IMAGE_DATA_PATTERN.test(image) || /^https?:\/\/\S+$/i.test(image)) {
    return { image };
  }

  return { image: null, error: "Attach a photo (PNG, JPEG, or WebP)." };
}

export type ShortCommentInput = { body: string; image: string | null };

export function validateShortComment(body: unknown): {
  values?: ShortCommentInput;
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const errors: FieldErrors = {};
  const text = typeof input.body === "string" ? input.body.trim() : "";
  const { image, error } = normalizeCommentImage(input.image);

  if (error) errors.image = error;
  if (text.length === 0 && !image) {
    errors.body = "Write a comment or add a photo.";
  }
  if (text.length > 600) {
    errors.body = "Keep comments under 600 characters.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { values: { body: text, image }, errors };
}

export type StoryInput = { caption: string; theme: string; image: string | null };

export function validateStory(
  body: unknown,
  themes: readonly string[],
): {
  values?: StoryInput;
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const errors: FieldErrors = {};
  const caption = typeof input.caption === "string" ? input.caption.trim() : "";
  const theme = typeof input.theme === "string" ? input.theme : "";
  const { image, error } = normalizeImage(input.image);

  if (error) errors.image = error;
  if (caption.length === 0 && !image) {
    errors.caption = "Add a caption or a photo.";
  }
  if (caption.length > 300) {
    errors.caption = "Keep stories under 300 characters.";
  }
  if (!themes.includes(theme)) {
    errors.theme = "Pick a background.";
  }

  if (Object.keys(errors).length > 0) return { errors };

  return { values: { caption, theme, image }, errors };
}

export function validateMessage(body: unknown): {
  values?: { body: string };
  errors: FieldErrors;
} {
  const input = (body ?? {}) as Record<string, unknown>;
  const text = typeof input.body === "string" ? input.body.trim() : "";
  const errors: FieldErrors = {};

  if (text.length === 0) errors.body = "Write a message first.";
  else if (text.length > 1000) errors.body = "Keep messages under 1,000 characters.";

  if (Object.keys(errors).length > 0) return { errors };
  return { values: { body: text }, errors };
}

/* ------------------------------------------------------------------ */
/* Profile customization                                               */
/* ------------------------------------------------------------------ */

export const BIO_MAX = 150;
export const LINKS_MAX = 5;
export const SPORTS_MAX = 10;
export const STATS_MAX = 8;
export const PIN_MAX = 3;
export const HIGHLIGHTS_MAX = 12;
export const PROFILE_IMAGE_MAX = 1_500_000;

/** Character count by code point, so one emoji counts as one character. */
export function charCount(value: string) {
  return Array.from(value).length;
}

/** Bio keeps line breaks and emoji; only outer whitespace is trimmed. */
export function normalizeBio(value: unknown) {
  return typeof value === "string"
    ? value.replace(/\r\n?/g, "\n").trim()
    : "";
}

const UPLOAD_PATTERN = /^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i;

/**
 * Profile photos, covers and highlight covers must be uploaded files, never
 * remote links. The browser re-encodes them first to drop EXIF/GPS data.
 */
export function normalizeUploadImage(value: unknown): {
  image: string | null;
  error?: string;
} {
  if (value === undefined || value === null || value === "") {
    return { image: null };
  }

  if (typeof value !== "string") {
    return { image: null, error: "Choose an image file." };
  }

  const image = value.trim();

  if (!UPLOAD_PATTERN.test(image)) {
    return { image: null, error: "Upload a PNG, JPEG, or WebP image." };
  }

  if (image.length > PROFILE_IMAGE_MAX) {
    return { image: null, error: "That image is too large. Use one under 1.1 MB." };
  }

  return { image };
}

/** Returns a canonical http(s) link or an error string. */
export function normalizeLinkUrl(value: unknown): { url?: string; error?: string } {
  if (typeof value !== "string") return { error: "Enter a link." };
  let raw = value.trim();
  if (!raw) return { error: "Enter a link." };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  if (raw.length > 400) return { error: "That link is too long." };

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { error: "Enter a valid link." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "Only http and https links are allowed." };
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    return { error: "Enter a valid link with a domain name." };
  }

  return { url: parsed.toString() };
}

export type LinkInput = { label: string; url: string };

export function normalizeProfileLinks(value: unknown): {
  links?: LinkInput[];
  error?: string;
} {
  if (value === undefined || value === null) return { links: [] };
  if (!Array.isArray(value)) return { error: "Links must be a list." };
  if (value.length > LINKS_MAX) {
    return { error: `Add up to ${LINKS_MAX} links.` };
  }

  const links: LinkInput[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    if (!item || typeof item !== "object") {
      return { error: "Each link needs a URL." };
    }
    const entry = item as Record<string, unknown>;
    const { url, error } = normalizeLinkUrl(entry.url);
    if (error || !url) return { error: error ?? "Enter a valid link." };
    if (seen.has(url)) continue;
    seen.add(url);
    const label =
      normalizeText(entry.label).slice(0, 40) ||
      new URL(url).hostname.replace(/^www\./, "");
    links.push({ label, url });
  }

  return { links };
}

export function normalizeSportsList(value: unknown): {
  sports?: string[];
  error?: string;
} {
  const raw =
    value === undefined || value === null
      ? []
      : Array.isArray(value)
        ? value
        : [value];

  if (raw.length === 0) return { error: "Pick at least one sport." };
  if (raw.length > SPORTS_MAX) {
    return { error: `Pick up to ${SPORTS_MAX} sports.` };
  }

  const sports: string[] = [];
  for (const item of raw) {
    const sport = canonicalSport(item);
    if (!sport) return { error: "Pick sports from the list." };
    if (!sports.includes(sport)) sports.push(sport);
  }

  return { sports };
}

export function normalizeCity(value: unknown): { city?: string | null; error?: string } {
  if (value === undefined || value === null || value === "") return { city: null };
  if (typeof value !== "string") return { error: "Enter a city." };
  const city = normalizeText(value);
  if (!city) return { city: null };
  if (city.length > 80) return { error: "Keep the city under 80 characters." };
  if (/[,\n\r]/.test(city)) return { error: "Enter a city only, not a full address." };
  if (!/^[\p{L}0-9 .'-]+$/u.test(city)) {
    return { error: "Enter a city only, not a full address." };
  }
  return { city };
}

