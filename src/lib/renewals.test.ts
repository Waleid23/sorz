import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysBetween,
  daysInMonth,
  isLeapYear,
  nextRenewal,
  renewalsBetween,
  todayISO,
  type Renewable,
} from "./renewals";

const monthly = (next_billing_date: string): Renewable => ({
  billing_cycle: "monthly",
  next_billing_date,
});
const yearly = (next_billing_date: string): Renewable => ({
  billing_cycle: "yearly",
  next_billing_date,
});

describe("calendar basics", () => {
  it("knows leap years, including the century rules", () => {
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(2027)).toBe(false);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });
  it("knows month lengths", () => {
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe("addMonths", () => {
  it("clamps to the end of shorter months", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-03-31", 1)).toBe("2026-04-30");
  });
  it("crosses year ends both ways", () => {
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2027-01-15", -1)).toBe("2026-12-15");
    expect(addMonths("2026-11-30", 15)).toBe("2028-02-29");
  });
  it("rejects dates that don't exist", () => {
    expect(() => addMonths("2027-02-29", 1)).toThrow(RangeError);
    expect(() => addMonths("2026-13-01", 1)).toThrow(RangeError);
    expect(() => addMonths("Dec 1", 1)).toThrow(RangeError);
  });
});

describe("addDays", () => {
  it("crosses month and year ends, and leap days", () => {
    expect(addDays("2026-12-06", 7)).toBe("2026-12-13");
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("daysBetween", () => {
  it("counts calendar days, including leap days", () => {
    expect(daysBetween("2026-12-06", "2026-12-09")).toBe(3);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetween("2027-02-28", "2027-03-01")).toBe(1);
    expect(daysBetween("2026-12-09", "2026-12-06")).toBe(-3);
  });
  it("isn't thrown off by daylight saving changes", () => {
    // US clocks change on 2027-03-14 and 2027-11-07.
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
    expect(daysBetween("2027-11-06", "2027-11-08")).toBe(2);
  });
});

describe("todayISO", () => {
  it("uses the app's time zone, not UTC", () => {
    // 3am UTC on Dec 7 is still the evening of Dec 6 in Los Angeles.
    const now = new Date("2026-12-07T03:00:00Z");
    expect(todayISO(now)).toBe("2026-12-06");
    expect(todayISO(now, "UTC")).toBe("2026-12-07");
  });
});

describe("nextRenewal: monthly", () => {
  it("returns the saved date while it's still ahead, or due today", () => {
    expect(nextRenewal(monthly("2026-12-20"), "2026-12-06")).toBe("2026-12-20");
    expect(nextRenewal(monthly("2026-12-06"), "2026-12-06")).toBe("2026-12-06");
  });
  it("moves a past date forward to the next billing day", () => {
    expect(nextRenewal(monthly("2026-11-08"), "2026-12-06")).toBe("2026-12-08");
    expect(nextRenewal(monthly("2026-11-02"), "2026-12-06")).toBe("2027-01-02");
    expect(nextRenewal(monthly("2025-06-15"), "2026-12-06")).toBe("2026-12-15");
  });
  it("bills on the 31st as Feb 28, then back to Mar 31 (no drift)", () => {
    const sub = monthly("2027-01-31");
    expect(nextRenewal(sub, "2027-02-01")).toBe("2027-02-28");
    expect(nextRenewal(sub, "2027-03-01")).toBe("2027-03-31");
    expect(nextRenewal(sub, "2027-04-01")).toBe("2027-04-30");
    expect(nextRenewal(sub, "2027-05-01")).toBe("2027-05-31");
  });
  it("uses Feb 29 in leap years", () => {
    expect(nextRenewal(monthly("2028-01-30"), "2028-02-01")).toBe("2028-02-29");
    expect(nextRenewal(monthly("2027-01-30"), "2027-02-01")).toBe("2027-02-28");
  });
  it("crosses the year end", () => {
    expect(nextRenewal(monthly("2026-12-31"), "2027-01-01")).toBe("2027-01-31");
  });
});

describe("nextRenewal: yearly", () => {
  it("moves forward a year at a time", () => {
    expect(nextRenewal(yearly("2025-03-10"), "2026-12-06")).toBe("2027-03-10");
    expect(nextRenewal(yearly("2025-12-10"), "2026-12-06")).toBe("2026-12-10");
  });
  it("bills a Feb 29 start on Feb 28, and on Feb 29 again in leap years", () => {
    const sub = yearly("2028-02-29");
    expect(nextRenewal(sub, "2028-03-01")).toBe("2029-02-28");
    expect(nextRenewal(sub, "2031-03-01")).toBe("2032-02-29");
  });
});

describe("nextRenewal: seasonal", () => {
  // NBA League Pass style: paid once per season, on Oct 1.
  const nba: Renewable = {
    billing_cycle: "seasonal",
    next_billing_date: "2026-10-01",
  };
  it("renews once a year on its billing date", () => {
    expect(nextRenewal(nba, "2026-12-06")).toBe("2027-10-01");
    expect(nextRenewal(nba, "2027-10-01")).toBe("2027-10-01");
  });
  it("never renews during the off-season", () => {
    // Season Oct-Jun: no charges in Jul, Aug or Sep.
    const charges = renewalsBetween(nba, "2026-10-01", "2029-12-31");
    expect(charges).toEqual([
      "2026-10-01",
      "2027-10-01",
      "2028-10-01",
      "2029-10-01",
    ]);
  });
});

describe("renewalsBetween", () => {
  it("lists every renewal in a range, both ends included", () => {
    expect(
      renewalsBetween(monthly("2026-11-08"), "2026-12-01", "2027-02-28"),
    ).toEqual(["2026-12-08", "2027-01-08", "2027-02-08"]);
    expect(
      renewalsBetween(monthly("2026-11-08"), "2026-12-08", "2026-12-08"),
    ).toEqual(["2026-12-08"]);
  });
  it("shows a 31st bill on the last day of February", () => {
    expect(
      renewalsBetween(monthly("2027-01-31"), "2027-02-01", "2027-02-28"),
    ).toEqual(["2027-02-28"]);
  });
  it("returns nothing before the saved date", () => {
    expect(
      renewalsBetween(monthly("2027-03-05"), "2026-12-01", "2026-12-31"),
    ).toEqual([]);
    expect(
      renewalsBetween(monthly("2026-12-20"), "2026-12-01", "2026-12-31"),
    ).toEqual(["2026-12-20"]);
  });
  it("returns nothing when a yearly renewal falls outside the range", () => {
    expect(
      renewalsBetween(yearly("2026-03-10"), "2026-12-01", "2026-12-31"),
    ).toEqual([]);
  });
});
