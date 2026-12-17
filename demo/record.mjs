// Records a scripted walkthrough of Sorz at phone size with Playwright.
//
//   cd demo && npm install && npm run video
//
// Logs in as the seeded test user (TEST_USER_EMAIL / TEST_USER_PASSWORD from
// ../.env.local), taps through every tab, and writes:
//   out/raw.webm     the screen recording
//   out/scenes.json  each caption and the second it starts at
// build.mjs then turns those into the final demo video with captions.
//
// It only marks someone paid and then undoes it; forms are opened but never
// saved, so the test account's data is the same afterwards.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.SORZ_URL ?? "https://sorz-eight.vercel.app";
const OUT = new URL("./out/", import.meta.url).pathname;
const SIZE = { width: 390, height: 844 }; // an iPhone-sized screen

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
);
if (!env.TEST_USER_EMAIL || !env.TEST_USER_PASSWORD) {
  throw new Error("Add TEST_USER_EMAIL and TEST_USER_PASSWORD to .env.local");
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: SIZE,
  deviceScaleFactor: 1,
  colorScheme: "light",
  recordVideo: { dir: OUT, size: SIZE },
});
const page = await context.newPage();
const start = Date.now(); // the recording starts with the page

const scenes = [];
const caption = (text) => {
  scenes.push({ at: (Date.now() - start) / 1000, text });
  console.log(`${scenes.at(-1).at.toFixed(1)}s  ${text}`);
};
const pause = (seconds) => page.waitForTimeout(seconds * 1000);

