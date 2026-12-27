# Scout — first-draft marketing site

A working first draft of a professional network for athletes. Built with Next.js
(App Router), TypeScript, Tailwind CSS, and Framer Motion.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Checks:

```bash
npm run typecheck
npm run build
```

## Accounts + backend

Sign up, log in, and profile onboarding run on API routes backed by SQLite.
No external service or keys are required: the database file is created on the
first request at `data/scout.db` (git-ignored). Set `SCOUT_DB_PATH` to move it.

| Route | Purpose |
| --- | --- |
| `POST /api/auth/signup` | Create an account, start a session |
| `POST /api/auth/login` | Verify credentials, start a session |
| `POST /api/auth/logout` | Delete the session and clear the cookie |
| `GET /api/auth/session` | Current user and profile |
| `GET /api/profile` | Saved onboarding answers |
| `POST /api/profile` | Create or update the onboarding profile |
| `GET /api/people` | Directory of profiles (`?sport=`, `?role=`, `?limit=`) |

- **Passwords** are hashed with scrypt (`lib/auth.ts`); plaintext is never stored.
- **Sessions** are opaque random tokens. Only their SHA-256 hash is stored, the
  raw token lives in an httpOnly `scout_session` cookie for 30 days.
- **Tables** (`lib/db.ts`): `users`, `sessions`, `profiles`. The profile row is
  keyed by `user_id` and constrained to age 13–100 and the four account roles.
- **Sports** come from `lib/sports.ts` (398 entries). The picker filters the list
  client-side; the API re-checks the sport against the same list.
- **Pages**: `/login`, `/signup`, `/onboarding` (age, school, sport, role), and
  the signed-in app: `/dashboard` (overview + counts), `/discover` (filter by
  role and sport), `/profile` (edit answers). Signed-out visitors are redirected
  to `/login`; accounts without a profile are sent to `/onboarding`.
- **Directory**: emails never appear in `/api/people` or on cards, only school,
  sport, role, and age.

`data/scout.db` is local to one machine. Before deploying, move these queries to
a hosted Postgres database (Supabase, Neon, PlanetScale, etc.) and set the cookie
`secure` flag in production (already handled through `NODE_ENV`).

The `supabase/` migration is legacy waitlist schema and is no longer used by the
app.

## Where to edit

- **Product name and nav** — `lib/site.ts`. The product name is Scout.
- **Accent color** — `colors.accent` in `tailwind.config.ts`. It is currently
  white for the monochrome reference; the CSS glow and all component accents
  derive from this single token.
- **Logo** — the vector mark lives in `components/Logo.tsx`, with the favicon in
  `app/icon.svg`. The wordmark still reads from `lib/site.ts`.
- **Design tokens** — colors, type families, radii, and shell width live in
  `tailwind.config.ts`.
- **Typography** — display is Apoc Revelations, with Helvetica for UI, body, and
  labels. Helvetica is used from the operating system, with Arial as the
  non-macOS fallback. Apoc Revelations is a licensed Blaze Type family and is
  not bundled: add its licensed webfont to the project and the existing display
  stack will use it. Until then, Instrument Serif is the visual fallback
  (`--font-serif-fallback`).
- **Page copy** — the landing page's copy, links and pricing live in
  `components/ScoutLanding.tsx`. Shared lists (FAQs, roles, plans) also live in
  `lib/content.ts` for the signed-in product.
- **Landing page** — the marketing page is the Overstory Studio design in
  `components/ui/overstory-studio-landing.tsx`: a canvas canopy, a GSAP
  ScrollTrigger story, and props for every section. It requires `gsap`. The
  embedded canopy photo is Adobe Stock #303147850 licensed by the component's
  author — pass your own `photo` before redistributing it.
- **Sections** — each product section is a focused component in `components/`.

## Placeholders to replace before launch

- Hero statistics are illustrative and marked with an asterisk.
- Pilot school and pilot team logo slots are empty by design.
- All product card values, athlete names, and role mock data are samples.
- Assistant result names and distances are fictional.
- Pricing amounts and features are placeholders pending approval.
- Safety policy summary and legal links require legal review.
- Contact email, domain, social links, and sign-in links are placeholders.
- Sessions and accounts are stored in local SQLite; there is no password reset
  or email verification flow yet.
