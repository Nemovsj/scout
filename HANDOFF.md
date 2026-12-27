# HANDOFF.md — Scout

_Last updated: 2026-12-27_

## Where we are

- The real app is under `app/` and `components/` (not `components/product/`). It works end to end on SQLite: accounts, onboarding, feed, stories, posts with photo/video, comments, follow, explore people and clips, messages, profile edit, settings, blocks, reports, delete account.
- The mobile pass is done for 390px portrait in Chrome: all 19 audit screens pass with 0 errors, 0 sideways scroll, 0 small tap targets and 0 small inputs.
- A public demo is live at https://scout-virid-nine.vercel.app. `scout.vercel.app` is taken by another Vercel user.
- There is **no git repo** in the folder. Nothing is committed anywhere.

## Task in progress

- Paused: finish mobile verification (one failing test, WebKit run, 10-viewport audit, pass/fail table).
- Just done: this handoff system (`AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `DECISIONS.md`). No app code changed.

## Next steps (priority order)

1. **Child safety hardening (first):**
   - Add age verification or a guardian step. Age is self-declared and editable today, so the minor rules are a fence, not proof.
   - Build a report review screen for staff. Reports are stored, but no screen reads them (`countOpenReports` is unused).
   - Add an Image/Video moderation step for public posts and clips from minors (Unverified whether any filter exists beyond file type and size).
   - Add rate limits on signup, login, posts, comments and messages.
   - Block minor accounts from uploading video via URL or EXIF data (metadata strip exists in `lib/image.ts`; video metadata is not stripped — Unverified).
2. **Make the live demo usable:**
   - Move from `/tmp` SQLite to a hosted database (e.g. Turso or Postgres). Data resets and is not shared across Vercel instances now.
   - Move media off data URLs in the database to object storage. Vercel caps request bodies at 4.5 MB, so large videos fail in the deployed demo.
3. **Core product gaps:**
   - Password reset and email verification do not exist.
   - Notifications are written to the `notifications` table but there is no inbox screen or API to read them.
   - Shorts/clips have no upload flow. They only come from `scripts/seed-shorts.mjs`.
   - No admin role or staff tools.
4. **Finish mobile verification (from the paused task):**
   - Fix the failing Chrome test `posting a text post with photo and video works` (video post did not show in the feed).
   - Run `npx playwright test --project=webkit-390` (not run yet).
   - Run the audit across all 10 viewports in `tests/e2e/audit.mjs` (only 390p was run after fixes; before-set has 200 screens).
   - Write the pass/fail table and the list of unverified items.
5. **Cleanup:**
   - Remove or merge unused mock components: `TryoutsCard`, `TimelineCard`, `ScoreCard`, `HeroCards`, `RoleMock`, `RoleSection`, `AssistantDemo`, `Pricing`, `Faq`, `HowItWorks`. Nothing imports them. Keep `components/ui/overstory-studio-landing.tsx` only if the landing still needs it (check `ScoutLanding.tsx` first).
   - Replace landing placeholders before launch: hero stats, pilot logos, sample names, pricing, legal links, contact email, social links.
   - Decide the fate of the `/app/*` prototype (mock data; links to `/app/notifications`, which does not exist).
   - Initialise git so session start checks work.

## Known bugs

- Chrome mobile e2e: 9 of 10 pass. Fails: "posting a text post with photo and video works" (video post did not appear in feed after upload).
- Vercel demo: database is in `/tmp`, so accounts and posts can vanish and differ between requests. Uploads over about 4.5 MB fail.
- WebKit phone run and non-390 viewports are not checked after the mobile fixes.
- `next.config.mjs` needs `scripts/patch-next-font.mjs` on install. A plain `npm install` without it breaks the build on Next 15.5.29.

## Open questions

- Where should the hosted database live (Turso, Supabase Postgres, Neon)?
- Where should uploaded media live (Vercel Blob, S3, Cloudflare R2)?
- What age-verification method is acceptable for 13–17 users, and what does legal review require?
- Do we keep the `/app/*` prototype and the landing purchase flow, or remove them?
- Which `.vercel.app` name does the owner want? (`scout.vercel.app` is not available.)
- Should minors' posts be visible to adults outside approved connections? Today the search list hides minors, but profiles and feeds may show them (Unverified — check `lib/people.ts` and `lib/social.ts` before changing).