/** Shows a fading dot where the finger taps, then taps. */
async function tap(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.evaluate(
      ({ x, y }) => {
        const dot = document.createElement("div");
        dot.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(99,102,241,.45);border:2px solid rgba(255,255,255,.9);z-index:99999;pointer-events:none;transition:opacity .6s,transform .6s`;
        document.body.appendChild(dot);
        setTimeout(() => {
          dot.style.opacity = "0";
          dot.style.transform = "scale(1.6)";
        }, 350);
        setTimeout(() => dot.remove(), 1000);
      },
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    await pause(0.4);
  }
  await locator.click();
}

/** Scrolls smoothly, like a thumb. */
async function scroll(pixels) {
  await page.evaluate(
    (y) => window.scrollBy({ top: y, behavior: "smooth" }),
    pixels,
  );
  await pause(1.2);
}

const nav = (name) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });

let markedPaid = null;
try {
  // 1. Log in
  await page.goto(`${BASE}/login`);
  caption("Sorz: a phone-first app for tracking subscriptions and free trials");
  await pause(3);
  caption("Log in with an email and password");
  await page
    .locator('input[name="email"]')
    .pressSequentially(env.TEST_USER_EMAIL, { delay: 45 });
  await page
    .locator('input[name="password"]')
    .pressSequentially(env.TEST_USER_PASSWORD, {
      delay: 45,
    });
  await tap(page.locator('button[type="submit"]'));
  await page.waitForURL(`${BASE}/`);
  await page.getByText("Per year").first().waitFor();

  // 2. Home
  caption(
    "Home shows what you spend this month, counting only your share of shared plans",
  );
  await pause(4.5);
  await tap(page.getByRole("link", { name: "Full price" }));
  await page.getByRole("link", { name: "Your share" }).waitFor();
  caption("One tap switches to the full price");
  await pause(3);
  await tap(page.getByRole("link", { name: "Your share" }));
  await page.getByRole("link", { name: "Full price" }).waitFor();
  caption(
    "Next charges come next. Anything due in the next 7 days is outlined",
  );
  await scroll(330);
  await pause(3.5);
  caption("Who owes you money, and spending by category");
  await scroll(520);
  await pause(2);
  await scroll(500);
  await pause(2);

  // 3. Subscriptions
  await tap(nav("Subs"));
  await page.locator("section[aria-labelledby=cat-streaming]").waitFor();
  caption("Every subscription, grouped by category, with real brand logos");
  await pause(3);
  await scroll(400);
  await pause(1.5);
  caption(
    "Monthly, yearly and seasonal plans, and several of the same service (like Twitch subs)",
  );
  await scroll(500);
  await pause(3);

  // 4. Add a subscription (not saved)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await pause(1);
  await tap(page.getByRole("link", { name: "Add subscription" }));
  await page.getByRole("button", { name: "Spotify" }).waitFor();
  caption("Adding one is quick: tap a service and the details fill in");
  await pause(1);
  await tap(page.getByRole("button", { name: "Spotify" }));
  await pause(2.5);
  caption(
    "Seasonal plans, like NBA League Pass, only count while the season is on",
  );
  await tap(page.getByRole("button", { name: "NBA League Pass" }));
  await pause(1);
  await scroll(380);
  await pause(3);

  // 5. Calendar
  await tap(nav("Calendar"));
  const busyDay = page
    .locator('button[aria-label*="renewal"]:not([aria-label*="no renewals"])')
    .last();
  await busyDay.waitFor();
  caption("The calendar puts a dot on every renewal day");
  await pause(3);
  await tap(busyDay);
  caption("Tap a day to see what renews");
  await pause(3.5);
  await tap(page.getByRole("link", { name: "Next month" }));
  await pause(2.5);

  // 6. Shared plans
  await tap(nav("Shared"));
  const markPaid = page
    .getByRole("button", { name: /^Mark .+ as paid$/ })
    .first();
  await markPaid.waitFor();
  caption(
    "Shared plans: split a subscription with friends and see who owes you",
  );
  await pause(4);
  const label = await markPaid.getAttribute("aria-label");
  markedPaid = label.replace(/^Mark (.+) as paid$/, "$1");
  caption(
    "Mark a friend as paid. They owe again automatically at the next charge",
  );
  await tap(markPaid);
  const undo = page.getByRole("button", {
    name: `Undo: mark ${markedPaid} as owing`,
  });
  await undo.waitFor();
  await pause(3);
  await tap(undo);
  await page.getByRole("button", { name: label }).waitFor();
  markedPaid = null;
  await pause(1);

  // 7. Split editor (not saved)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await pause(0.8);
  await tap(
    page.locator('main a[href^="/shared/"]:not([href="/shared/new"])').first(),
  );
  await page.getByText("Custom amounts").waitFor();
  caption(
    "Split evenly or by custom amounts. The cents always add up to the price",
  );
  await pause(2.5);
  await tap(page.getByText("Custom amounts"));
  await pause(2.5);
  await tap(page.getByText("Evenly", { exact: true }));
  await pause(1.5);

  // 8. Dark mode and installing
  await tap(nav("Home"));
  await page.getByText("Per year").first().waitFor();
  await page.emulateMedia({ colorScheme: "dark" });
  caption("Light and dark mode, following the phone's setting");
  await pause(3.5);
  await tap(nav("Settings"));
  await page.getByText("Install Sorz").first().waitFor();
  caption(
    "Install it on your home screen. It opens full screen and works offline",
  );
  await pause(4);
  caption(
    "Live at sorz-eight.vercel.app. Built with Next.js, Supabase and Vercel",
  );
  await pause(4);
} finally {
  // Put the test data back if the script stopped halfway through.
  if (markedPaid) {
    const undo = page.getByRole("button", {
      name: `Undo: mark ${markedPaid} as owing`,
    });
    if (await undo.isVisible().catch(() => false)) await undo.click();
    await pause(1);
  }
  const video = page.video();
  await context.close(); // finishes writing the video
  await browser.close();
  renameSync(await video.path(), `${OUT}raw.webm`);
  writeFileSync(
    `${OUT}scenes.json`,
    JSON.stringify({ end: (Date.now() - start) / 1000, scenes }, null, 2),
  );
}
console.log("Saved out/raw.webm and out/scenes.json");
