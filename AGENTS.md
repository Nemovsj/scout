# AGENTS.md — Scout

Read this file, `HANDOFF.md` and `DECISIONS.md` first. Then check `git status` and recent commits. Tell the user where the project is before you change anything.

## Concept

- **Scout** is a professional network for athletes, coaches, trainers and recruiters.
- **Problem:** athletes have no safe place to show film, stats and progress to coaches and recruiters. Coaches and trainers have no simple way to find them.
- **Users:** four roles — player, coach, trainer ("Personal trainer"), recruiter. Users are often 13–17, so child safety is a core feature.
- **Main features:**
  - Sign up, log in, onboarding (age, school, sport, role).
  - Profile: bio, sports, links, stats, highlights, pinned posts, photo, layout order, public URL `/profile/[id]`, handle.
  - Home feed: posts with text, photo or video; likes, comments, tags; stories (24h style rail).
  - Explore: people search and filters (role, sport, name); short clips viewer with likes, saves, comments, share.
  - Messages: list, full-screen thread, new message, mute, requests.
  - Teams (test version, `/teams`, fake data only): team group chat, coaches-only announcements, shared calendar (practice/game/meeting), in-app + web push alerts, invites, coach/parent approvals, block/mute, reports to an admin queue (`/admin/team-reports`). Team messaging has **no direct messages**. The older personal Messages feature still exists.
  - Safety: blocks, reports, minor-messaging and interaction gates, settings for who can message/comment/tag, delete account.
- `/` is the marketing landing page. `/app/*` is an old prototype with mock data. It is not part of the real app.

## Tech stack

- Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 3, Framer Motion, Radix UI, lucide icons.
- SQLite with `better-sqlite3`, auto-migrated in `lib/db.ts`. Local file: `data/scout.db` (set `SCOUT_DB_PATH` to change it). On Vercel it uses `/tmp/scout.db`, which is **separate per serverless function** — so login/sessions, users, teams and push subscriptions do not carry between API routes and pages. Login is broken on Vercel until a hosted database replaces it.
- The base app needs no external service or keys. `.env.example` is the template; local secrets go in `.env.local` (git-ignored). Team messaging uses: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (web push; without keys only in-app alerts work) and `SCOUT_ADMIN_EMAILS` (comma-separated admin emails; dev fallback when unset is `admin@scout.test`, production has no admin fallback).
- Playwright for mobile tests and layout audit.
- Deployed on Vercel as `nemovsj-2883/scout`: https://officialscout.vercel.app (auto-deployed from GitHub on push; the old `scout-virid-nine.vercel.app` alias is gone/404). No env vars are set on Vercel. **Login doesn't work there** because of the per-function `/tmp` SQLite above — use local dev for testing.
- GitHub: https://github.com/Nemovsj/scout (public, branch `main`). Every commit is pushed by the post-commit hook.

## How to run and test

```bash
npm install          # postinstall patches next/font for the Vercel build
npm run dev          # http://localhost:3000
npm run typecheck
npm run build
```

- Seed test users and data (needs the dev server): `node tests/e2e/setup-users.mjs`
- Seed the fake demo team for trying team messaging (needs the dev server): `npm run seed:team`. It prints the demo logins (password `ScoutTeam123!`, `@scout.test` emails), the team link, a fresh 7-day invite code and the admin link. Safe to run again. Demo team: "Harbor Wolves (Demo)".
- Mobile e2e tests: `npx playwright test --project=chrome-390` (or `webkit-390`). Team messaging permission tests are in `tests/e2e/team.spec.ts` and run with the same command or on their own (`npx playwright test tests/e2e/team.spec.ts`). Full suite: 46 tests (10 phone + 13 team, each in Chrome and WebKit).
- Web push test: push needs a production build (`npm run build && npx next start -p 3001`), a real browser with push enabled (not a private/incognito window) and VAPID keys in `.env.local`. Dev builds do not register the service worker, so the opt-in button explains that push is unavailable. On a phone, push needs HTTPS (or localhost) and on iPhone iOS 16.4+ with the app added to the Home Screen.
- Layout audit, 19 screens: `node tests/e2e/audit.mjs after chromium` (or `before`; set `VP_FILTER=390p,768p` to pick viewports).
- Reports go to `tests/reports/`, screenshots to `tests/screenshots/<label>/<browser>/`.
- Deploy: `vercel deploy --prod --yes` (CLI at `~/.npm-global/bin/vercel`, account `nemovsj-2883`).
- `scripts/seed-shorts.mjs` seeds Explore clips. `supabase/` is old and unused.
- Auto-commit: the LaunchAgent `com.scout.autocommit` runs `scripts/autocommit.mjs`, which commits any change within about 10 seconds and pushes it. Log: `.git/autocommit.log`. Stop: `launchctl bootout gui/$(id -u)/com.scout.autocommit`. Start: `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.scout.autocommit.plist`.
- PWA: manifest in `app/manifest.ts` (`/manifest.webmanifest`), service worker in `public/sw.js`, offline page in `public/offline.html`, icons in `public/icons/` (regenerate with `node scripts/generate-pwa-icons.mjs`). The worker registers only in production builds (`components/ServiceWorkerRegister.tsx`), because dev chunk names are not hashed. Test it with `npm run build && npm run start` on http://localhost:3000, or on any HTTPS URL. Plain HTTP on a LAN IP cannot register a worker or show an install prompt (iPhone Safari can still Add to Home Screen).
- Do not commit `data/*.db*`, `.env*.local`, `.vercel`, `tests/.auth/`, `test-results/`, `tests/reports/` or `tests/screenshots/`. They are in `.gitignore`.

