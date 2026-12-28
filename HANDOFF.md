# HANDOFF.md — Scout

_Last updated: 2026-12-28_

## Where we are

- The real app is under `app/` and `components/` (not `components/product/`). It works end to end on SQLite: accounts, onboarding, feed, stories, posts with photo/video, comments, follow, explore people and clips, messages, profile edit, settings, blocks, reports, delete account.
- **Git repo exists now** (`main`, started 2026-12-27), on GitHub as a **public** repo: https://github.com/Nemovsj/scout (account `Nemovsj`). First commit = app + Dec 27 fixes; then mock components removed; then notes; then the auto-commit setup. `.gitignore` also excludes `tests/.auth/`, `test-results/`, `tests/reports/`, `tests/screenshots/`.
- **Not on GitHub on purpose (now public, so this matters more):** `data/scout.db*` (local database with test accounts), `.env.local`, `.vercel/`, `tests/.auth/` (local session cookies), `test-results/`, `tests/reports/`, `tests/screenshots/`, `node_modules/`, `.next/`. Everything else is pushed. The repo is public, so keep secrets and real user data out of tracked files and commit messages.
- **Auto-commit:** LaunchAgent `com.scout.autocommit` runs `scripts/autocommit.mjs` every 2 seconds and commits any change after 4 seconds of quiet as `Auto-commit: <date time>`. Commits are authored as `Nemovsj <339279216+Nemovsj@users.noreply.github.com>` via repo-local git config (global git config is untouched). The versioned hook `scripts/git-hooks/post-commit` (`core.hooksPath`) pushes every commit to `origin/main`, including manual ones. Log: `.git/autocommit.log`. Stop: `launchctl bootout gui/$(id -u)/com.scout.autocommit`. Start: `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.scout.autocommit.plist` (a reference copy of the plist is in `scripts/com.scout.autocommit.plist`; copy it back and fix the node path if node moves). It does not commit while a merge/rebase or another git command is running. It pushes only after a commit; if a push fails (offline), the next commit tries again.
- **Mobile e2e, 390×844 portrait:** Chrome **10/10 pass** (`tests/reports/pw-chrome.log`), WebKit **10/10 pass** (`tests/reports/pw-webkit.log`). Run again with `npx playwright test --project=chrome-390` / `--project=webkit-390`.
- **Layout audit, all 10 viewports, chromium, 190 screens** (`tests/reports/audit-final-chromium.json`, screenshots in `tests/screenshots/final/chromium/`): 0 errors and 0 sideways scroll everywhere. 360p / 390p / 430p portrait phones are fully clean. Table below.
- **Fixed today:** (1) posting a photo/video post left the feed stale and empty; (2) minors' posts, stories and Explore clips were visible to adults with only a one-way follow, now approved connections only; (3) WebKit's canvas EXIF made every Safari profile photo save fail, now stripped client-side; (4) the slow-connection test now passes in WebKit too.
- A public demo is live at https://scout-virid-nine.vercel.app. `scout.vercel.app` is taken by another Vercel user. `scout-hq.vercel.app` answers 401 (Vercel protection). **Not redeployed today**, so the live demo does not have today's fixes yet.
- Local dev server runs at http://localhost:3000 and on the LAN (e.g. http://192.168.1.5:3000 on the same Wi-Fi).

## Task in progress

- None paused. Mobile verification is finished. Next work is the child-safety list below.

## Mobile e2e pass/fail (390×844, 2026-12-27)

| # | Test | Chrome | WebKit |
|---|------|--------|--------|
| 1 | sign up and onboarding reach the dashboard | pass | pass |
| 2 | login reaches the dashboard | pass | pass |
| 3 | posting a text post with photo and video works | pass | pass |
| 4 | follow and unfollow on another profile works | pass | pass |
| 5 | messages: list, full-screen chat, back, send, new-message dialog | pass | pass |
| 6 | edit profile: sticky save bar, full-screen crop, saved data | pass | pass |
| 7 | settings: reachable, saves, delete dialog full screen | pass | pass |
| 8 | slow connection shows the loading state | pass | pass |
| 9 | offline banner appears and clears | pass | pass |
| 10 | failed post shows an error with retry, and retry succeeds | pass | pass |

