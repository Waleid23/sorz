# CLAUDE.md

## Project
Sorz is a phone-first subscription tracker web app, a solo personal project. Users track subscriptions and free trials, see monthly and yearly spending, see upcoming renewals and trials ending soon, and manage shared plans they split with friends.

**Read [PLAN.md](PLAN.md) first.** It has the user research, requirements, data model, and the task list (milestones and stretch goals). Update the checkboxes there as tasks are finished.
**Add an entry to [LOG.md](LOG.md)** at the end of each work session (date, what was done, decisions, next steps).

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres, Auth, Row Level Security)
- Vercel hosting (reminder emails via Vercel Cron + Resend were cut from the first version; now a stretch goal)
- Vitest for unit tests

## Rules for this project
- **Phone first.** Design at ~375px wide first, then scale up. Tap targets ≥ 44px. Bottom navigation.
- **Billing cycles** are `monthly`, `yearly`, and `seasonal`. All totals go through the shared normalization helpers (`toMonthly` / `toYearly`). Never calculate totals inline.
- **Categories** include Streaming, Gaming, Food Delivery, Shopping, Cloud Storage, Music, Sports, and Other, not just streaming.
- **Multiple subscriptions of the same service** (e.g. several Twitch subs) must be supported. Use the `label` field; never assume names are unique.
- **Security:** every table has RLS enabled. Never expose the Supabase service-role key to the client; use it only in server code.
- **Date math** (renewals, trials, seasons) must have unit tests, including month-end and leap-year cases.
- Keep changes small and focused, matching the PLAN.md tasks. Don't write code for features outside the task being worked on unless asked.

## Status
The first version (MVP) is complete and live at https://sorz-eight.vercel.app; every core task in PLAN.md is done, and new work comes from the Stretch goals there.
- **Setup:** Supabase client helpers in `src/lib/supabase/`, session refresh and route protection in `src/proxy.ts` (rules in `src/lib/auth/routes.ts`), schema with RLS in `supabase/migrations/`, seed data in `supabase/seed.sql`, `toMonthly` / `toYearly` in `src/lib/costs.ts`, email + password auth.
- **Subscriptions:** add (presets, seasonal, free trial, label), list by category, edit, duplicate, pause/cancel, delete (`src/app/(app)/subs/`, `src/lib/subscriptions/`).
- **Home and Calendar:** renewal date math (`src/lib/renewals.ts`), Home dashboard (totals, free trials with Keep it / I cancelled it, next charges with anything in 7 days outlined, who owes you, spending by category), Calendar tab (`src/lib/calendar.ts`).
- **Shared plans:** `src/lib/shared/` (split math in `split.ts`, form checks in `schema.ts`) and the Shared tab in `src/app/(app)/shared/`: split evenly or by custom amounts, mark who paid, and totals count only your share (Your share / Full price switch on Home).
- **Design:** tiles on a grey background on every tab (`TabHeading`), brand logos (`src/lib/subscriptions/logos.ts`, Simple Icons) or letter badges (`ServiceBadge`), line icons (`CategoryIcon`), 404 and error pages, toasts (`SavedNotice`), axe + keyboard accessibility pass (0 problems). README screenshots in `docs/screenshots/`.
- **Installable app (PWA):** `src/app/manifest.ts`, icons, `public/sw.js` (offline cache, cleared on logout), `useOffline` banner, Install tile in Settings.
- **Tests and CI:** `npm test` (unit), `npm run test:rls` (row-level security, including shared plans, on the real Supabase project; needs both test users in `.env.local`). GitHub Actions (`.github/workflows/ci.yml`) runs lint, format check, type check, unit tests and build on every push.
- Reminder emails were cut from the first version and are a stretch goal.
