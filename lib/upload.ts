"use client";

import { stripImageMetadata } from "@/lib/image";

/**
 * Client upload helpers shared by posts, stories, comments, highlights, and
 * profile photos. They accept phone camera formats (HEIC/HEIF photos and MOV
 * videos) and report progress so the UI can show it and offer a retry.
 */

export const MAX_PHOTO_INPUT_BYTES = 25_000_000;
export const MAX_VIDEO_BYTES = 20_000_000;
/** Data URL length the server accepts (see lib/validation.ts). */
const MAX_DATA_URL_LENGTH = 1_900_000;
const MAX_VIDEO_DATA_URL_LENGTH = 29_000_000;

function lowerName(file: File) {
  return (file.name || "").toLowerCase();
}

export function isHeicFile(file: File) {
  const type = (file.type || "").toLowerCase();
  return (
    type === "image/heic" ||
    type === "image/heif" ||
    /\.(heic|heif)$/.test(lowerName(file))
  );
}

export function isGifFile(file: File) {
  return (
    (file.type || "").toLowerCase() === "image/gif" ||
    /\.gif$/.test(lowerName(file))
  );
}

export function isImageFile(file: File) {
  const type = (file.type || "").toLowerCase();
  return (
    type.startsWith("image/") ||
    isHeicFile(file) ||
    /\.(jpe?g|png|webp|avif|gif|bmp)$/.test(lowerName(file))
  );
}

export function isVideoFile(file: File) {
  const type = (file.type || "").toLowerCase();
  return (
    type.startsWith("video/") ||
    /\.(mov|mp4|m4v|webm|hevc)$/.test(lowerName(file))
  );
}

export const PHOTO_ACCEPT =
  "image/*,image/heic,image/heif,.heic,.heif,.jpg,.jpeg,.png,.webp";
export const VIDEO_ACCEPT =
  "video/*,video/mp4,video/quicktime,video/webm,.mov,.mp4,.m4v,.webm";

export type PreparedImage = { dataUrl?: string; error?: string };

/**
 * Re-encodes a photo in the browser: downscales large camera photos, converts
 * HEIC when the browser can decode it, and strips EXIF/GPS. Returns an error
 * string instead of a half-processed image on failure.
 */
export async function prepareImageUpload(
  file: File,
  options: { allowGif?: boolean } = {},
): Promise<PreparedImage> {
  if (!isImageFile(file)) {
    return { error: "Choose a photo file." };
  }
  if (isGifFile(file) && !options.allowGif) {
    return { error: "GIFs are not allowed. Add a photo instead." };
  }
  if (file.size > MAX_PHOTO_INPUT_BYTES) {
    return { error: "That photo is too large. Use one under 25 MB." };
  }

  const dataUrl = await stripImageMetadata(file);
  if (!dataUrl) {
    return {
      error: isHeicFile(file)
        ? "Could not read that HEIC photo. Try saving it as JPEG, or pick it from Photos in Safari."
        : "Could not read that photo. Try a different one.",
    };
  }
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    return { error: "That photo is still too large after resizing. Try another photo." };
  }
  return { dataUrl };
}

export function validateVideoFile(file: File): string | null {
  if (!isVideoFile(file)) {
    return "Choose a video file (MP4, MOV, or WebM).";
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return "That video is too large. Use one under 20 MB.";
  }
  return null;
}

/** Reads a file into a data URL and reports progress (0–100). */
export function readFileDataUrl(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onProgress?.(100);
        resolve(reader.result);
      } else {
        reject(new Error("read failed"));
      }
    };
    reader.readAsDataURL(file);
  });
}

export async function prepareVideoUpload(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ dataUrl?: string; error?: string }> {
  const problem = validateVideoFile(file);
  if (problem) return { error: problem };
  try {
    const dataUrl = await readFileDataUrl(file, onProgress);
    if (dataUrl.length > MAX_VIDEO_DATA_URL_LENGTH) {
      return { error: "That video is too large. Use one under 20 MB." };
    }
    return { dataUrl };
  } catch {
    return { error: "Could not read that video. Try a different one." };
  }
}

export type JsonPostResult = {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
};

/**
 * Sends JSON with upload progress (fetch cannot report upload progress).
 * Rejects on network failure so callers can show a retry action.
 */
export function postJsonWithProgress(
  url: string,
  payload: unknown,
  onProgress?: (percent: number) => void,
): Promise<JsonPostResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new Error("network"));
    xhr.onabort = () => reject(new Error("aborted"));
    xhr.onload = () => {
      onProgress?.(100);
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data });
    };
    xhr.send(JSON.stringify(payload));
  });
}