## Layout audit by viewport (chromium, label `final`, 19 screens each)

| Viewport(s) | Layout | Errors | Sideways scroll | Small tap targets | Inputs under 16px | Verdict |
|---|---|---|---|---|---|---|
| 360p, 390p, 430p | phone portrait | 0 | 0 | 0 | 0 | **pass** |
| 360l, 390l, 430l, 768p (width 768–932) | mobile CSS (<1024px) | 0 | 0 | 19, landing page only | 46 flags on 15 screens | partial |
| 768l, 1024p, 1024l (width ≥1024) | desktop | 0 | 0 | not scored | not scored | not scored |

- The audit summary counts only portrait phones (width < 768) for tap/input checks, which is why it printed 0 for the other viewports.
- Flags at 768–932px wide: app inputs are 13–15px (the 16px rule in `app/globals.css` is under `max-width: 767px`), and the landing page has 19 controls under 44px.
- Desktop layout is intentionally unchanged, so ≥1024px is not scored against phone rules.
- Not run: the layout audit in WebKit (WebKit e2e only).

## Next steps (priority order)

1. **Child safety hardening (first):**
   - Add age verification or a guardian step. Age is self-declared and editable, so the minor rules are a fence, not proof.
   - Build a report review screen for staff. Reports are stored, but no screen reads them (`countOpenReports` is unused).
   - Add an image/video moderation step for public posts and clips from minors.
   - Add rate limits on signup, login, posts, comments and messages.
   - Video metadata: photos are stripped in `lib/image.ts` (including WebKit's EXIF block); video metadata is not checked yet.
2. **Make the live demo usable:**
   - Redeploy so today's fixes reach https://scout-virid-nine.vercel.app (ask the owner first).
   - Move from `/tmp` SQLite to a hosted database (e.g. Turso or Postgres). Data resets and is not shared across Vercel instances now.
   - Move media off data URLs in the database to object storage. Vercel caps request bodies at 4.5 MB, so large videos fail in the deployed demo.
3. **Core product gaps:**
   - Password reset and email verification do not exist.
   - Notifications are written to the `notifications` table but there is no inbox screen or API to read them.
   - Shorts/clips have no upload flow. They only come from `scripts/seed-shorts.mjs`.
   - No admin role or staff tools.
4. **Layout follow-ups from the audit:**
   - Raise inputs to 16px and hit targets to 44px for 768–1023px wide viewports (phone landscape and tablet portrait), or decide it is out of scope.
   - Optionally run `node tests/e2e/audit.mjs final webkit`.
5. **Cleanup:**
   - Replace landing placeholders before launch: hero stats, pilot logos, sample names, pricing, legal links, contact email, social links.
   - Decide the fate of the `/app/*` prototype (mock data; links to `/app/notifications`, which does not exist).
   - Done today: unused mock components removed; git started.

## Known bugs

- No known failures in the Chrome or WebKit mobile e2e runs.
- At 768–1023px wide (landscape phones, tablet portrait): inputs are 13–15px and the landing page has 19 controls under 44px. Portrait phones are clean.
- Vercel demo: database is in `/tmp`, so accounts and posts can vanish and differ between requests. Uploads over about 4.5 MB fail. It has not been redeployed with today's fixes.
- `next.config.mjs` needs `scripts/patch-next-font.mjs` on install. A plain `npm install` without it breaks the build on Next 15.5.29.

## Open questions

- Where should the hosted database live (Turso, Supabase Postgres, Neon)?
- Where should uploaded media live (Vercel Blob, S3, Cloudflare R2)?
- What age-verification method is acceptable for 13–17 users, and what does legal review require?
- Do we keep the `/app/*` prototype and the landing purchase flow, or remove them?
- Which `.vercel.app` name does the owner want? (`scout.vercel.app` is not available.)
- Minors' visibility: the code now hides under-18 posts, stories and clips from everyone except approved connections. Confirm this stricter rule stays.
- Should the 44px / 16px phone rules also apply at 768–1023px wide?
- Unverified: loading skeleton on a slow connection in a production build (the dev test works; production prefetch was not re-checked).
