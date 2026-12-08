import { describe, expect, it } from "vitest";
import { initial } from "./service-badge";

describe("initial", () => {
  it.each([
    ["Netflix", "N"],
    ["hulu", "H"],
    ["  Disney+", "D"],
    ["1Password", "1"],
    ["(Twitch)", "T"],
    ["éclair", "É"],
    ["", "?"],
    ["+++", "?"],
  ])("%s → %s", (name, letter) => {
    expect(initial(name)).toBe(letter);
  });
});
