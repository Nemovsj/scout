# DECISIONS.md — Scout

Newest first. Each entry: date, decision, why.

## 2026-12-28

- **PWA with a small hand-written service worker, no new dependency.** `next-pwa` / Serwist would add a build plugin and cache page HTML by default. Instead: `app/manifest.ts` generates `/manifest.webmanifest`; `public/sw.js` precaches `/offline.html` and the icons, shows `/offline.html` when a navigation fails, and caches only content-hashed `/_next/static/` files and `/icons/`. It never caches API responses or page HTML: a shared phone must not keep the last user's feed or messages offline, and a new deploy must show at once. Offline fallback is a static file with inline CSS so it renders with no network at all.
- **Service worker registers only in production.** Dev chunk paths are not content-hashed, so the cache-first rule would serve stale code and break hot reload. Local PWA test = `npm run build && npm run start` on localhost. Bump `VERSION` in `public/sw.js` when the precache list changes.
- **Manifest choices:** `start_url: /dashboard` (sends logged-out users to `/login`), `scope: /`, `display: standalone`, no orientation lock (desktop and landscape stay usable), theme and splash colour `#f5f1e8` (same as app pages), icon = black flower mark on cream, already inside Android's maskable safe circle. Apple-specific meta `apple-mobile-web-app-capable` is set explicitly because Next's `appleWebApp` only emitted the generic `mobile-web-app-capable` tag.
- **Commits are authored as `Nemovsj`, not the personal school email.** Repo-local git config (not global) sets `user.name = Nemovsj` and `user.email = 339279216+Nemovsj@users.noreply.github.com` (the GitHub noreply address for account id 339279216). On 2026-12-28 the 8 existing commits were rewritten to that identity and force-pushed, so `vasudevakabir3206@students.esuhsd.org` is no longer in the repo history and GitHub lists only `Nemovsj` as contributor. Global `~/.gitconfig` is unchanged.
- **GitHub repo is public (owner's call).** `Nemovsj/scout` was created private and changed to public on 2026-12-28 at the owner's request. Local database, `.env.local`, `.vercel/`, test auth state and generated test output stay out of git; no secrets were found in tracked files or history before publishing. Note: commit author email and the comment in `lib/themes.ts` are visible to anyone now.
- **Auto-commit every change.** A macOS LaunchAgent (`com.scout.autocommit`) runs `scripts/autocommit.mjs`: polls `git status` every 2s, waits for 4s of no further edits, then `git add -A` and commits as `Auto-commit: <date time>`. A versioned `post-commit` hook (`core.hooksPath = scripts/git-hooks`) pushes every commit to `origin/main`; a failed push is logged and retried on the next commit. It skips while git is busy (merge/rebase/index lock). Tested by creating and deleting a temp file: both changes were committed and pushed automatically.
- **Post-commit hook pushes, not the watcher.** One place pushes, so manual commits also reach GitHub. Push failures never block a commit.

## 2026-12-27

- **Git repo started.** `git init` on `main`, first commit covers the app; a second commit removes the 10 unused mock components. `.gitignore` now also excludes `tests/.auth/`, `test-results/`, `tests/reports/` and `tests/screenshots/` (generated audit/test output). `.env.example` is force-added because `.env*` ignores it and it has no secrets.
- **Minors' posts, stories and clips are visible only to approved connections.** The feed and stories rail used to show a minor's content to any one-way follower, and Explore clips showed any public minor's clip to everyone. `listFeed`, `listStories`, `listShorts` and the clip action checks (`visibleShort` in `lib/shorts.ts`, also used by the comments GET route) now require mutual follow unless the viewer is the author. Missing age counts as a minor. Reason: the same stricter rule as `canViewProfile`; an adult could otherwise watch a minor's film from a one-way follow.
- **Strip JPEG metadata segments in the browser after `canvas.toDataURL`.** WebKit adds a small, dimension-only EXIF block to every canvas JPEG, so the server's EXIF check rejected every profile photo saved from Safari/WebKit ("That photo has location or camera data"). `stripJpegMetadata` in `lib/image.ts` drops APP1/APP13/COM segments; the server check stays strict as a backstop for crafted requests. Used by the crop dialog and `stripImageMetadata`.
- **Posting a photo/video post: keep Next's history state.** `PostComposer` called `history.replaceState(null, ...)` to drop `#composer`. That wiped Next's router state, so `router.refresh()` after posting rendered a stale (empty) feed. It now passes `window.history.state` and calls it once. This was the cause of the failing "photo and video" test.
- **Slow-connection test also delays the Profile page chunk.** In dev, Next does not prefetch the `loading.tsx` boundary, so the skeleton only stays on screen while the page chunk loads (about 40 ms otherwise, too short to assert in WebKit where CDP throttling is unavailable). Production prefetch behaviour is not re-verified.
- **Handoff docs live in `scout/`** (`AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `DECISIONS.md`). `scout/` is the project root. This way they travel with the app.
- **Trust the code over notes.** No `SCOUT_PLAN.md` exists. `README.md` is older than parts of the app (for example it says only users/sessions/profiles exist, but the schema now has posts, stories, messages, shorts, settings, blocks, reports, profile sections). The code wins.
- **Deployed to Vercel with SQLite in `/tmp`.** Vercel functions have a read-only disk except `/tmp`. Data is temporary. We told the owner and offered a hosted database next. This is a demo, not production.
- **`allowScripts: { "better-sqlite3": true }` in `package.json`.** Vercel's npm 11 blocks install scripts by default, and the native module needs its build step.
- **Patch Next's Google font loader in `postinstall`.** Next 15.5.29 crashes on extensionless Google Fonts URLs (vercel/next.js#99114). `scripts/patch-next-font.mjs` adds a woff2 fallback. Remove it when Next fixes the bug.
- **No `SCOUT_PLAN.md`.** None was found in the folder, so the summary comes from the code, file dates and the chat.
- **Mobile rules are unlayered CSS at the end of `app/globals.css`.** They apply below `lg` and leave the desktop layout unchanged. Bottom bar is `lg:hidden`.
- **New post opens `/dashboard#composer`.** The mobile bottom bar links to it, and the composer opens on click. This avoids a full composer page.
- **Save bar on `/profile/edit` is fixed (`.app-sticky-actions`).** It stays above the keyboard on phones.

## 2026-12-24 and earlier (before deploy)

- **SQLite + `better-sqlite3` instead of Supabase.** Simpler local start with no keys. The `supabase/` folder is an old waitlist schema and is unused.
- **Server-side safety in one module (`lib/safety.ts`).** Every minor and block rule is checked on the server. Stricter reading wins when a rule is unclear, because ages are self-declared.
- **Reports never auto-punish.** A false ban against a child is worse than a delay. Reports wait for a human.
- **Explore people search is adults only.** A searchable list that includes minors is a target list.
- **Design stays monochrome (cream, black, grey, white).** Accent is white in one token. Product colours come from `--scout-*` / `--pn-*` variables.
- **Media is stored as data URLs in the database.** Fast to build, no storage service. Limit: about 1.9 MB of characters for photos after browser downscale to 1.8 MB; videos up to 20 MB locally. This needs object storage before production.
- **Photos are downscaled and stripped of EXIF/GPS in the browser (`lib/image.ts`, `lib/upload.ts`).** Protects user location and keeps uploads small.
- **Next.js 15 App Router + Tailwind + SQLite.** First draft. Marketing page and product share one codebase. `/app/*` is an older mock prototype and is not part of the real app.
- **Instrument Serif is the display fallback.** Apoc Revelations is a licensed font and is not bundled. Helvetica is taken from the OS with Arial fallback.
