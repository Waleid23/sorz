# Demo video

`sorz-demo.mp4` is a 101-second walkthrough of Sorz with captions, made entirely by the scripts in this folder:

- **`record.mjs`** drives the live app at phone size with Playwright: logs in as the seeded test user, taps through Home, Subs, adding a subscription, Calendar, Shared, the split editor, dark mode and Settings. It records the screen to `out/raw.webm` and writes each caption with the second it starts to `out/scenes.json`. It marks a friend paid and then undoes it, and never saves a form, so the test account is unchanged.
- **`build.mjs`** uses ffmpeg to put the recording beside the captions on a 1920×1080 frame (the captions are burned in), then checks the length with ffprobe and fails if it isn't 60 to 120 seconds.

## Run it

Needs Google Chrome, and `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` in `../.env.local`.

```bash
cd demo
npm install      # Playwright, plus ffmpeg and ffprobe bundled as npm packages
npm run video    # record, then build sorz-demo.mp4
```

Set `SORZ_URL=http://localhost:3000` to record a local copy instead of the live site.
