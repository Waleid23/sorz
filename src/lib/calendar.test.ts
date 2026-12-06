import { describe, expect, it } from "vitest";
import {
  firstDay,
  lastDay,
  monthGrid,
  parseMonthParam,
  shiftMonth,
} from "./calendar";

const DEC_2026 = { year: 2026, month: 12 };

describe("monthGrid", () => {
  it("starts on the right weekday and pads both ends", () => {
    // Dec 1, 2026 is a Tuesday.
    const weeks = monthGrid(DEC_2026);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      null,
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(weeks[4]).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      null,
      null,
    ]);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("uses 4 weeks for a February that starts on Sunday", () => {
    // Feb 1, 2026 is a Sunday; 28 days fill exactly 4 weeks.
    const weeks = monthGrid({ year: 2026, month: 2 });
    expect(weeks).toHaveLength(4);
    expect(weeks[0][0]).toBe("2026-02-01");
    expect(weeks[3][6]).toBe("2026-02-28");
  });

  it("includes Feb 29 in leap years", () => {
    const days = monthGrid({ year: 2028, month: 2 }).flat().filter(Boolean);
    expect(days).toHaveLength(29);
    expect(days.at(-1)).toBe("2028-02-29");
  });

  it("uses 6 weeks when the month needs them", () => {
    // May 2027 starts on a Saturday and has 31 days.
    const weeks = monthGrid({ year: 2027, month: 5 });
    expect(weeks).toHaveLength(6);
    expect(weeks[0][6]).toBe("2027-05-01");
    expect(weeks[5][1]).toBe("2027-05-31");
  });
});

describe("month helpers", () => {
  it("gives the first and last day, including leap Februaries", () => {
    expect(firstDay(DEC_2026)).toBe("2026-12-01");
    expect(lastDay(DEC_2026)).toBe("2026-12-31");
    expect(lastDay({ year: 2028, month: 2 })).toBe("2028-02-29");
    expect(lastDay({ year: 2027, month: 2 })).toBe("2027-02-28");
  });

  it("moves between months across year ends", () => {
    expect(shiftMonth(DEC_2026, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual(DEC_2026);
    expect(shiftMonth(DEC_2026, -12)).toEqual({ year: 2025, month: 12 });
  });

  it("reads ?month= and falls back on anything invalid", () => {
    expect(parseMonthParam("2027-01", DEC_2026)).toEqual({
      year: 2027,
      month: 1,
    });
    for (const bad of [
      undefined,
      "",
      "2027-13",
      "2027-1",
      "jan",
      ["2027-01"],
      "1999-05",
    ]) {
      expect(parseMonthParam(bad, DEC_2026)).toEqual(DEC_2026);
    }
  });
});
