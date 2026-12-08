import { describe, expect, it } from "vitest";
import { glyphColor, logoFor, normalize } from "./logos";
import { PRESETS } from "./presets";

describe("logoFor", () => {
  it("finds a logo for 12 of the 16 quick-add services", () => {
    const missing = PRESETS.filter((p) => !logoFor(p.name)).map((p) => p.name);
    expect(missing).toEqual([
      "Hulu",
      "Disney+",
      "Xbox Game Pass",
      "Amazon Prime",
    ]);
  });

  it.each([
    ["Netflix", "Netflix"],
    ["  netflix ", "Netflix"],
    ["iCloud+", "iCloud"],
    ["Uber One", "Uber"],
    ["DashPass", "DoorDash"],
    ["DoorDash DashPass", "DoorDash"],
    ["PS Plus", "PlayStation"],
    ["NBA League Pass", "NBA"],
    ["Apple TV+", "Apple TV"],
    ["HBO Max", "Max"],
    ["YouTube Music", "YouTube Music"],
  ])("%s → %s", (name, title) => {
    expect(logoFor(name)?.title).toBe(title);
  });

  it("returns null for unknown names instead of guessing", () => {
    expect(logoFor("My Gym")).toBeNull();
    expect(logoFor("Netflix Basic With Ads")).toBeNull();
    expect(logoFor("")).toBeNull();
  });
});

describe("normalize", () => {
  it("keeps only lower-case letters and digits", () => {
    expect(normalize("Disney+ (Premium)")).toBe("disneypremium");
    expect(normalize("Crème")).toBe("creme");
  });
});

describe("glyphColor", () => {
  it.each([
    ["E50914", "#ffffff"], // Netflix red
    ["1ED760", "#000000"], // Spotify green
    ["000000", "#ffffff"], // Uber black
    ["FFFFFF", "#000000"],
    ["9146FF", "#ffffff"], // Twitch purple
  ])("%s → %s", (hex, color) => {
    expect(glyphColor(hex)).toBe(color);
  });
});
