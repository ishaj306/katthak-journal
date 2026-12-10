# Kathak Journal

A private practice journal for a Kathak dancer: compositions with their bols and
taal, riyaz (practice) logging, performances, guru wisdom and a personal lineage,
in a "manuscript" visual style. Each account sees only its own records.

Production: https://katthak-journal.vercel.app

## Features

- **Compositions** — title, type (vandana, amad, tukda, toda, paran, tihai, gat…),
  taal and matras, lay, bols (rich text), meaning, guru's corrections, exam levels,
  and attached audio/video/images in Supabase Storage. Print view per composition.
- **Riyaz** — start/stop timer or manual sessions, daily seal, streak, totals
  (today / 7 / 30 / 365 days / lifetime), a 53-week heatmap and hour milestones.
- **Practice tools** — riyaz sequence builder with recordings and saved mixes, a
  tala metronome, tihai builder and layakari calculator (`lib/laya.ts`, `lib/talas.ts`).
- **Ghungroo hours and diary**, **journal**, **guru wisdom**, **performances** (with
  programme and media), **wardrobe** (costumes), **lineage**, **timeline**, a curated
  quote library with favourites, and **search** across your entries.
- PWA manifest and a minimal service worker (`public/sw.js`, static assets only).
- Public pages: landing, Terms and Privacy. Everything else requires sign-in.

## Stack

- Next.js 15 (App Router, server actions), React 19, TypeScript, Tailwind CSS 3
- [Clerk](https://clerk.com) for authentication
- [Supabase](https://supabase.com) Postgres + Storage, accessed with the user's Clerk
  session JWT via Supabase Third-Party Auth, so Row Level Security applies to every query
- Tiptap editor, sanitize-html for stored rich text, wavesurfer.js / Plyr for media, zod for validation
- Vitest for unit tests, ESLint, deployed on Vercel (`bom1` region)

## Project layout

```
app/(marketing)/   landing, privacy, terms (public)
app/(auth)/        Clerk sign-in / sign-up
app/(app)/         the signed-in journal (dashboard, compositions, riyaz, …)
app/actions/       server actions: validate with zod, check auth, write via Supabase
components/        UI ("manuscript" design system)
lib/               pure logic (riyaz stats, laya maths, talas, search, sanitising) + Supabase clients
middleware.ts      Clerk: every route is private unless listed as public
supabase/migrations/  SQL schema, RLS policies, storage buckets (0001–0016)
```

## Security model

- `middleware.ts` makes every route private by default; only `/`, `/privacy`, `/terms`,
  the auth screens and the manifest are public. Clerk tokens are only accepted for
  `NEXT_PUBLIC_APP_ORIGIN` (`authorizedParties`).
- Every table has RLS keyed on `auth.jwt() ->> 'sub'` (the Clerk user id). Server actions
  also filter by `user_id` and check ownership before linking records (`lib/supabase/owns.ts`);
  migration 0016 enforces the same in triggers.
- Rich text is sanitised on the server before it is stored or rendered (`lib/sanitize.ts`).
- Security headers and a report-only Content-Security-Policy are set in `next.config.mjs`.
- No service-role key is used by the app.

## Running locally

Requirements: Node 22+, a Clerk application and a Supabase project.

1. `npm install`
2. Copy `.env.local.example` to `.env.local` and fill in the Clerk and Supabase keys.
3. In Supabase, run the files in `supabase/migrations/` in order in the SQL Editor
   (each is idempotent), then add Clerk under Authentication → Third-Party Auth.
4. `npm run dev` and open http://localhost:3000

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests (`lib/**/*.test.ts`) |
| `npm run check` | typecheck + lint + tests |

CI (`.github/workflows/ci.yml`) runs typecheck, lint, tests and `npm audit --omit=dev`
on every push to `main` and on pull requests.

## Design references

`stitch_the_illuminated_mughal_identity/` holds the original design mock-ups (HTML and
screenshots) the manuscript design system was built from. It is not part of the app build.
