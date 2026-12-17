# Sorz — Dev Log

Weeks are counted as the five-week moonshot: week 1 planning, week 2 setup, weeks 3–5 core work. PLAN.md's task lists used to be named "Week 6"–"Week 9"; on 2026-11-26 they were renamed to match. Older entries below still use the old names: Week 6 = Weeks 2–3 (setup and scaffold), Week 7 = Week 3, Week 8 = Week 4, Week 9 = Week 5.

## 2026-11-14: Planning (week 1 of 5)

**Done**
- Defined the project: Sorz, a phone-first subscription and free-trial tracker with spending totals, renewal reminders, and shared-plan splitting.
- Wrote down feedback from two potential users (see PLAN.md) and turned it into requirements:
  - phone-first design
  - monthly, yearly, and seasonal billing (NBA League Pass)
  - several subscriptions of the same service (multiple Twitch subs)
  - categories beyond streaming (food delivery, gaming, shopping, cloud storage)
  - reminders, because someone forgot about DashPass
  - shared plans with automatic splits, because Crunchyroll is split by hand today
- Chose a stack: Next.js + TypeScript + Tailwind, Supabase (Postgres + Auth + RLS), Vercel, Resend + Vercel Cron for reminders. All have free tiers.
- Created PLAN.md (idea, users, data model, Weeks 6–9 tasks, stretch goals), CLAUDE.md, and this log.

**Decisions**
- Supabase over Firebase: the data is relational (subscriptions → shared plans → members → who owes what).
- Reminders run once a day because of the Vercel Hobby cron limit. That's fine for "renews in N days" alerts.
- Seasonal billing is stored as start and end months, so off-season months count as $0.

**Next**
- Week 6: scaffold the Next.js app, create the Supabase project, deploy to Vercel on day one, write the schema and RLS migrations, and add the cost-normalization helper with tests.

## 2026-11-21: Scaffold (week 2 of 5)

