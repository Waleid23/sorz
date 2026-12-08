# Sorz

**A phone-first subscription tracker.** Keep every subscription and free trial in one place, see what you really spend each month and year, know what renews next, and split shared plans with friends without doing the math by hand.

**Live app: [sorz-eight.vercel.app](https://sorz-eight.vercel.app)**. Sign up with an email and password, then confirm your email from the link Supabase sends.

Built as a five-week solo project (Artifact 5). [PLAN.md](PLAN.md) has the user research, requirements and task list; [LOG.md](LOG.md) is the week-by-week build log.

<p>
  <img src="docs/screenshots/home.png" alt="Home: this month's total, per-year and owed-to-you tiles, and subscriptions renewing soon" width="230">
  <img src="docs/screenshots/subs.png" alt="Subscriptions grouped by category, with logos and monthly subtotals" width="230">
  <img src="docs/screenshots/shared.png" alt="Shared plans: who owes you, and each friend's share with a Mark paid button" width="230">
</p>
<p>
  <img src="docs/screenshots/calendar.png" alt="Calendar: a month grid with dots on renewal days" width="230">
  <img src="docs/screenshots/split.png" alt="Split form: split evenly or by custom amounts, with a live 'you pay' preview" width="230">
  <img src="docs/screenshots/home-dark.png" alt="Home in dark mode" width="230">
</p>

## What it does

- **Track subscriptions** in 8 categories (Streaming, Gaming, Food Delivery, Shopping, Cloud Storage, Music, Sports, Other), billed **monthly, yearly, or by season** (like NBA League Pass, paid once for October to June). Quick-add buttons fill in common services, and a label tells apart several of the same service (three Twitch subs).
- **Free trials**: shown separately until they end, then Home asks "Keep it" or "I cancelled it".
- **Real totals**: monthly and yearly spending for active subscriptions only. Seasonal plans count only in season, and shared plans count only your share (with a switch to see the full price).
- **What's next**: Home shows each subscription's next charge, outlining anything in the next 7 days, and the Calendar shows every renewal by day.
- **Shared plans**: split a subscription evenly or by custom amounts, see who owes you, and mark people paid. "Paid" lasts until the next charge, then they owe again automatically.
- **Pause, cancel, duplicate, edit, delete**, with friendly checks on every form, toasts after saving, and 404 and error pages.
- **Phone-first**: designed at 375px wide, 44px tap targets, bottom tabs, light and dark mode.

## How it's built

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, Cache Components) + TypeScript |
| Styling | Tailwind CSS 4 |
| Data and login | Supabase: Postgres, email + password auth, row-level security |
| Hosting | Vercel, deployed on every push to `main` |
| Tests | Vitest (unit), a row-level security script against the real database, Playwright and axe for browser and accessibility checks |
| Logos | [Simple Icons](https://simpleicons.org) (CC0), bundled with the app |

Some decisions worth knowing about:

- **Every total goes through two helpers**, `toMonthly` and `toYearly` in [`src/lib/costs.ts`](src/lib/costs.ts). Nothing adds up prices inline.
- **Dates are plain calendar days** ("2026-12-08"), never timestamps, so time zones and daylight saving can't shift a renewal. Renewals are counted from the saved billing date, so a bill on the 31st goes Jan 31 → Feb 28 (Feb 29 in a leap year) → Mar 31 instead of drifting ([`src/lib/renewals.ts`](src/lib/renewals.ts)).
- **Money is split in whole cents** so the parts always add up to the price. On an even split you cover the leftover penny: $11.99 three ways is $3.99, $3.99 and $4.01 ([`src/lib/shared/split.ts`](src/lib/shared/split.ts)).
- **Security lives in the database.** Every table has row-level security, so each user can only read and change their own rows, even if the app had a bug. The server re-checks the session in every Server Action, and only the public "publishable" Supabase key is used.
- **Logos without tracking**: known services get their logo from a bundled set, and everything else gets a colored letter badge. Nothing is fetched from other sites, so no one learns what you subscribe to.

## Testing

```bash
npm test            # 201 unit tests: date math (month-end, leap years), costs, splits, form checks
npm run test:rls    # 19 row-level security checks against the real Supabase project
npm run lint
npm run build
```

`test:rls` logs in as two test users and a logged-out visitor, then tries to read, change, delete and create each other's subscriptions and shared plans. Every attempt must fail, and control checks confirm users *can* use their own data. It cleans up after itself.

Each feature was also checked in a real browser at phone size in light and dark mode, and with axe (WCAG 2.2 AA) on every screen: 0 problems.

## Run it locally

You need Node.js 20.9 or newer and a free [Supabase](https://supabase.com) project.

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key (Supabase → Project Settings → API).
3. In the Supabase SQL Editor, run the files in [`supabase/migrations/`](supabase/migrations) in order.
4. Optional sample data: create `person1@sorz.test` and `person2@sorz.test` (Authentication → Users → Add user, tick "Auto Confirm User"), add them to `.env.local` as the test users, and run [`supabase/seed.sql`](supabase/seed.sql).
5. `npm run dev` and open http://localhost:3000.

## Project layout

```
src/app/(app)/        the signed-in tabs: Home, Subs, Calendar, Shared, Settings
src/app/(auth)/       log in and sign up
src/lib/              date math, costs, splits, queries and Server Actions (with tests next to them)
src/components/       shared pieces: tab heading, bottom nav, logo badges, toasts
supabase/             database schema with row-level security, and seed data
scripts/test-rls.mjs  the row-level security test
```

## Known limits

- **No reminder emails.** They were cut in week 5 to fit the schedule. Home and the Calendar show what's coming up, but only when you open the app. Emails (Resend + a daily Vercel Cron job) are the first stretch goal in [PLAN.md](PLAN.md).
- **Supabase's free tier pauses a project after about a week with no use.** If the live app can't load data, the project needs restoring from the Supabase dashboard.
- **Some logos are missing.** Hulu, Disney+, Xbox and Amazon aren't in Simple Icons, so they show a letter badge.
- **Prices are in US dollars** only.

## Credits

Brand logos come from [Simple Icons](https://simpleicons.org) (CC0). Logos are trademarks of their owners and are shown only to label the service; Sorz isn't connected to or endorsed by any of them.