## Design rules

- Palette: cream background `#f5f1e8`, white panels `#ffffff`, near-black text `#141414`, greys `#6f6d68`, `#8b8882`, hairlines `#e4e1da` / `#cfcbc2`. Accent is white in `tailwind.config.ts`; product colours live as `--scout-*` and `--pn-*` CSS variables in `app/globals.css`.
- Monochrome only. Do not add new brand colours. Red `#b42318` is for errors and danger only.
- Keep the existing classes (`app-card`, `app-btn-quiet`, `app-ink`, `app-faint`, `app-rule`, `app-sticky-actions`) and components.
- Fonts: Instrument Serif fallback for display (Apoc Revelations is licensed and not bundled), Helvetica for UI/body, Geist via `next/font`.
- Desktop layout must stay unchanged. Mobile rules are in the unlayered block at the end of `app/globals.css` and apply below `lg` (1024px).
- Phone rules: bottom bar below 768px (Home, Explore, Teams, New post, Messages, Profile); no sideways scroll; full-screen dialogs, forms and clip viewer; tap targets ≥ 44px; inputs ≥ 16px; respect notches and the home indicator; use dynamic viewport height; the keyboard must not cover the message box or save button.
- Copy is plain English. No hype.

## Safety rules (child safety comes first)

- All rules are enforced on the server in `lib/safety.ts`, `lib/age.ts` and route handlers. The UI only reflects the decision.
- Age 13–100. Missing or unreadable age counts as a minor. Adults are 18+.
- Minor rule: an under-18 user can only message, comment and tag **approved connections** (both follow each other). This applies even if a stored setting says "everyone".
- Messaging gate (`checkMessaging`): no self-message; a block in either direction ends the thread; minor rule; then the recipient's setting (everyone / connections / nobody) and message requests.
- Explore people search shows adults only. Emails never appear in lists or cards.
- Minors' content reaches only approved connections. The feed, stories rail and Explore clips hide under-18 posts, stories and clips from everyone except the author and mutual follows. Clip likes, saves, comments and shares use the same check (`listFeed`, `listStories` in `lib/social.ts`; `listShorts`, `visibleShort` in `lib/shorts.ts`). Missing age counts as a minor.
- Blocks end conversations and hide contact. Reports are stored for human review and never auto-punish. Do not add automatic bans without the owner's approval.
- Never put passwords, API keys, tokens or real user data in docs, tests or commits. Test accounts use `@example.com` and a fake password. Team demo accounts use fake `@scout.test` emails.
- Team messaging rules (all enforced on the server in `lib/teams.ts`; the UI only reflects them):
  - No direct messages in teams. Team messages only have `chat` (all active members) and `announcements` (everyone reads, only coaches post). There are no DM endpoints under `/api/teams/*`.
  - Every table is scoped to the caller's team membership. Outsiders and members of other teams get 403/404. Waiting or removed members can't read or write team content, and a waiting member only sees their approval status.
  - Joining with an invite code always creates a pending request. Coaches approve each person and pick their role. Only the head coach can approve or change a head coach, or remove another coach. A team always keeps one head coach. Users can't change or remove themselves.
  - An athlete is active only when a coach has approved them **and** an approved `parent` member of the same team, whose account email matches the athlete's `parent_email`, has approved them. Revoking the parent approval or removing the parent cuts off the athlete's access at once.
  - Athletes can post in team chat only 8am–8pm in the IANA time zone saved at join (not a time zone sent with the message). Athletes never post announcements. Coaches and parents have no posting window.
  - Block (per team, symmetric) hides messages both ways and stops alerts between the pair. Mute (per team) stops alerts caused by that person only. Coaches still see all messages; a coach removal replaces the message body with a removed marker.
  - Reports go to `team_reports` and are only visible to admins (`SCOUT_ADMIN_EMAILS`) at `/api/admin/team-reports` and `/admin/team-reports`. Non-admins get 403 (API) or 404 (page). Reports never auto-remove content or punish anyone.
  - Notifications go to active members only and never to the person who made the change. Push is best effort: failure never blocks saving an event or announcement.
- Service worker rule: never cache API responses, page HTML or anything behind a login. Only the static offline page, icons and content-hashed `/_next/static/` files may be cached, so a shared device never keeps the last user's pages and a deploy is never hidden by stale data. Bump `VERSION` in `public/sw.js` when the precache list or worker logic changes. The worker also handles `push` (shows a notification from the JSON payload) and `notificationclick` (focuses or opens the team URL); it never stores notification content in the cache.
- When a rule is unclear, pick the stricter reading.

## How the owner likes to work

- Short, simple English. Short sentences. Active voice.
- Make the smallest change that meets the goal. Do not change code outside the request.
- State clearly what was tested, what failed, and what is unverified. Do not claim behaviour you did not see.
- Ask before deploying, deleting data or changing production.
- Keep notes short enough to read in a few minutes.

## Session rules

- **Start of session:** read `AGENTS.md`, `HANDOFF.md` and `DECISIONS.md`. Check `git status` and recent commits. Tell the owner where we are before changing anything.
- **End of session or on "hand off":** update `HANDOFF.md` and `DECISIONS.md` with what changed, what was tested and what is next.
- **Commit each finished change:** make a commit with a clear message and push it. The auto-commit watcher also commits and pushes edits by itself within a few seconds, so commit sensible checkpoints as you go.
- If the notes and the code disagree, trust the code and fix the notes.
- Never put passwords, API keys or real user data in these files.
