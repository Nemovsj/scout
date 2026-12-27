// Mobile layout audit: screenshots + overflow, tap target, and font-size checks.
// Usage: node tests/e2e/audit.mjs <before|after> [chromium|webkit]
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const LABEL = process.argv[2] || "before";
const BROWSER = process.argv[3] || "chromium";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const AUTH_DIR = path.join(process.cwd(), "tests", ".auth");
const OUT_DIR = path.join(process.cwd(), "tests", "screenshots", LABEL, BROWSER);
const REPORT_DIR = path.join(process.cwd(), "tests", "reports");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(REPORT_DIR, { recursive: true });

const { ids } = JSON.parse(fs.readFileSync(path.join(AUTH_DIR, "ids.json"), "utf8"));

const SCREEN_FILTER = (process.env.SCREEN_FILTER || "").split(",").filter(Boolean);
const VP_FILTER = (process.env.VP_FILTER || "").split(",").filter(Boolean);

const VIEWPORTS_ALL = [
  { name: "360p", width: 360, height: 800, orient: "portrait" },
  { name: "360l", width: 800, height: 360, orient: "landscape" },
  { name: "390p", width: 390, height: 844, orient: "portrait" },
  { name: "390l", width: 844, height: 390, orient: "landscape" },
  { name: "430p", width: 430, height: 932, orient: "portrait" },
  { name: "430l", width: 932, height: 430, orient: "landscape" },
  { name: "768p", width: 768, height: 1024, orient: "portrait" },
  { name: "768l", width: 1024, height: 768, orient: "landscape" },
  { name: "1024p", width: 1024, height: 1366, orient: "portrait" },
  { name: "1024l", width: 1366, height: 1024, orient: "landscape" },
];

const SCREEN_DEFS = [
  // Logged out
  { name: "landing", url: "/", auth: null },
  { name: "login", url: "/login", auth: null },
  { name: "signup", url: "/signup", auth: null },
  { name: "onboarding", url: "/onboarding", auth: "user-c.json" },
  // Signed in
  { name: "dashboard", url: "/dashboard", auth: "user-a.json" },
  { name: "discover", url: "/discover", auth: "user-a.json" },
  { name: "messages", url: "/messages", auth: "user-a.json" },
  { name: "thread", url: `/messages?with=${ids.b}`, auth: "user-a.json" },
  { name: "profile", url: "/profile", auth: "user-a.json" },
  { name: "profile-b", url: `/profile/${ids.b}`, auth: "user-a.json" },
  { name: "profile-edit", url: "/profile/edit", auth: "user-a.json" },
  { name: "settings", url: "/settings", auth: "user-a.json" },
];

const DIALOG_DEFS = [
  {
    name: "composer",
    url: "/dashboard",
    auth: "user-a.json",
    open: async (page) => {
      await page.locator("#composer").click();
      await page.waitForTimeout(250);
    },
  },
  {
    name: "clip-viewer",
    url: "/discover",
    auth: "user-a.json",
    open: async (page) => {
      await page.locator(".explore-tile").first().click();
      await page.waitForTimeout(300);
    },
  },
  {
    name: "people-dialog",
    url: "/discover",
    auth: "user-a.json",
    open: async (page) => {
      await page.getByRole("button", { name: "See all" }).first().click();
      await page.waitForTimeout(300);
    },
  },
  {
    name: "new-message",
    url: "/messages",
    auth: "user-a.json",
    open: async (page) => {
      await page.locator('button[aria-label="New message"]').first().click();
      await page.waitForTimeout(250);
    },
  },
  {
    name: "arrange-profile",
    url: "/profile",
    auth: "user-a.json",
    open: async (page) => {
      await page.getByRole("button", { name: "Arrange" }).click();
      await page.waitForTimeout(250);
    },
  },
  {
    name: "highlight-editor",
    url: "/profile",
    auth: "user-a.json",
    open: async (page) => {
      await page.locator('button[aria-label="New highlight"]').click();
      await page.waitForTimeout(250);
    },
  },
  {
    name: "delete-account",
    url: "/settings",
    auth: "user-a.json",
    open: async (page) => {
      await page.getByRole("button", { name: "Delete account" }).first().click();
      await page.waitForTimeout(250);
    },
  },
];