**Done**
- Scaffolded Next.js 16.4.6 (App Router, TypeScript, Tailwind v4, ESLint, `src/` directory, `@/*` import alias) into the repo root. It was generated in a temp folder and moved in so PLAN.md, CLAUDE.md, LOG.md, and README.md stayed untouched.
- `.gitignore` now uses the Next.js defaults plus an explicit `.env*.local` line (`.DS_Store` is still ignored).
- Added Prettier with `prettier-plugin-tailwindcss` (sorts Tailwind classes) and `eslint-config-prettier` (so ESLint and Prettier don't fight). New scripts: `npm run format` and `npm run format:check`. Markdown files are excluded so the planning docs aren't reformatted.
- `npm run lint`, `npm run format:check`, and `npm run build` all pass. Ticked the first Week 6 task in PLAN.md.

**Decisions**
- Kept the existing README.md instead of the create-next-app boilerplate.
- Kept the generated AGENTS.md: `next dev` re-creates it anyway, and it points agents at the bundled Next.js 16 docs.
- No Supabase yet.

**Next**
- Create the Supabase project and env vars, then deploy to Vercel.

## 2026-11-21: Rename to Sorz (week 2 of 5)

**Done**
- Renamed the project from SubTrack to Sorz. The GitHub repo is now github.com/Waleid23/sorz, and the local git remote points to it.
- Updated the name in package.json, package-lock.json, README.md, PLAN.md, CLAUDE.md, this log, and the app's page title and description metadata (replacing the create-next-app placeholder text).

**Next**
- Rename the local project folder (done by hand).
- Create the Supabase project and env vars, then deploy to Vercel.

## 2026-11-21: Connect Supabase (week 2 of 5)

**Done**
- Installed `@supabase/supabase-js` (2.119.2) and `@supabase/ssr` (0.12.7).
- Added `.env.local` with blank `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (filled in by hand, never pasted into chat) and a committed `.env.example` with the same names. `.env.local` is gitignored; added `!.env.example` so the template can be committed.
- Supabase helpers: `src/lib/supabase/client.ts` (browser), `src/lib/supabase/server.ts` (Server Components, Server Actions, Route Handlers), and `src/lib/supabase/proxy.ts` (`updateSession`).
- `src/proxy.ts` (Next.js 16's replacement for `middleware.ts`) calls `updateSession` on every non-static request to keep the login session fresh.
- Lint, format check, typecheck, and build pass; the dev server serves `/` with the env values still blank.

**Decisions**
- Used the new publishable key, not the legacy anon key. The service-role/secret key is not used anywhere yet.
- The proxy uses `supabase.auth.getClaims()` (verifies the JWT) rather than `getSession()`, and forwards the cache-control headers `@supabase/ssr` provides so CDNs don't cache auth cookies.
- The proxy skips Supabase when the env vars are empty, so the app still runs before they're filled in.
- No login redirect yet; that's the "protect routes" task later in Week 7.

**Next**
- Fill in `.env.local`, then add the same two vars in Vercel.
- Login/sign-up pages, then route protection in the proxy.

## 2026-11-21: Env vars and first Vercel deploy (week 2 of 5)

**Done**
- Filled in `.env.local` with the Supabase project URL and publishable key; checked the format and confirmed the Supabase auth API accepts the key (HTTP 200).
- Imported the GitHub repo into Vercel, added `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the project's environment variables, and redeployed.
- Live at https://sorz-eight.vercel.app (returns 200 with the "Sorz" title).
- Ticked the Week 6 "Supabase project + env vars" and "Deploy to Vercel" tasks in PLAN.md.

**Decisions**
- Skipped Vercel's optional Supabase integration: the Supabase project already exists, and the integration would add its own env vars (possibly including the service-role key) that the app doesn't use.

**Next**
- Database schema as SQL migrations, with RLS on every table.
- Phone app shell, seed data, and `toMonthly` / `toYearly` with Vitest tests.

## 2026-11-21: Week 2 of 5 wrap-up

**Done this week**
- Scaffolded the Next.js app (TypeScript, Tailwind, ESLint, Prettier).
- Renamed the project to Sorz.
- Connected Supabase: client helpers, session-refresh proxy, `.env.local` and `.env.example`.
- Added the env vars in Vercel and deployed: https://sorz-eight.vercel.app

Week 2 is done. The goal was to get the project set up, and it is.

**Next (week 3)**
- Database schema with RLS on every table.
- Phone app shell, seed data, and `toMonthly` / `toYearly` with tests.
- Then login and the subscription form.

## 2026-11-26: Database schema and RLS (week 3 of 5)

**Done**
- Added `supabase/migrations/20261126000000_initial_schema.sql`: `profiles`, `subscriptions`, `shared_plans`, `plan_members`, `reminders_sent`, following PLAN.md's data model.
- RLS is enabled on every table in the same migration, with owner-only policies. `plan_members` and `reminders_sent` check ownership through their parent row; `shared_plans` checks that you own both the plan and its subscription.
- Tested the migration in PGlite (in-memory Postgres) with stubbed `auth.users` / `auth.uid()`: 34 checks covering cross-user reads and writes, anonymous access, check constraints, the one-reminder-per-day rule, and cascade deletes. All pass, and the same tests fail when RLS is removed.
- Ticked the schema and RLS tasks in PLAN.md.

**Decisions**
- Categories, cycles and statuses are `text` with `check` constraints instead of Postgres enums, so adding one later is a simple constraint change.
- `subscriptions.name` is not unique; the optional `label` tells several subs of one service apart.
- Seasonal plans store the whole season's price; `season_start_month > season_end_month` means the season wraps the year end (Oct–Jun). Season months are required for seasonal plans and rejected otherwise.
- `user_id` / `owner_id` default to `auth.uid()`, so the app doesn't have to send them.
- `reminders_sent` has no insert policy: only the server-side cron (service role) writes to it. A unique key on (subscription, kind, date) stops duplicate reminders.
- No profile-on-signup trigger yet; that's the Week 7 task.

**Next**
- Apply the migration in the Supabase dashboard (SQL Editor).
- Phone app shell, seed data, and `toMonthly` / `toYearly` with Vitest tests.

## 2026-11-26: Phone app shell (week 3 of 5)

**Done**
- Moved the tab pages into a `src/app/(app)/` route group with its own layout, so the login page (week 7) can live outside it without the nav.
- `BottomNav` (client component): Home, Subs, Calendar, Shared, Settings with inline SVG icons; the active tab is highlighted and gets `aria-current="page"`. Each tab is 75×56px at 375px wide (target ≥ 44px).
- `PageHeader` (sticky title bar) and a `Placeholder` body; placeholder pages at `/`, `/subs`, `/calendar`, `/shared`, `/settings`.
- Root layout: `viewport-fit=cover` plus safe-area padding on the header and nav (iPhone notch and home indicator), and a light/dark `theme-color`.
- Fixed the font: an unlayered `body { font-family: Arial }` in globals.css was overriding Tailwind's `font-sans`, so Geist never loaded.
- Checked with Playwright emulating a 375px phone in light and dark mode: no horizontal scroll, the right tab is highlighted on every page, tapping between tabs and the back button both work. Lint, typecheck, format check, and build pass.

**Decisions**
- The nav is wrapped in `<Suspense>`: with `cacheComponents` on, `usePathname` suspends on dynamic routes like a future `/subs/[id]`. The fallback is the same nav with nothing highlighted.
- Each page renders its own `PageHeader`, so detail pages later can set their own title (and a back button).
- No icon library; five hand-drawn SVGs aren't worth a dependency.

**Next**
- Seed data, then `toMonthly` / `toYearly` with Vitest tests.

## 2026-11-26: Seed data (week 3 of 5)

**Done**
- Added `supabase/seed.sql`: Person 1 (Hulu, Netflix, seasonal NBA League Pass, DashPass, Crunchyroll shared with two friends) and Person 2 (yearly Prime, a Game Pass trial ending in 2 days, three Twitch subs with labels, iCloud+, Spotify). 12 subscriptions, one shared plan, two members, two profiles.
- Created test users `person1@sorz.test` and `person2@sorz.test` in Supabase Auth and ran the seed in the SQL Editor; 12 rows show in `subscriptions`.
- Tested in PGlite first: clear error if the test users are missing, re-running gives the same 12 rows, and another user's data is untouched.

**Decisions**
- There's one Supabase project (no local database), so the seed targets two dedicated test accounts and only ever deletes their rows. Deleting those users removes all seed data.
- Dates are relative to `current_date` so renewals always look upcoming; the seasonal plan bills on the next Oct 1.

**Next**
- `toMonthly` / `toYearly` with Vitest tests.

## 2026-11-26: Cost normalization (week 3 of 5)

**Done**
- `src/lib/costs.ts`: `toMonthly(sub, month)`, `toYearly(sub)`, plus `seasonLength` and `isInSeason`.
- Installed Vitest 5 (`npm test`, `npm run test:watch`; config in `vitest.config.mts`). Bumped `@types/node` from 20 to 24 to match the Node 24 runtime, which Vitest 5 requires.
- 16 tests in `src/lib/costs.test.ts`: every cycle, seasons that wrap the year end (Oct–Jun) and ones that don't, one-month and twelve-month seasons, a season's months adding back up to its price, bad or missing months, and a multi-sub total (three Twitch subs + Prime). Breaking the season-length formula makes 3 tests fail.
- That finishes the Week 6 (scaffold) list in PLAN.md.

**Decisions**
- `toMonthly` takes the calendar month, because a seasonal plan's monthly cost depends on it: in season it's price ÷ season length, off season it's 0. For monthly and yearly plans the month doesn't change the result.
- A seasonal plan's yearly cost is its season price (charged once a year).
- No rounding in the helpers; round only when displaying, so sums don't drift.
- Helpers throw on bad input (missing season months, month outside 1–12) instead of silently returning 0.

**Next**
- Week 7 list: sign up / log in / log out, then protect routes.

## 2026-11-26: Sign up, log in, log out (week 3 of 5)

**Done**
- `/login` and `/signup` pages in a `(auth)` route group (centered card, no bottom nav). Inputs are 48px tall with 16px text so iOS Safari doesn't zoom; email keyboard and password-manager autocomplete hints.
- Server Actions in `src/lib/auth/actions.ts`: `logIn` (`signInWithPassword`), `signUp` (with `emailRedirectTo` = this site's `/auth/confirm`), `logOut`. Forms use `useActionState` for errors and a pending button.
- `src/lib/auth/messages.ts`: form validation (valid email, 8+ character password on sign-up) and Supabase error codes mapped to short messages; raw errors never reach the UI. 6 new tests (22 total).
- `/auth/confirm` route exchanges the email link's code for a session; on failure it sends you to `/login?confirm=failed`, which explains what happened.
- Settings has an Account section (inside `<Suspense>`, since it reads the session cookie) showing the logged-in email and a Log out button.
- Supabase: Site URL set to the Vercel URL; `http://localhost:3000/**` and `https://sorz-eight.vercel.app/**` added to Redirect URLs.
- Tested: Playwright at 375px (wrong password error against the real project, sign-up validation, page links, bad confirmation code, Settings when logged out); logged in and out by hand as `person1@sorz.test`.

**Decisions**
- Email + password only for now; a magic-link option could come during polish.
- Sign-up with "Confirm email" on shows a "check your inbox" message instead of logging straight in.
- Not yet tested end to end: a brand-new sign-up through a real confirmation email (Supabase's built-in email is limited to a few per hour).

**Next**
- Protect routes: redirect logged-out users to `/login` in the proxy.
- Create a profile row when a user signs up.

## 2026-11-26: Protect routes (week 3 of 5)

**Done**
- `src/lib/auth/routes.ts`: `routeDecision(pathname, loggedIn)`. Logged out: every app page goes to `/login`; `/login`, `/signup` and `/auth/*` are let through. Logged in: `/login` and `/signup` go to `/`. 7 new tests (29 total), including look-alike paths such as `/login-help` and `/authx` staying protected.
- The proxy (`src/lib/supabase/proxy.ts`) applies it using the `getClaims()` result it already fetched, and copies refreshed auth cookies and cache-control headers onto the redirect.
- Tested: curl against a production build (all tabs and `/subs/123` redirect to `/login` when logged out; login, sign-up, and the confirm link stay open), and by hand while logged in (home after login, `/login` sends you home, log out then `/subs` goes to `/login`).

**Decisions**
- Next.js 16 calls middleware "proxy"; the PLAN.md task says middleware but it lives in `src/proxy.ts`.
- The proxy only controls which pages open; RLS still protects the data itself.
- No "return to the page you wanted after login" yet; it needs a safe-redirect check and isn't needed for the MVP.

**Next**
- Create a profile row when a user signs up.

## 2026-11-26: Profile row on sign-up (week 3 of 5)

**Done**
- Migration `20261126010000_create_profile_on_signup.sql`: an `after insert` trigger on `auth.users` calls `public.handle_new_user()`, which inserts a `profiles` row (defaults: USD, 3 reminder days, no display name). It also backfills profiles for existing accounts without overwriting the seeded display names.
- Tested in PGlite (7 checks, including that removing the trigger makes the sign-up check fail), then applied in the Supabase SQL Editor. Adding `person3@sorz.test` in the dashboard created its profile row.

**Decisions**
- The function is `security definer` (a brand-new user has no session, so RLS would block the insert) with an empty `search_path` and schema-qualified names, and `execute` is revoked from `anon` / `authenticated` so it can't be called as an API.
- `display_name` starts empty (NULL) rather than being guessed from the email; the app can fall back to the email and let users set a name in Settings.

**Next**
- "Add subscription" form: name, price, cycle, next billing date, category.

## 2026-11-26: "Add subscription" form (week 3 of 5)

**Done**
- `/subs/new` with fields for service name, price (`$9.99` and `1,200` accepted; decimal keypad), billed monthly/yearly (two big radio buttons), next billing date (native date picker), and category (all 8). The Subs tab has an "Add subscription" button and shows "Subscription saved." after a save. `PageHeader` gained an optional back arrow.
- `addSubscription` Server Action re-checks the session, validates with zod (`src/lib/subscriptions/schema.ts`), inserts the row, and redirects to `/subs?added=1`. Errors show under each field, and typed values stay filled in.
- Installed zod 4. 9 new tests (38 total): price parsing, real calendar dates including Feb 29 only in leap years, unknown cycles and categories, and duplicate names allowed.
- Saved the test account's login in `.env.local` (gitignored) so Playwright can test logged-in pages.
- Tested end to end with Playwright at 375px against the real Supabase project: login, empty-form errors, bad price, a valid yearly save, then read the row back through the API as person1 (correct owner; person1 sees only their own 6 rows). The test row was deleted afterwards.

**Decisions**
- Seasonal isn't offered in the form yet; it arrives with its season-month fields in the next task.
- Started using zod now rather than writing throwaway validation; the later "zod validation, empty and loading states" task still covers the rest.
- Price is capped at $10,000 in the form to catch typos (the column allows more).

**Next**
- Seasonal fields, the trial toggle, then the subscription list grouped by category.

## 2026-11-26: Subscription list grouped by category (week 3 of 5)

**Done**
- The Subs tab lists the user's subscriptions grouped by category, in the fixed category order, each with an emoji icon on a tinted circle, a count, and a monthly subtotal. Rows show name, label, Trial / Paused / Cancelled badges, "Renews Dec 8" (or "Trial ends ..."), and price with "/mo", "/yr" or "/season". There's an empty state, an error message, and a loading skeleton; the list streams in behind `<Suspense>` while the rest of the page is prerendered.
- `groupByCategory` (`src/lib/subscriptions/group.ts`) sorts active subs first, then by soonest renewal, then name and label, and totals each group with `toMonthly` for the current month. Paused and cancelled subs are listed last and left out of totals.
- `src/lib/format.ts`: `formatMoney`, `cycleSuffix`, `formatShortDate` (formats in UTC so "2026-12-01" never shows as Nov 30; adds the year when it isn't this year).
- 11 new tests (49 total), passing in both America/Los_Angeles and Asia/Tokyo time zones.
- Tested as person1 with Playwright at 375px in light and dark mode: 3 groups with correct subtotals (Streaming $37.47, Food Delivery $9.99, Sports $12.22 = $109.99 ÷ 9 in season), no horizontal scroll, and a subscription added through the form shows up immediately (test row deleted afterwards).

**Decisions**
- Built the list before the seasonal and trial form fields (PLAN.md order swapped) so saved subscriptions are visible in the app.
- Emoji icons instead of an icon library: colorful, native on phones, no dependency.
- Group subtotals use the current month (UTC), so a seasonal plan counts only in season.

**Next**
- Seasonal fields in the form, then the free-trial toggle.

## 2026-11-26: Seasonal fields in the form (week 3 of 5)

**Done**
- "Seasonal" joined Monthly and Yearly in the add form. Choosing it shows "Season starts" / "Season ends" month pickers, relabels the price "Price for the season" (with a hint), and adds a hint to the billing date. The pickers aren't rendered, or submitted, for other cycles.
- Schema: season months are required for seasonal plans (each missing one gets its own message) and cleared to null for monthly and yearly plans, matching the database constraint. Seasons can wrap the year end (Sep–Jan) or be a single month. 6 new tests (55 total).
- Tested with Playwright as person1: fields appear and disappear with the cycle, missing months and a bad price are all reported together, and a Sep–Jan $350 season saves as seasonal 9→1. The Sports subtotal shows $82.22 ($350 ÷ 5 + $109.99 ÷ 9 in November). Test row deleted.

**Bugs found and fixed**
- zod skipped the season-month check whenever another field (like price) failed to parse, so month errors only showed on a second try. Fixed with the refinement's `when` option.
- React 19 resets a form after its action runs. That snapped the controlled billing-cycle radios back to "Monthly" while the season fields stayed visible, so fixing an error and saving stored a monthly plan. Fixed by submitting through `onSubmit` + `startTransition`, which skips the reset and keeps everything the user entered.

**Noticed**
- iCloud is syncing the Desktop folder (`~/Desktop` is linked into iCloud Drive) and has been creating " 2" copies of files, including in `.next`, where `routes.d 2.ts` broke the typecheck. Removed the copies in `.next`; the untracked " 2" files in the repo are still there.

**Next**
- Free-trial toggle with a trial end date.

## 2026-11-26: Free-trial toggle (week 3 of 5)

**Done**
- Moved the project out of iCloud's Desktop folder to `~/Projects/sorz`, so no more " 2" duplicate files. Git, `.env.local`, and all tests came across fine. Updated the Status section in CLAUDE.md, which still said sign-up was next.
- The add form has a "Free trial" switch (a checkbox with `role="switch"`, the whole 58px row is tappable). Turning it on replaces "Next billing date" with "Trial ends" and adds "What you'll pay once the trial ends." under the price.
- Schema: `is_trial` comes from the checkbox; a trial needs an end date, which is also saved as `next_billing_date` (the first charge), the same way the seeded Game Pass trial is stored. Non-trials save `trial_end_date` as null. Missing-date errors show alongside other errors on the first try. Impossible dates now say "Choose a real date." instead of "Choose the next billing date." 8 new tests (63 total), including Feb 29 in leap and non-leap years and a seasonal trial.
- Tested with Playwright (Chrome, 375px, light and dark) as person1: the fields swap with the switch, price and end-date errors show together, the switch, cycle, and name survive an error, and a yearly trial saves with `is_trial = true` and `trial_end_date = next_billing_date = 2026-12-10`. The list shows the Trial badge and "Trial ends Dec 10". Test row deleted.

**Decisions**
- One date for trials instead of two: the first charge is the day the trial ends, so asking for both would invite mismatches.
- Trial end dates in the past are allowed (same 2000–2100 range as other dates), so an old trial can be entered after the fact. Week 8's trial actions handle converting or cancelling.
- Trials still count toward category subtotals at their after-trial price. Whether a trial should count before it converts is left for the Week 8 dashboard and trials work.

**Noticed**
- In dark mode, the native date picker's calendar icon is dark on a dark background (both date fields, not new). A `color-scheme: dark` on the inputs would fix it during polish.

**Next**
- Edit and delete a subscription; mark it as cancelled or paused.

## 2026-11-26: Edit, delete, pause, and cancel (week 3 of 5)

**Done**
- Rows in the Subs list are now links (with a chevron) to `/subs/[id]`, an edit page that reuses the add form filled in with the saved values. The edit form adds a Status choice (Active / Paused / Cancelled) with a note that paused and cancelled subs don't count toward spending.
- Delete button at the bottom of the edit page asks for confirmation first ("Delete Twitch (streamerA)?", with "Keep it" focused) and suggests Paused or Cancelled as the alternative.
- One `saveSubscription(id | null)` Server Action handles add and edit; `deleteSubscription(id)` handles delete. Both re-check the session, reject malformed ids, and use `.select("id")` to tell "saved" from "not found" (RLS hides other users' rows). After saving, `/subs` shows "Changes saved." or "Subscription deleted."
- The edit page reads `params` and the database inside `<Suspense>` (Cache Components) and shows Next's not-found page for unknown or malformed ids.
- Renamed `newSubscriptionSchema` to `subscriptionSchema` (it covers editing now) and moved the form to `src/app/(app)/subs/subscription-form.tsx`. Added `status` to the schema (defaults to active, so the add form doesn't send it) and `toFormValues` (`src/lib/subscriptions/form-values.ts`). 6 new tests (69 total), including that saving an unchanged monthly, seasonal, or trial sub gives back the same row.
- Tested with Playwright (Chrome, 375px, light and dark) as person1 on a throwaway row: tap a row, every field is filled in, bad price keeps the edits, saving turns a trial off and pauses it ($17.99, Paused badge, label untouched in the database), unknown and malformed ids show not found, "Keep it" cancels, delete removes the row from the list and the database. No console errors. Re-ran the trial test too.

**Bugs found and fixed**
- The dev server logged "encountered the unstable value `Date.now()` while prerendering" on `/subs` (already there before this change) and on the new edit page. Supabase checks token expiry with `Date.now()`; Next.js 16 wants such code marked request-time only. Fixed with `await connection()` in the server `createClient()`, which covers every page that reads the database.

**Decisions**
- Status lives in the edit form rather than separate quick buttons: one place to change things, and fewer actions to build. Quick actions could come with polish.
- The label isn't in the form yet, so editing leaves it untouched; the label field is the next task.

**Next**
- "Duplicate" action and an optional label field (multiple Twitch subs).

## 2026-11-26: Label field and Duplicate (week 3 of 5)

**Done**
- Pushed the trial toggle and edit/delete commits; Vercel deploys from `main`.
- "Label (optional)" field under Service in the add and edit forms, with a hint about telling several subs of one service apart. Trimmed; blank saves as null; up to 100 characters (matching the column).
- "Duplicate" button on the edit page opens `/subs/new?from=<id>`: the add form filled in from that subscription with the label cleared and status active, plus a "Copied from Twitch (streamerA). Add a label to tell them apart." note. Nothing is saved until you press Save. A malformed or unknown `from` just gives a blank form.
- `getSubscription(id)` (`src/lib/subscriptions/queries.ts`) is shared by the edit and add pages; `toDuplicateValues` builds the copy. The form skeleton and load-error message moved to `src/app/(app)/subs/form-skeleton.tsx`.
- 4 new tests (73 total): label optional, trimmed, 100-character limit, and duplicate values.
- Tested with Playwright at 375px as person1: the edit form shows the label; Duplicate copies name, price and date but not the label or status; a price error keeps the new label; saving gives two rows ("streamerA" still paused, "streamerB" active) in the list and the database; tapping "Add subscription" afterwards gives a blank form; clearing a label saves null. Re-ran the trial and edit tests (all pass). No console errors or server warnings.

**Decisions**
- Duplicate opens a pre-filled form instead of copying straight to the database, so you can give the copy its label before saving and nothing half-finished gets created.
- `/subs/new` now reads the URL, so the form streams in behind `<Suspense>` with a skeleton (it shows for a moment).

**Noticed**
- Next.js 16 keeps the previous page mounted but hidden after navigating (so two `#name` inputs can exist at once). The app behaves correctly; Playwright tests need `:visible` locators.

**Next**
- Quick-add presets for common services, then the zod validation, empty and loading states pass.

## 2026-11-26: Quick-add presets (week 3 of 5)

**Done**
- Pushed the label/Duplicate commit.
- "Quick add" row at the top of the add form: 16 chips (Netflix, Hulu, Disney+, YouTube Premium, Crunchyroll, Twitch, Spotify, Apple Music, DashPass, Uber One, Xbox Game Pass, PlayStation Plus, Amazon Prime, iCloud+, Google One, NBA League Pass) in a sideways-scrolling row, each with its category emoji. Chips are 44px tall; the page itself doesn't scroll sideways.
- Tapping a chip fills in the name, category and billing cycle (NBA League Pass also gets an Oct–Jun season), highlights the chip, and puts the cursor in Price (or Label for Twitch). Not shown on the edit page or when duplicating.
- Presets live in `src/lib/subscriptions/presets.ts`. 4 new tests (77 total): the services users named are there, names are unique, categories and cycles are valid, each preset passes the form schema once a price and date are added, and only seasonal presets have season months.
- Tested with Playwright at 375px (light and dark): Netflix, Prime, NBA League Pass, then Spotify (season fields go away), and a Twitch preset saved with a label; values survive a validation error; no presets on edit or duplicate; no console errors. Re-ran the trial, edit and duplicate tests (all pass).

**Decisions**
- Presets leave the price blank: prices differ by plan (Netflix has several tiers) and change often, and a stale number would quietly make totals wrong. Easy to add typical prices later if wanted.
- Prime defaults to yearly; it can be switched to monthly in the form.

**Next**
- Last Week 7 task: the zod validation, empty and loading states check (mostly in place already).

## 2026-11-26: Validation, empty and loading states (week 3 of 5)

**Done**
- Pushed the presets commit.
- Audited the task: the subscription forms already validate with zod on the server (add, edit, delete), the Subs list has empty, error and loading states, every data read has a `<Suspense>` skeleton, and every submit button has a pending label. Two gaps found and fixed:
  - Sign-up validation was hand-written and had no upper password limit, so a password over 72 bytes (Supabase's bcrypt limit) got "Something went wrong." It now uses zod (`z.email()`, 8+ characters, at most 72 bytes) and says "Password must be 72 characters or fewer." 2 new tests (79 total), including emoji passwords (4 bytes each).
  - On a phone, tapping Save at the bottom of the subscription form could put the error off screen (e.g. on Service at the top), so nothing seemed to happen. After a failed save the form now focuses and scrolls to the first field with a problem.
- Tested with Playwright at 375×667: a 73-character sign-up password shows the new message (no account created); an empty form saved from the bottom jumps to Service; a form missing only the date jumps to the date. Re-ran the trial, edit, duplicate and presets tests (all pass).
- That finishes the Week 7 list. Updated CLAUDE.md's status.

**Noticed**
- A one-off hydration warning in a test run came from Playwright hiding the text cursor for a screenshot before React hydrated (it adds `caret-color: transparent`), not from the app. Screenshots in the tests now use `caret: "initial"`; three clean re-runs.

**Decisions**
- Error boundaries (`error.tsx`) and the 404 page stay with the Week 9 "error handling and toasts; 404 page" task.

**Next**
- Week 4 list, starting with the renewal date math (moving past dates forward by cycle, skipping off-season months) and its tests, since the dashboard, calendar and "upcoming" list all depend on it.

## 2026-11-26: Week 3 of 5 wrap-up

**Done this week**
- Database schema with RLS, seed data, phone app shell, `toMonthly` / `toYearly`.
- Email + password accounts, route protection, profile on sign-up.
- Subscriptions: add (presets, monthly / yearly / seasonal, free trial, label), list by category, edit, duplicate, pause / cancel, delete. 79 unit tests.
- Moved the project out of iCloud to `~/Projects/sorz`.
- Renamed PLAN.md's task lists to the five-week schedule (Weeks 2–3, 3, 4, 5).

Week 3 is done: 21 of 37 core tasks (about 57%).

**Next (week 4)**
- Renewal date math with tests (month-end, leap years, off-season), then the dashboard totals, category chart, "upcoming in 7 days", calendar view, and trials section.


## 2026-11-26: Repeatable row-level security test (week 3 of 5)

Feedback asked how row-level security (RLS) on subscriptions is tested. The earlier PGlite check (34 checks, see the schema entry) ran from a temporary folder and was never committed, so it couldn't be re-run or shown. Replaced it with a test that lives in the repo and runs against the real database.

**How the test works** (`scripts/test-rls.mjs`, run with `npm run test:rls`)
- Logs in as two test users through the same public API the app uses (publishable key, no admin key): A = person1, B = person2, plus a logged-out client. Both logins come from `.env.local`.
- A and B each create a throwaway subscription named "ZZ RLS check".
- Control checks: A can read and edit their own row. This makes sure the test can't pass just because nothing works at all.
- Then B and the logged-out client try to break the rules:
  - read A's row by its id → gets 0 rows
  - list all subscriptions → B sees only B's rows (and A only A's)
  - edit A's row → 0 rows changed; A confirms the price didn't change
  - change their own row's owner to A → blocked by Postgres (error 42501)
  - delete A's row → 0 rows deleted; A confirms it still exists
  - create a row in A's name → blocked (42501)
  - logged out: read → 0 rows; create → blocked; edit → 0 rows changed
- Deletes its test rows at the end, even if a check fails, and exits with an error if any check fails.

**Results**
- All 12 checks pass (person1 sees 6 rows, person2 sees 8, none belonging to the other).
- To prove it can catch a leak, ran it with "B" set to person1 as well (the same person, so access is allowed): the 5 cross-user checks failed as expected. RLS can't be switched off on the live database to test that way, so this stands in for it.

**Also**
- Added `TEST_USER2_EMAIL` / `TEST_USER2_PASSWORD` to `.env.local` (gitignored) and blank test-account lines to `.env.example`.

**Next**
- Week 4 list, starting with renewal date math. When shared plans are built (week 5), extend the RLS test to `shared_plans` and `plan_members`.

## 2026-12-06: Renewal date math (week 4 of 5)

**Done**
- `src/lib/renewals.ts`: `nextRenewal(sub, today)`, `renewalsBetween(sub, from, to)` (for the calendar and "upcoming" list), `addMonths`, `daysBetween`, `daysInMonth`, `isLeapYear`, and `todayISO()`.
- Dates stay "YYYY-MM-DD" strings handled as year/month/day numbers, so time zones and daylight saving can't shift them.
- Every renewal is counted from the saved `next_billing_date`, not chained from the last one, so a bill on the 31st goes Jan 31 → Feb 28 → Mar 31 (no drift to the 28th). Short months clamp to their last day; Feb 29 only in leap years.
- 21 new tests (102 total): month-end, leap years (including the 2100/2000 century rules), year-end, daylight-saving weeks, "due today" counts, nothing before the saved date, seasonal never renewing off-season, and Los Angeles vs UTC "today". Breaking the month-end clamp fails 6 tests; making "due today" not count fails 4.
- The Subs list now shows each sub's real next renewal and sorts by it (`groupByCategory` takes `today`; its monthly totals use the same day's month instead of the UTC month). Checked against person1's real data: Crunchyroll (saved Dec 5) shows Jan 5, DashPass (Nov 28) shows Dec 28, Hulu (Nov 30) shows Dec 30. No console errors or server warnings.

**Decisions**
- Seasonal plans are charged once per season, so they renew yearly on their billing date; "skip off-season months" is covered by never stepping in months.
- Next renewals are worked out on every read; the saved date is never rewritten, so nothing needs a background job to stay correct.
- "Today" uses America/Los_Angeles (`APP_TIME_ZONE`) until users can set a time zone; on UTC the evening in Seattle would already be tomorrow.
- Trials whose end date has passed still show "Trial ends <date>"; the trials section and "Convert to paid" / "Cancelled before charge" will handle them.

**Problem: Supabase paused the project**
- After 10 days with no activity (Nov 26 → Dec 6), the free-tier project was paused and its address stopped resolving, so the live site couldn't log in or load data. Restored by hand in the Supabase dashboard; data and test users were intact (`npm run test:rls` passed).
- The week 5 daily cron will keep it active. Until then it can pause again after about a week of no use, so check before demos.

**Next**
- Dashboard: monthly and yearly totals, then spending by category and "upcoming in the next 7 days".

## 2026-12-06: Dashboard totals (week 4 of 5)

**Done**
- Home tab: a "Spending in December" card with the monthly total, the yearly total, and how many subscriptions count. If any free trials are running it adds "+$19.99/mo once your free trial ends" (or "once your 2 free trials end"). Empty state with an "Add your first subscription" button, a loading skeleton, and an error message.
- `src/lib/subscriptions/spending.ts`: `isActive`, `inTrial(sub, today)`, `countsTowardTotals(sub, today)`, and `summarizeSpending(subs, today)`, all through `toMonthly` / `toYearly`. The monthly figure uses today's month, so seasonal plans count only in season.
- The Subs list's category subtotals follow the same rule now (free trials left out until charged), so they add up to the dashboard figure. Paused and cancelled subs are still dimmed and sorted last.
- `listSubscriptions()` in `queries.ts` is shared by the dashboard and the Subs list.
- 6 new tests (108 total): trials count from their end date (the first charge) on, an ended-but-not-cancelled trial counts, paused and cancelled never count, three Twitch subs all count, seasonal in and out of season, and the group subtotal with a trial.
- Tested with Playwright at 375px (light and dark) as person1 against totals worked out separately in the test: $59.68 this month ($15.49 + $9.99 + $11.99 + $9.99 + $109.99 ÷ 9), $679.51 a year, 5 subscriptions. The Subs subtotals ($37.47 + $9.99 + $12.22) add up to the same. A temporary 9-day trial showed "+$19.99/mo once your free trial ends" without changing the total; deleted afterwards. No console errors or server warnings. The empty state wasn't checked in the browser (no empty test account with a known password).

**Decisions**
- Free trials don't count toward totals until they're charged (decided with the user); what they'd add is shown on its own line.
- A trial counts as paid from its end date on, because that's the day it's first charged, unless it's marked cancelled.

**Next**
- Spending by category chart, then "Upcoming in the next 7 days".

## 2026-12-06: Spending by category (week 4 of 5)

**Done**
- "By category · this month" card under the dashboard totals: ranked horizontal bars, largest first, one per category that costs something this month. Each row prints the category, amount and share (e.g. "Streaming $37.47 63%"), so it reads as a list too and needs no hover; bars are scaled to the largest category.
- `spendingByCategory(subs, today)` in `spending.ts`, through `toMonthly` with the same rules as the totals (no free trials until charged, no paused/cancelled, seasonal only in season). Ties keep the fixed category order. 4 new tests (112 total).
- Tested with Playwright at 375px, light and dark, as person1 (Streaming $37.47, Sports $12.22, Food Delivery $9.99 = $59.68) and person2 (5 categories = $64.52): largest first, amounts add up to the dashboard total, shares to ~100%, bar lengths proportional, no sideways scroll, no console errors.

**Decisions**
- Ranked bars in one color instead of a donut or a color per category (following the dataviz guidance): categories aren't an order, so a color each would only repeat the labels, and bars on one baseline are easier to compare. The emoji and name carry identity.
- Bar colors indigo-600 (light) and indigo-400 (dark), validated with the dataviz palette checker against the card surfaces (white, zinc-900): both pass the lightness, chroma and 3:1 contrast checks.
- person2's Game Pass trial ended on Nov 28 without being cancelled, so it now counts as paid and leads Gaming.

**Next**
- "Upcoming in the next 7 days" on the dashboard.

## 2026-12-06: Upcoming in the next 7 days (week 4 of 5)

**Done**
- "Coming up · next 7 days" card on the dashboard, between the totals and the category chart. Each row shows the name and label, when ("Today", "Tomorrow", "Tue, Dec 8"), and the amount actually charged with its cycle ("$15.49/mo", "$109.99/season"). A free trial's end shows in amber as "Free trial ends Tue, Dec 8". Rows are 60px tall and open the subscription's edit page. Empty state: "Nothing renews in the next 7 days."
- `upcomingCharges(subs, today, days = 7)` (`src/lib/subscriptions/upcoming.ts`): every charge from today through 7 days out (both included) using `renewalsBetween`, so stale saved dates roll forward. Trials are included (their end date is the first charge); paused and cancelled subs aren't. Same-day charges sort by name, then label.
- `addDays` in `renewals.ts` and `formatWhen` in `format.ts`.
- 9 new tests (121 total): window edges (today and exactly 7 days out in, 8 out), stale monthly and yearly dates, a trial's first charge vs. a later renewal, paused/cancelled left out, three-way same-day ordering, month and year ends, a 31st bill landing on Feb 28, and a seasonal plan only in its charge week.
- Tested with Playwright at 375px, light and dark, as person1 with two temporary rows (a trial ending in 2 days and a cancelled sub due tomorrow): Netflix (Dec 8) and the trial are listed, the cancelled sub and renewals outside the week aren't, the total stays $59.68, tapping Netflix opens its edit page, no console errors. Temporary rows deleted.

**Decisions**
- Rows show the real charge amount (the price), not a monthly share: this card answers "what am I about to pay", not "what does it cost per month". No "due this week" sum, since every total in the app goes through `toMonthly` / `toYearly`.
- The window includes today and the day exactly a week out, so something renewing next Tuesday shows on this Tuesday.

**Noticed**
- In a test script, inserting several rows at once where one row leaves out a column makes supabase-js send null for it instead of the default (`status` failed its not-null check). The app inserts one row at a time, so it isn't affected.

**Next**
- Calendar view, then the trials section and trial actions.

## 2026-12-06: Calendar view (week 4 of 5)

**Done**
- Calendar tab: a Sunday-first month grid with up to three dots per renewal day (amber for a free trial ending, then "+"), previous/next month arrows (44px), the month's renewal count, and "Back to today" when viewing another month. Past days are dimmed; today has a ring. Tapping a day lists what renews (name, label, "Renews" or "Free trial ends", amount); rows open the subscription. Today is selected to start; other months start on their first renewal day.
- Months are links (`/calendar?month=2027-01`), so the back button and sharing a month work; a bad `?month=` falls back to this month. The grid and day selection are a client component, so tapping days is instant; the charges are worked out on the server.
- `src/lib/calendar.ts`: `monthGrid`, `firstDay`, `lastDay`, `monthOf`, `monthParam`, `parseMonthParam`, `shiftMonth`. `chargesBetween(subs, from, to)` in `upcoming.ts` is now shared by the calendar and the "coming up" card.
- 7 new tests (128 total): months needing 4, 5 and 6 weeks, leap Februaries, year-end month shifts, and invalid `?month=` values.
- Tested with Playwright at 375px, light and dark, as person1: December shows Crunchyroll (Dec 5), Netflix (Dec 8), DashPass (Dec 28) and Hulu (Dec 30); January shows the same four rolled forward; NBA League Pass appears on Oct 1, 2027 and not in August; November shows nothing before the Nov 26 saved dates; day cells are 45×48px with no sideways scroll; tapping a row opens Netflix. No console errors or server warnings.

**Decisions**
- Nothing is shown before a subscription's saved date, since earlier charges aren't known (so November only shows Nov 28 and Nov 30).
- No money totals on the calendar; it shows when things renew and how many, while spending totals stay on the dashboard.

**Next**
- Trials section (days left, under-3-days highlighted), then "Convert trial to paid" / "Cancelled before charge".

## 2026-12-06: Free trials section and actions (week 4 of 5)

**Done**
- "Free trials" card on the dashboard, under the totals, shown when any trial needs a decision. Each trial shows days left ("9 days left", "Ends tomorrow", "Ends today") and its price afterwards ("then $19.99/mo"). Trials ending in under 3 days are highlighted in amber with a warning sign. Trials whose end date passed without a decision show "Ended Nov 28. Did you keep it?" (person2's Game Pass).
- Two buttons per trial (44px): "Keep it" converts it to paid (`is_trial` false, end date cleared, next billing date kept) so it counts toward spending; "I cancelled it" marks it cancelled before the charge so it never counts. Each has a screen-reader description of what it does. The `resolveTrial` Server Action re-checks the session and id, only updates rows that are still active trials (a double tap is harmless), and calls `refresh()` so the dashboard updates in place.
- `trialsNeedingAttention(subs, today)` (`src/lib/subscriptions/trials.ts`). 4 new tests (132 total): days left and the under-3-days flag (0, 1, 2 flagged; 3 not), ended trials sorted first, leap-day counting, non-trials and paused/cancelled trials left out.
- Tested with Playwright at 375px, light and dark: person2 sees Game Pass as ended and asking; with two temporary trials on person1 (ending tomorrow at $10, in 9 days at $7), only the first is highlighted, "Keep it" moves the total from $59.68 to $69.68 (6 subscriptions) and the database shows it converted, then "I cancelled it" removes the second without changing the total, and the card disappears. No console errors. Temporary rows deleted. `npm run test:rls` still passes.
- That finishes the Week 4 list. Updated CLAUDE.md's status.

**Decisions**
- Button labels are "Keep it" and "I cancelled it" (the PLAN.md wording, "Convert trial to paid" / "Cancelled before charge", is in their screen-reader descriptions); the longer labels don't fit two buttons side by side at 375px.
- An ended trial with no decision counts toward spending (it was probably charged), and the card keeps asking until it's settled.
- A cancelled trial stays marked as a trial, so its history shows it never turned paid.

**Next**
- Week 5 list: shared plans and splits, reminder settings and the daily reminder email (Resend + Vercel Cron), then polish.

## 2026-12-06: Week 4 of 5 wrap-up

**Done this week**
- Renewal date math with tests (month-end, leap years, year-end, daylight saving, seasonal); the Subs list shows real next renewals.
- Home dashboard: monthly and yearly totals, free trials with Keep it / I cancelled it, coming up in the next 7 days, spending by category.
- Calendar tab: month grid with renewal dots; tap a day to see what renews.
- Repeatable row-level security test (`npm run test:rls`), written up in both logs after feedback.
- 132 unit tests.

Week 4 is done: 29 of 37 core tasks (about 78%).

**Before show and tell**
- Supabase pauses the free project after about a week of no use (it happened Nov 26 → Dec 6). Open the live site the day before to check it still loads data; restore it in the Supabase dashboard if not.
- person2's Game Pass trial is waiting on a decision; a good live demo of the trials card (the change is permanent).

**Next (week 5)**
- Create a free Resend account (needed for reminder emails).
- Shared plans and splits, reminder settings and the daily reminder email (Vercel Cron + Resend), then polish: accessibility, real-phone checks, error handling and a 404 page, README with screenshots.

## 2026-12-08: Week 5 scope change: no reminder emails

**Decision**
- Cut reminder emails (Resend + Vercel Cron) and the reminder settings from week 5; moved them to the stretch goals.
- Why: the dashboard already shows what renews in the next 7 days and which free trials are about to end, and the email setup (a Resend account, extra secrets in Vercel, a daily job using the service-role key) is a lot of extra moving parts for the last week.
- Tradeoff: the app can only warn people when they open it, not someone who forgets to check it.
- Updated PLAN.md (goals, stack, risks, Week 5 list, definition of done) and CLAUDE.md. The `reminders_sent` table and `reminder_days_before` column stay in the database, unused, for the stretch goal.

**Next**
- Week 5 list: shared plans and splits, then polish (accessibility, real-phone checks, error handling, 404 page, README with screenshots).

## 2026-12-08: Shared plans

**Done**
- Split math in `src/lib/shared/split.ts`, worked out in whole cents so every split adds up to the price exactly. Even split: friends' shares round down to the cent and you cover the leftover pennies ($11.99 three ways: $3.99, $3.99, you $4.01). Custom split: each person pays their amount, you pay the rest.
- "Paid" lasts until the next charge: Mark paid saves the subscription's next renewal as `paid_through_date`, and on that day they owe again. Paying on a renewal day covers until the renewal after.
- Shared tab: "Owed to you" total and list, one card per plan (what you pay, each person's share, Owes you / Paid · next due Jan 5, Mark paid / Undo), and "Split a subscription" to pick one. Paused, cancelled, and still-free trial plans show "nothing due".
- Split form (`/shared/[id]`, also linked from each subscription's edit page as "Split with friends"): add and remove people, Evenly / Custom amounts (switching to custom fills in the even amounts), live "You pay $X" preview that warns when shares add up to more than the plan, Stop sharing (with a confirm). Saving keeps people's paid status.
- Home: "Owed to you" card, and totals and the category chart now count only your share, with a Your share / Full price toggle. The Subs list subtotals count your share too; shared rows show a Shared badge, the full price, and "you pay $4.01".
- `npm run test:rls` now also checks shared plans and members (7 new checks, 19 total): B can't see, mark paid, add to, remove from, or create shared plans on A's subscriptions, and a logged-out visitor sees none.
- 38 new unit tests (170 total): splits always add up (including tiny prices), custom leftovers without floating-point errors, paid-through dates (renewal day, month-end, leap year, seasonal), who owes (paused/cancelled/trial plans skipped), and the form checks.
- Tested with Playwright at 375px, light and dark, on person1: mark paid / undo on Jordan (database checked), a temporary $11.99 plan split evenly then custom (over-the-price error, removing and adding people, Stop sharing), and the totals ($51.70/mo with your share, $59.68 full price). No console errors. Temporary rows deleted and Jordan/Sam put back as seeded.

**Decisions**
- You (the owner) cover the leftover cents on an even split, so friends never pay more than you.
- The "Coming up" list still shows full prices, since that's what actually gets charged to your card.
- Full price vs. your share is a link toggle (`/?price=full`) rather than a saved setting, so it's one tap and nothing to configure.
- Saving a split takes a few separate database steps (no transaction). If one fails, the error says to try again, and saving again finishes the job.

**Next**
- Polish (accessibility, real-phone check), error handling and a 404 page, README with screenshots, final deploy.

## 2026-12-08: New Home design, no more emojis

**Done**
- Made three Home layout drafts (clean cards, dark header + timeline, tiles) to compare; picked C, "Tiles".
- Home now follows it: no top bar, a "Your subscriptions" heading with a + button, the month's total in a purple tile (with the Your share / Full price switch), Per year and Owed to you tiles, "Renewing soon" as a grid of tiles (each subscription's next charge, soonest first; anything in the next 7 days is outlined, so the old "Coming up" list is folded in), "Who owes you" with Mark paid buttons right on Home, then free trials (when there are any) and the category chart. Grey background with white tiles, in light and dark.
- Emojis are gone: each subscription shows a letter badge colored by category (N for Netflix), category headings and the chart use line icons in the same style as the bottom tabs, and the quick-add chips are plain names. New components: `ServiceBadge` and `CategoryIcon` in `src/components/`.
- Subs list rows got the letter badges; the billing cycle moved under the price so long names fit at 375px.
- Settings: removed the "Reminder settings will show here" box (reminder emails were cut).
- `nextCharges` in `upcoming.ts` (one charge per subscription, soonest first), with tests; 182 unit tests in total.
- Checked with Playwright at 375px, light and dark: totals, the toggle, tiles in the right order, Mark paid from Home updating the owed tile. No console errors.

**Decisions**
- Letter badges instead of real logos: logos are other companies' trademarks, and badges work for any service name.
- Kept the category chart and the free-trial card on Home even though draft C didn't show them, since they're Week 4 features.
- The Home button says "Mark paid" rather than the draft's "Paid", so it doesn't read like a status.

## 2026-12-08: Brand logos

**Done**
- Known services now show their real logo (white or black on the brand color) instead of a letter: `src/lib/subscriptions/logos.ts` matches the name ("iCloud+", "Uber One", "DashPass", "PS Plus" all work) against 32 services from Simple Icons, bundled in the app. 12 of the 16 quick-add services have one; Hulu, Disney+, Xbox Game Pass and Amazon Prime aren't in Simple Icons (those companies asked to be left out), so they and any unknown name keep the letter badge.
- 19 new tests (201 total): every quick-add service checked, name variations, unknown names not guessed, and white-vs-black glyph picked by contrast (black on Spotify green).

**Decisions**
- Bundled logos rather than fetching website icons from Google's icon service: no outside requests, so nobody learns which services a user pays for, and it works offline. The tradeoff is the 4 missing brands.
- Logos are trademarks of their owners, shown only to label the service; the README will say so. Simple Icons itself is CC0.

## 2026-12-08: Every tab matches Home

**Done**
- The whole signed-in app now has Home's look: grey background with white rounded tiles (no borders), in light and dark.
- Subs, Calendar, Shared and Settings open with the same big heading as Home (`TabHeading` in `src/components/tab-heading.tsx`) instead of a top bar. Subs and Shared get Home's round + button (add a subscription, split a subscription), which replaced their full-width buttons. Sub-pages (add, edit, split) keep the top bar with a back arrow, now grey to match.
- Settings: the account section sits in a white tile.
- Contrast: grey text went from zinc-500 to zinc-600, since zinc-500 drops to 4.4:1 on the grey background (needs 4.5:1); fixed two labels that had no dark-mode color. Loading placeholders and hover colors darkened so they still show on grey.
- Checked every screen at 375px in light and dark, and re-ran the Home and shared-plan browser tests: all pass, no console errors.

## 2026-12-08: Error pages, 404 and toasts

**Done**
- 404 page for any address that doesn't exist (`src/app/not-found.tsx`), and an in-app "Couldn't find that" page with the bottom bar for a deleted or someone else's subscription or plan (`src/app/(app)/not-found.tsx`).
- "Something went wrong" pages (`error.tsx` in the app and at the root) with Try again (Next.js 16's `retry()`, which re-fetches the page) and Go to Home. They say "your data is safe", and mention the connection if the phone is offline; the real error only goes to the console.
- The green "saved" banners are now toasts: they slide up above the bottom bar, go away after 4 seconds or on ×, are announced by screen readers, and take the `?added=1`-style flag out of the URL so a refresh doesn't show them again.
- Tested with Playwright in light and dark: unknown address gives a real 404 status, a made-up subscription id shows the in-app page, a temporary page that throws shows the error page (then deleted), and the toast appears, leaves the URL, disappears, and doesn't come back on refresh.

## 2026-12-08: Accessibility check

**Done**
- Ran axe (the standard automated accessibility checker, WCAG 2.2 AA plus best practices) on all 12 screens in light and dark, 24 runs. It found 2 problems, both low contrast, now fixed: Home's "Full price" button (white on see-through purple, 4.39:1, now solid dark indigo) and the sign-up password hint in dark mode (4.1:1, now zinc-400). Re-run: 0 problems on every screen.
- Keyboard check: tabbed through Home, Subs, Add, Calendar, Shared and Settings; every stop (101 in all) shows a visible focus outline, including the hidden radio buttons, which show it on their styled label.
- Already in place from earlier weeks: real labels on every input, errors linked to their fields and focused after a failed save, 44px tap targets, screen-reader text on icon buttons, live regions for toasts and errors, and motion only when the phone allows it.

**Still to do**
- Check on real phones (iOS Safari, Android Chrome): needs the user's phone.

## 2026-12-08: README

**Done**
- Wrote the README: what Sorz does, the live link, six screenshots (taken from the production build at 375px; Home also in dark mode, in `docs/screenshots/`), the stack, the main decisions (costs through `toMonthly`/`toYearly`, calendar-day dates, splits in whole cents, row-level security, logos without tracking), how to run the tests and the app locally, the project layout, known limits (no reminder emails, Supabase pausing, missing logos, USD only), and credits with the trademark note for the logos.
- Checked the README's facts against the repo: 201 unit tests, 19 security checks, Node 20.9+, Tailwind 4.

**Next**
- The user checks the live app on a real phone; then the polish item is done and the MVP is finished.

## 2026-12-08: Confirmation link message fix

**Problem (found by the user signing up with a real email):** tapping the confirmation link showed "That confirmation link didn't work", but logging in with the same account then worked. Supabase had confirmed the email; only the automatic login after it failed. That step swaps a one-time code for a session, and only works in the browser that signed up (it keeps the other half of the code in a cookie), so opening the link from a mail app or another browser fails it.

**Fix**
- `/auth/confirm`: if the link has a code but the swap fails, the email is already confirmed (Supabase only sends a code after confirming), so the login page now says "Your email is confirmed. Log in to get started." The "didn't work" message is kept for links Supabase couldn't confirm (expired or already used).
- `/auth/confirm` also accepts Supabase's other link format (`token_hash` + `type`), which logs in from any browser, in case the email template is switched to it later.
- Tested the three outcomes in the browser (code from another browser, expired link, bad token).

## 2026-12-08: MVP done

- The user checked the live app on their phone and it looks good, which was the last Week 5 task. Every core task in PLAN.md is ticked; what's left are the stretch goals.

## 2026-12-08: Installable app and automatic checks (stretch)

**Done**
- **Installable (PWA).** `src/app/manifest.ts` (name, colors, icons, opens full screen) and a new app icon: a white "S" on the Home tile's indigo (`src/app/icon.svg` for the browser tab, `apple-icon.png` for iPhone, 192/512 and a maskable 512 in `public/` for Android). The default Next.js favicon is gone. iPhone tags come from `appleWebApp` in the root layout, and the light theme color now matches the grey page.
- **Offline.** `public/sw.js` (registered only in production builds): app files come from the cache first; pages from the network first, saved as you open them, with the saved copy or a new `/offline` page when there's no connection. Pages with `?saved=1`-style flags, login screens and the email link aren't saved. Saved pages are deleted after logging out (by the worker when it sees /login, and by `ClearSavedPages` on the login and signup pages, since logging out is a client-side navigation the worker doesn't see). `/sw.js` is served with no-cache so updates reach phones.
- Turned on Next's `experimental.useOffline`: taps and tab switches made offline wait and finish when the connection returns, and `OfflineBanner` shows "You're offline" above the nav.
- **Install Sorz tile in Settings**: an Install button where the browser offers one (Chrome, Edge, Android; the event is caught early in `src/lib/pwa/install-prompt.ts`), Share → Add to Home Screen steps on iPhone and iPad, and a note once installed.
- `/offline` is open without logging in (`routes.ts`, with tests), and the proxy skips `/sw.js` and `/manifest.webmanifest`.
- **GitHub Actions CI** (`.github/workflows/ci.yml`): `npm ci`, lint, formatting check, type check, unit tests and build on Node 22 for pushes and pull requests to main. Placeholder Supabase values let the build run without secrets; `test:rls` stays local. Ran Prettier on the 7 files that had drifted so the formatting check passes. README badge added.
- Checked in a production build with Playwright: the service worker takes control and saves pages; with the network off, Home reloads with its numbers, an unopened page shows the offline page, a tab switch shows the banner; Chrome reports no install problems (other than the test browser being incognito); logging out removes the saved pages. axe: 0 problems on the offline page and the Settings tile (iPhone), light and dark. 203 unit tests pass.

**Next**
- After pushing: confirm the first CI run is green on GitHub, and try Add to Home Screen on the user's phone.

## 2026-12-08: Installed on a phone

- The first GitHub Actions run passed, and the user added Sorz to their phone's home screen from the live app: it works. The project is done for now; anything more comes from the stretch goals in PLAN.md.

## 2026-12-16: Demo video

**Done**
- `demo/` makes the 1–2 minute demo video for the class assignment. `record.mjs` uses Playwright to walk through the live site at phone size (log in, Home with the share/full price switch, Subs, adding a subscription with presets and a seasonal plan, Calendar, Shared with mark paid and undo, the split editor, dark mode, Settings), with a dot showing each tap. It saves the recording and each caption's start time. `build.mjs` uses ffmpeg to put the phone beside the captions on a 1920×1080 frame (captions burned in from the same script), trims the blank page at the start, and checks the length with ffprobe, failing outside 60–120 seconds.
- Result: `demo/sorz-demo.mp4`, 101.3 seconds, 2.5 MB. Linked from the README and the Artifact 5 card.
- ffmpeg and ffprobe come from npm packages (`ffmpeg-static`, `ffprobe-static`) in `demo/package.json`, so nothing is installed system-wide and CI is unaffected. Playwright's own recorder encoder downloads on `npm install`.
- The test account's data is unchanged: the paid mark is undone (also on failure), and forms are never saved.
