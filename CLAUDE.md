# CLAUDE.md

## Project
Sorz is a phone-first subscription tracker web app (Artifact 5 moonshot, a five-week solo project). Users track subscriptions and free trials, see monthly and yearly spending, see upcoming renewals and trials ending soon, and manage shared plans they split with friends.

**Read [PLAN.md](PLAN.md) first.** It has the user research, requirements, data model, and the week-by-week task list. Update the checkboxes there as tasks are finished.
**Add an entry to [LOG.md](LOG.md)** at the end of each work session (date, what was done, decisions, next steps).

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres, Auth, Row Level Security)
- Vercel hosting (reminder emails via Vercel Cron + Resend were cut in week 5; now a stretch goal)
- Vitest for unit tests

## Rules for this project
- **Phone first.** Design at ~375px wide first, then scale up. Tap targets ≥ 44px. Bottom navigation.
- **Billing cycles** are `monthly`, `yearly`, and `seasonal`. All totals go through the shared normalization helpers (`toMonthly` / `toYearly`). Never calculate totals inline.
- **Categories** include Streaming, Gaming, Food Delivery, Shopping, Cloud Storage, Music, Sports, and Other, not just streaming.
- **Multiple subscriptions of the same service** (e.g. several Twitch subs) must be supported. Use the `label` field; never assume names are unique.
- **Security:** every table has RLS enabled. Never expose the Supabase service-role key to the client; use it only in server code.
- **Date math** (renewals, trials, seasons) must have unit tests, including month-end and leap-year cases.
- Keep changes small and focused, matching the PLAN.md tasks. Don't write code for features outside the current week's scope unless asked.

## Status
All 5 weeks done (week 1 planning, week 2 setup, week 3 accounts and subscriptions, week 4 dashboard, calendar and trials). The app is live at https://sorz-eight.vercel.app. The "Weeks 2–3" and "Week 3" lists in PLAN.md are done: Supabase (client helpers in `src/lib/supabase/`, session refresh and route protection in `src/proxy.ts`), schema with RLS (`supabase/migrations/`), seed data (`supabase/seed.sql`), phone app shell, `toMonthly` / `toYearly` in `src/lib/costs.ts`, email + password auth, and subscriptions: add (with presets, seasonal, free trial, label), list by category, edit, duplicate, pause/cancel, delete (`src/app/(app)/subs/`, `src/lib/subscriptions/`). Tests: `npm test` (unit) and `npm run test:rls` (row-level security on the real Supabase project, needs both test users in `.env.local`). Week 4 added renewal date math (`src/lib/renewals.ts`), the Home dashboard (totals, free trials with Keep it / I cancelled it, coming up in 7 days, spending by category) and the Calendar tab (`src/lib/calendar.ts`). Week 5 so far: shared plans (`src/lib/shared/`: split math in `split.ts`, form checks in `schema.ts`; Shared tab in `src/app/(app)/shared/`): split evenly or by custom amounts, mark who paid, "Who owes you" on Shared and Home, and totals count only your share (Your share / Full price switch on Home). Home was redesigned as tiles (draft "C") and every tab now shares that look (`TabHeading`, grey background, white tiles); emojis were replaced by brand logos (`src/lib/subscriptions/logos.ts`, Simple Icons) or letter badges (`ServiceBadge`) and line icons (`CategoryIcon`). Also: 404 and error pages, toasts (`SavedNotice`), an axe + keyboard accessibility pass (0 problems), and the README with screenshots in `docs/screenshots/`. `npm run test:rls` also covers shared plans. Reminder emails were moved to the stretch goals. The user checked the live app on their phone: all Week 5 tasks are done, so the MVP is complete. Anything more comes from the Stretch goals in PLAN.md. Stretch work done: installable PWA (`src/app/manifest.ts`, icons, `public/sw.js` offline cache cleared on logout, `useOffline` banner, Install tile in Settings) and GitHub Actions CI (`.github/workflows/ci.yml`: lint, format check, type check, unit tests, build). Demo video: `demo/` (own package.json; `record.mjs` Playwright walkthrough of the live site, `build.mjs` ffmpeg captions + ffprobe 60–120 s check) produces `demo/sorz-demo.mp4`.
