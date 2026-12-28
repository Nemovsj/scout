#!/usr/bin/env node
/**
 * Draws the PWA icons in public/icons from the Scout flower mark.
 * Run: node scripts/generate-pwa-icons.mjs
 *
 * Uses the Playwright Chromium that the tests already install (no new deps).
 * The mark is the same one as app/icon.svg and components/Logo.tsx, on a cream
 * background. It sits inside the central 80% circle Android uses for maskable
 * icons, so one design works for every size.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "icons");
mkdirSync(OUT, { recursive: true });

const PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const petals = PETAL_ANGLES.map(
  (angle, index) =>
    `<ellipse cx="32" cy="19" rx="5.2" ry="10.5" transform="rotate(${angle} 32 32)" fill="#050505" fill-opacity="${index % 2 === 1 ? 0.55 : 1}"/>`,
).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
  <rect width="64" height="64" fill="#f5f1e8"/>
  <g>${petals}<circle cx="32" cy="32" r="3" fill="#050505"/></g>
</svg>`;

const ICONS = [
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  { file: "icon-maskable-512.png", size: 512 },
  { file: "apple-touch-icon.png", size: 180 },
];

const browser = await chromium.launch();
for (const { file, size } of ICONS) {
  const context = await browser.newContext({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.setContent(
    `<!doctype html><html><body style="margin:0;overflow:hidden">${svg}</body></html>`,
  );
  await page.screenshot({
    path: path.join(OUT, file),
    clip: { x: 0, y: 0, width: size, height: size },
    type: "png",
  });
  await context.close();
  console.log(`wrote public/icons/${file} (${size}x${size})`);
}
await browser.close();
