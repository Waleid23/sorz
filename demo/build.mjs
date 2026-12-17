// Turns out/raw.webm + out/scenes.json (from record.mjs) into the final video:
// a 1920x1080 MP4 with the phone recording on the left and the captions
// burned in on the right. Then checks the length with ffprobe: the
// assignment needs 60 to 120 seconds, so anything else fails the build.
//
//   cd demo && npm run build      (or `npm run video` to record and build)

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";

const DIR = new URL("./", import.meta.url).pathname;
const OUT = `${DIR}out/`;
const FINAL = `${DIR}sorz-demo.mp4`;
const MIN_SECONDS = 60;
const MAX_SECONDS = 120;

const duration = (file) =>
  Number(
    execFileSync(ffprobeStatic.path, [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      file,
    ]).toString(),
  );

// ---- Captions as an ASS subtitle file (lets us place and style the text) ----
const { scenes } = JSON.parse(readFileSync(`${OUT}scenes.json`, "utf8"));
// Skip the blank page before the login screen loads: start the video at the
// first caption, and shift every caption by the same amount.
const skip = scenes[0]?.at ?? 0;
for (const scene of scenes) scene.at -= skip;
const rawLength = duration(`${OUT}raw.webm`) - skip;

const time = (s) => {
  const cs = Math.max(0, Math.round(s * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const sec = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`;
};
const escape = (text) => text.replace(/[{}\\]/g, "");

const events = scenes.map((scene, i) => {
  const end = i + 1 < scenes.length ? scenes[i + 1].at : rawLength;
  return `Dialogue: 0,${time(scene.at)},${time(end)},Caption,,0,0,0,,{\\fad(200,150)}${escape(scene.text)}`;
});

writeFileSync(
  `${OUT}captions.ass`,
  `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Helvetica Neue,68,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,4,860,150,0,1
Style: Brand,Helvetica Neue,44,&H00FCB4A5,&H00FCB4A5,&H00000000,&H00000000,-1,0,0,0,100,100,2,0,1,0,0,7,860,150,150,1
Style: Footer,Helvetica Neue,34,&H00D6C7C4,&H00D6C7C4,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,1,860,150,140,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,${time(0)},${time(rawLength)},Brand,,0,0,0,,SORZ  ·  DEMO
Dialogue: 0,${time(0)},${time(rawLength)},Footer,,0,0,0,,sorz-eight.vercel.app
${events.join("\n")}
`,
);

// ---- Compose: indigo background, phone on the left, captions on the right ----
// The 390x844 recording is scaled to 960 px tall and given a white edge.
execFileSync(
  ffmpeg,
  [
    "-y",
    "-v",
    "error",
    "-ss",
    String(skip),
    "-i",
    `${OUT}raw.webm`,
    "-f",
    "lavfi",
    "-i",
    `color=c=0x1e1b4b:s=1920x1080:r=30:d=${rawLength}`,
    "-filter_complex",
    [
      "[0:v]fps=30,scale=-2:960:flags=lanczos,pad=iw+12:ih+12:6:6:color=white[phone]",
      "[1:v][phone]overlay=x=300:y=(H-h)/2:shortest=1[base]",
      `[base]subtitles=filename=${OUT}captions.ass[v]`,
    ].join(";"),
    "-map",
    "[v]",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    FINAL,
  ],
  { stdio: "inherit" },
);

// ---- Check the length (the assignment's hard limit) ----
const seconds = duration(FINAL);
const mb = readFileSync(FINAL).length / 1024 / 1024;
console.log(
  `sorz-demo.mp4: ${seconds.toFixed(1)} seconds, ${mb.toFixed(1)} MB`,
);
if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) {
  console.error(
    `Must be ${MIN_SECONDS}-${MAX_SECONDS} seconds. Adjust the pauses in record.mjs.`,
  );
  process.exit(1);
}
