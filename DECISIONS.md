# DECISIONS.md — Scout

Newest first. Each entry: date, decision, why.

## 2026-12-27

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
