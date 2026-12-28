import {
  test,
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import path from "node:path";
import { readFileSync } from "node:fs";

const BASE = "http://localhost:3000";
const PASSWORD = "ScoutTest123!";
const FIX = path.join(process.cwd(), "tests", "fixtures");

function uniq(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

type NewUser = {
  name: string;
  age?: number;
  school?: string;
  sport?: string;
  role?: "player" | "coach" | "trainer" | "recruiter";
  prefix?: string;
};

function profilePayload(opts: NewUser) {
  return {
    name: opts.name,
    age: opts.age ?? 25,
    school: opts.school ?? "Test Academy",
    sport: opts.sport ?? "Basketball",
    role: opts.role ?? "player",
  };
}

/** Creates a complete account through a separate API context (not the browser). */
async function createUserViaApi(api: APIRequestContext, opts: NewUser) {
  const email = `${uniq(opts.prefix ?? "e2e")}@example.com`;
  const signup = await api.post("/api/auth/signup", {
    data: { email, password: PASSWORD },
  });
  expect(signup.ok(), await signup.text()).toBeTruthy();
  const { user } = (await signup.json()) as { user: { id: string } };
  const profile = await api.post("/api/profile", { data: profilePayload(opts) });
  expect(profile.ok(), await profile.text()).toBeTruthy();
  return { id: user.id, email, name: opts.name };
}

/** Creates a complete account inside the browser context (already logged in). */
async function setupUserInBrowser(page: Page, opts: NewUser) {
  const email = `${uniq(opts.prefix ?? "e2e")}@example.com`;
  const signup = await page.request.post("/api/auth/signup", {
    data: { email, password: PASSWORD },
  });
  expect(signup.ok(), await signup.text()).toBeTruthy();
  const { user } = (await signup.json()) as { user: { id: string } };
  const profile = await page.request.post("/api/profile", {
    data: profilePayload(opts),
  });
  expect(profile.ok(), await profile.text()).toBeTruthy();
  return { id: user.id, email, name: opts.name };
}

const bottomNav = (page: Page) =>
  page.locator('nav[aria-label="Primary mobile"]');

test.describe("phone flows", () => {
  test("sign up and onboarding reach the dashboard", async ({ page }) => {
    const email = `${uniq("signup")}@example.com`;

    await page.goto("/signup");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    await page.fill("#onboarding-name", "Mobile Signup");
    await page.fill("#onboarding-age", "22");
    await page.fill("#onboarding-school", "Mobile High");
    await page.getByRole("button", { name: "Continue" }).click();

    await page.fill("#onboarding-sport", "Basketball");
    await page
      .locator("#sport-options")
      .getByRole("button", { name: "Basketball", exact: true })
      .click();
    await page.getByRole("button", { name: "Continue" }).click();

    await page.locator('label:has(input[value="player"])').click();
    // Let the step transition finish before the final tap.
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "Create profile" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: "Your circle" })).toBeVisible();
    await expect(bottomNav(page)).toBeVisible();
    for (const label of ["Home", "Explore", "New post", "Messages", "Profile"]) {
      await expect(bottomNav(page).getByRole("link", { name: label })).toBeVisible();
    }
  });

  test("login reaches the dashboard", async ({ page }) => {
    const api = await playwrightRequest.newContext({ baseURL: BASE });
    const user = await createUserViaApi(api, { name: "Login Tester", prefix: "login" });
    await api.dispose();

    await page.goto("/login");
    await page.fill("#auth-email", user.email);
    await page.fill("#auth-password", PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: "Your circle" })).toBeVisible();
  });

  test("posting a text post with photo and video works", async ({ page }) => {
    await setupUserInBrowser(page, { name: "Post Tester", prefix: "post" });
    await page.goto("/dashboard");
    await bottomNav(page).getByRole("link", { name: "New post" }).click();

    const sheet = page.locator(".app-composer-sheet");
    await expect(sheet).toBeVisible();
    const vp = page.viewportSize()!;
    const sheetBox = await sheet.boundingBox();
    expect(sheetBox!.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(sheetBox!.height).toBeGreaterThanOrEqual(vp.height - 1);

    // Photo post: large 2400px image is resized before upload.
    const text = uniq("photo post");
    await page.fill("#composer-text", text);
    await page
      .locator('input[aria-label="Add photo"]')
      .setInputFiles(path.join(FIX, "big-photo.jpg"));
    const preview = sheet.locator('img[alt="Attached preview"]');
    await expect(preview).toBeVisible();
    expect(
      await preview.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeLessThanOrEqual(1600);

    // Slow the first request down so the progress state can be seen.
    let slowNextPost = true;
    await page.route("**/api/posts", async (route) => {
      if (slowNextPost) {
        slowNextPost = false;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
      await route.continue().catch(() => {});
    });
    await sheet.getByRole("button", { name: "Post", exact: true }).click();
    await expect(sheet.getByRole("progressbar")).toBeVisible();
    await expect(page.getByText(text)).toBeVisible({ timeout: 15_000 });

    // Video post: plays inline and muted by default.
    await bottomNav(page).getByRole("link", { name: "New post" }).click();
    await expect(sheet).toBeVisible();
    const videoText = uniq("video post");
    await page.fill("#composer-text", videoText);
    await page
      .locator('input[aria-label="Add video"]')
      .setInputFiles(path.join(FIX, "video-chromium.mp4"));
    await expect(sheet.locator("video")).toBeVisible();
    await sheet.getByRole("button", { name: "Post", exact: true }).click();

    const article = page.locator("article", { hasText: videoText }).first();
    await expect(article).toBeVisible({ timeout: 15_000 });
    const video = article.locator("video");
    await expect(video).toBeVisible();
    expect(
      await video.evaluate((el: HTMLVideoElement) => ({
        muted: el.muted,
        inline: el.playsInline,
      })),
    ).toEqual({ muted: true, inline: true });

    // The server also accepts an iPhone .mov upload (QuickTime data URL).
    const mov = await page.request.post("/api/posts", {
      data: {
        body: uniq("mov post"),
        video: `data:video/quicktime;base64,${readFileSync(
          path.join(FIX, "video.mov"),
        ).toString("base64")}`,
      },
    });
    expect(mov.status(), await mov.text()).toBe(201);
  });

  test("follow and unfollow on another profile works", async ({ page }) => {
    await setupUserInBrowser(page, { name: "Follow Tester", prefix: "follow" });
    const api = await playwrightRequest.newContext({ baseURL: BASE });
    const other = await createUserViaApi(api, {
      name: "Follow Target",
      prefix: "target",
      role: "coach",
      age: 35,
    });
    await api.dispose();

    await page.goto(`/profile/${other.id}`);
    const follow = page.getByRole("button", { name: "Follow", exact: true }).first();
    await expect(follow).toHaveAttribute("aria-pressed", "false");
    await follow.click();

    const following = page
      .getByRole("button", { name: "Following", exact: true })
      .first();
    await expect(following).toHaveAttribute("aria-pressed", "true");

    await following.click();
    await expect(follow).toHaveAttribute("aria-pressed", "false");
  });

  test("messages: list first, full-screen chat with back, send, new-message dialog closes on back", async ({
    page,
  }) => {
    const user = await setupUserInBrowser(page, { name: "Msg Tester", prefix: "msg" });
    const otherApi = await playwrightRequest.newContext({ baseURL: BASE });
    const other = await createUserViaApi(otherApi, {
      name: "Msg Other",
      prefix: "other",
      role: "coach",
      age: 36,
    });
    const sent = await otherApi.post("/api/messages", {
      data: { to: user.id, body: "Hello from the test coach" },
    });
    expect(sent.ok(), await sent.text()).toBeTruthy();
    await otherApi.dispose();

    await page.goto("/messages");
    await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
    const row = page.getByRole("link", { name: /Msg Other/ }).first();
    await expect(row).toBeVisible();
    await row.click();

    await expect(page).toHaveURL(new RegExp(`with=${other.id}`));
    const pane = page.locator(".messages-thread-pane.is-open");
    await expect(pane).toBeVisible();
    const vp = page.viewportSize()!;
    const paneBox = await pane.boundingBox();
    expect(paneBox!.height).toBeGreaterThanOrEqual(vp.height - 2);
    expect(paneBox!.y).toBeLessThanOrEqual(1);
    await expect(pane.getByText("Hello from the test coach")).toBeVisible();

    const reply = uniq("reply");
    await pane.locator('textarea[aria-label="Message text"]').fill(reply);
    await pane.locator('button[aria-label="Send message"]').click();
    await expect(pane.getByText(reply).first()).toBeVisible({ timeout: 15_000 });

    // Back button returns to the conversation list.
    await pane.locator('a[aria-label="Back to messages"]').click();
    await expect(page).toHaveURL(/\/messages$/);
    await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();

    // The New message dialog is full screen and the browser back button closes it.
    await page.locator('button[aria-label="New message"]').first().click();
    const dialog = page.getByRole("dialog", { name: "New message" });
    await expect(dialog).toBeVisible();
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox!.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(dialogBox!.height).toBeGreaterThanOrEqual(vp.height - 1);
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/messages$/);
  });

  test("edit profile: sticky save bar, full-screen crop, saved data", async ({
    page,
  }) => {
    await setupUserInBrowser(page, { name: "Edit Tester", prefix: "edit" });
    await page.goto("/profile");
    await page.getByRole("link", { name: "Edit profile" }).first().click();
    await expect(page).toHaveURL(/\/profile\/edit/);
    await expect(bottomNav(page)).toHaveCount(0);

    const bio = uniq("bio text");
    await page.fill("#edit-bio", bio);

    // Cover upload opens the full-screen crop dialog.
    await page.locator("#cover-input").setInputFiles(path.join(FIX, "photo.jpg"));
    const crop = page.getByRole("dialog", { name: "Crop cover banner" });
    await expect(crop).toBeVisible();
    const cropBox = await crop.boundingBox();
    expect(cropBox!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 1);
    await crop.getByRole("button", { name: "Use photo" }).click();
    await expect(crop).toHaveCount(0);

    // The save bar stays inside the visible viewport.
    const saveBar = page.locator(".app-sticky-actions");
    await expect(saveBar).toBeVisible();
    const barBox = await saveBar.boundingBox();
    expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(
      page.viewportSize()!.height,
    );
    // Saving also calls router.refresh() to update the header. Wait for that
    // request to finish before leaving: otherwise WebKit cancels the new page
    // load when the refresh syncs the URL back to /profile/edit.
    const refresh = page
      .waitForResponse(
        (res) =>
          res.url().includes("/profile/edit") &&
          res.request().headers()["rsc"] === "1",
        { timeout: 10_000 },
      )
      .catch(() => null);
    await saveBar.getByRole("button", { name: "Save changes" }).click();
    await expect(saveBar.getByText("Saved", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await refresh;

    await page.goto("/profile");
    await expect(page.getByText(bio)).toBeVisible();
  });

  test("settings is reachable from profile, saves changes, delete dialog is full screen", async ({
    page,
  }) => {
    await setupUserInBrowser(page, { name: "Settings Tester", prefix: "settings" });
    await page.goto("/profile");
    const settingsLink = page.getByRole("link", { name: "Settings", exact: true });
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();
    await expect(page).toHaveURL(/\/settings/);
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

    const newName = "Renamed Tester";
    const nameInput = page.locator("#settings-name");
    await nameInput.fill(newName);
    await nameInput.blur();
    await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Privacy: switch to Private and back to Public.
    await page.getByRole("button", { name: "Privacy", exact: true }).click();
    const privateBtn = page.getByRole("button", { name: "Private", exact: true });
    await expect(privateBtn).toBeVisible();
    await privateBtn.click();
    await expect(privateBtn).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Public", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Public", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");

    // Delete account dialog opens full screen and cancels cleanly.
    await page.getByRole("button", { name: "Account", exact: true }).click();
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete account" });
    await expect(dialog).toBeVisible();
    const vp = page.viewportSize()!;
    const box = await dialog.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(vp.width - 1);
    expect(box!.height).toBeGreaterThanOrEqual(vp.height - 1);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);

    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: newName })).toBeVisible();
  });

  test("slow connection shows the loading state", async ({ page, browserName }) => {
    await setupUserInBrowser(page, { name: "Slow Tester", prefix: "slow" });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Your circle" })).toBeVisible();

    // In Chrome, also throttle the network to a slow 3G-like profile.
    if (browserName === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 350,
        downloadThroughput: 80 * 1024,
        uploadThroughput: 60 * 1024,
      });
    }

    // Hold server component payloads and the Profile page chunk for a slow
    // connection. In dev, Next does not prefetch the loading boundary, so the
    // skeleton stays on screen while the Profile chunk is still loading.
    await page.route("**/*", async (route) => {
      const req = route.request();
      const slow =
        req.headers()["rsc"] === "1" ||
        req.url().includes("_rsc=") ||
        /_next\/static\/chunks\/app\/profile\/page/.test(req.url());
      if (slow) {
        await new Promise((resolve) => setTimeout(resolve, 1800));
      }
      await route.continue();
    });

    // Client navigation to Profile shows its loading skeleton first.
    await bottomNav(page).getByRole("link", { name: "Profile" }).click();
    await expect(page.locator(".app-main .app-skeleton").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("link", { name: "Edit profile" }).first()).toBeVisible({
      timeout: 45_000,
    });
  });

  test("offline banner appears and clears", async ({ page, context }) => {
    await setupUserInBrowser(page, { name: "Offline Tester", prefix: "offline" });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Your circle" })).toBeVisible();

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    const offline = page.getByTestId("offline-banner");
    await expect(offline).toBeVisible();
    await expect(offline).toContainText(/offline/i);

    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(offline).toHaveCount(0);
  });

  test("failed post shows an error with retry, and retry succeeds", async ({
    page,
  }) => {
    await setupUserInBrowser(page, { name: "Retry Tester", prefix: "retry" });
    await page.goto("/dashboard");
    await bottomNav(page).getByRole("link", { name: "New post" }).click();
    const sheet = page.locator(".app-composer-sheet");
    await expect(sheet).toBeVisible();

    const text = uniq("retry post");
    await page.fill("#composer-text", text);

    await page.route("**/api/posts", (route) => route.abort());
    await sheet.getByRole("button", { name: "Post", exact: true }).click();
    await expect(sheet.getByRole("alert")).toContainText(
      "Could not reach the server",
    );
    await expect(
      sheet.getByRole("button", { name: "Retry" }).first(),
    ).toBeVisible();

    await page.unroute("**/api/posts");
    await sheet.getByRole("button", { name: "Retry" }).first().click();
    await expect(page.getByText(text)).toBeVisible({ timeout: 15_000 });
  });
});