const METRICS_FN = () => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const overflowPx = Math.max(0, doc.scrollWidth - vw);

  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0")
      return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const text = (el.getAttribute("aria-label") || el.textContent || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 40);
    const cls = (el.getAttribute("class") || "").slice(0, 90);
    return `${tag}${text ? ` "${text}"` : ""} .${cls.replace(/\s+/g, ".")}`;
  };
  const inScrollable = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (
        (cs.overflowX === "auto" || cs.overflowX === "scroll") &&
        p.scrollWidth > p.clientWidth + 1
      )
        return true;
      p = p.parentElement;
    }
    return false;
  };
  const inHidden = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (cs.overflowX === "hidden" || cs.overflowX === "clip") return true;
      p = p.parentElement;
    }
    return false;
  };

  const offenders = [];
  for (const el of document.querySelectorAll("body *")) {
    if (!visible(el)) continue;
    if (inScrollable(el) || inHidden(el)) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" && r.width >= vw - 1) continue;
    if (r.right > vw + 1) {
      offenders.push({
        el: describe(el),
        right: Math.round(r.right),
        width: Math.round(r.width),
      });
    }
  }

  // Tap targets (interactive controls below 44px).
  const smallTargets = [];
  const controls = document.querySelectorAll(
    'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="tab"],[role="switch"],[role="radio"],[role="combobox"]',
  );
  for (const el of controls) {
    if (!visible(el)) continue;
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute("type") || "").toLowerCase();
    // Hidden file inputs are opened by a visible button.
    if (tag === "input" && type === "file") continue;
    // Visually hidden controls are not user targets.
    if ((el.getAttribute("class") || "").includes("sr-only")) continue;
    const r = el.getBoundingClientRect();
    if (r.right < 0 || r.left > vw) continue;
    // Inline text links inside a sentence are exempt from the 44px rule
    // (WCAG 2.5.8); keep them out of the failing count.
    const cs = getComputedStyle(el);
    const inlineLink =
      el.tagName === "A" &&
      cs.display === "inline" &&
      Boolean(el.closest("p, figcaption"));
    if (inlineLink) continue;
    if (Math.min(r.width, r.height) < 44) {
      smallTargets.push({
        el: describe(el),
        w: Math.round(r.width),
        h: Math.round(r.height),
        inlineLink,
      });
    }
  }

  // Inputs whose font-size is below 16px (iOS zooms the page on focus).
  const smallInputs = [];
  for (const el of document.querySelectorAll("input,select,textarea")) {
    if (!visible(el)) continue;
    const type = (el.getAttribute("type") || "").toLowerCase();
    if (["hidden", "file", "range", "checkbox", "radio"].includes(type)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 16) {
      smallInputs.push({
        el: describe(el),
        fontSize: fs,
      });
    }
  }

  const bottomNav = Boolean(
    document.querySelector('nav[aria-label="Primary mobile"]'),
  );
  return {
    overflowPx,
    offenders: offenders.slice(0, 8),
    offenderCount: offenders.length,
    smallTargets: smallTargets.slice(0, 12),
    smallTargetCount: smallTargets.length,
    smallInputs: smallInputs.slice(0, 8),
    smallInputCount: smallInputs.length,
    bottomNav,
  };
};

async function main() {
  const browser =
    BROWSER === "webkit"
      ? await webkit.launch()
      : await chromium.launch({ channel: "chrome" });
  const report = {
    label: LABEL,
    browser: BROWSER,
    generatedAt: new Date().toISOString(),
    screens: {},
  };

  const VIEWPORTS = VIEWPORTS_ALL.filter(
    (v) => VP_FILTER.length === 0 || VP_FILTER.includes(v.name),
  );
  const all = [
    ...SCREEN_DEFS.map((s) => ({ ...s, kind: "page" })),
    ...DIALOG_DEFS.map((s) => ({ ...s, kind: "dialog" })),
  ].filter((s) => SCREEN_FILTER.length === 0 || SCREEN_FILTER.includes(s.name));

  for (const viewport of VIEWPORTS) {
    const isPhone = viewport.width < 768;
    for (const screen of all) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: screen.auth ? path.join(AUTH_DIR, screen.auth) : undefined,
        deviceScaleFactor: 1,
        isMobile: BROWSER === "chromium" ? isPhone : false,
        hasTouch: isPhone,
      });
      const page = await context.newPage();
      const key = `${screen.name}@${viewport.name}`;
      try {
        await page.goto(BASE + screen.url, {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
        await page
          .waitForLoadState("networkidle", { timeout: 4000 })
          .catch(() => {});
        if (screen.open) await screen.open(page);
        await page.addStyleTag({
          content:
            "nextjs-portal{display:none !important}*,*::before,*::after{animation-play-state:paused !important}",
        });
        await page.waitForTimeout(250);
        if (screen.kind === "dialog") {
          // Freeze ambient CSS animations for a clean screenshot.
          await page.addStyleTag({
            content: "*,*::before,*::after{animation-play-state:paused !important}",
          });
        }
        const metrics = await page.evaluate(METRICS_FN);
        await page.screenshot({
          path: path.join(OUT_DIR, `${screen.name}__${viewport.name}.png`),
        });
        report.screens[key] = {
          kind: screen.kind,
          width: viewport.width,
          height: viewport.height,
          orient: viewport.orient,
          isPhone,
          ...metrics,
        };
      } catch (error) {
        report.screens[key] = {
          kind: screen.kind,
          width: viewport.width,
          height: viewport.height,
          orient: viewport.orient,
          isPhone,
          error: String(error).slice(0, 200),
        };
      }
      await context.close();
    }
    console.log(`done ${viewport.name}`);
  }

  await browser.close();
  fs.writeFileSync(
    path.join(REPORT_DIR, `audit-${LABEL}-${BROWSER}.json`),
    JSON.stringify(report, null, 2),
  );

  // Summary
  const entries = Object.entries(report.screens);
  const errors = entries.filter(([, v]) => v.error);
  const overflow = entries.filter(
    ([, v]) => !v.error && v.isPhone && v.overflowPx > 1,
  );
  const small = entries.filter(
    ([, v]) => !v.error && v.isPhone && v.smallTargetCount > 0,
  );
  const inputs = entries.filter(
    ([, v]) => !v.error && v.isPhone && v.smallInputCount > 0,
  );
  console.log(
    JSON.stringify(
      {
        label: LABEL,
        browser: BROWSER,
        total: entries.length,
        errors: errors.map(([k, v]) => `${k}: ${v.error}`),
        overflowScreens: overflow.map(([k, v]) => `${k} (+${v.overflowPx}px)`),
        smallTargetScreens: small.length,
        smallInputScreens: inputs.length,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
