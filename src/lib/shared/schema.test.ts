import { describe, expect, it } from "vitest";
import { parseSharedPlan, type SharedPlanInput } from "./schema";

const ID = "3f1c9a52-8d2e-4b7a-9c3d-1e2f3a4b5c6d";

function input(overrides: Partial<SharedPlanInput> = {}): SharedPlanInput {
  return {
    split_type: "equal",
    ids: [ID, ""],
    names: ["Jordan", "Sam"],
    shares: ["", ""],
    ...overrides,
  };
}

describe("parseSharedPlan", () => {
  it("accepts an even split and trims names", () => {
    expect(
      parseSharedPlan(input({ names: [" Jordan ", "Sam"] }), 11.99),
    ).toEqual({
      data: {
        split_type: "equal",
        members: [
          { id: ID, name: "Jordan", share_amount: null },
          { id: null, name: "Sam", share_amount: null },
        ],
      },
    });
  });

  it("ignores amounts on an even split", () => {
    const result = parseSharedPlan(input({ shares: ["oops", "500"] }), 11.99);
    expect(
      "data" in result && result.data.members.map((m) => m.share_amount),
    ).toEqual([null, null]);
  });

  it("accepts custom amounts, with $ and commas", () => {
    const result = parseSharedPlan(
      input({ split_type: "custom", shares: ["$4", "1,000.50"] }),
      2000,
    );
    expect(
      "data" in result && result.data.members.map((m) => m.share_amount),
    ).toEqual([4, 1000.5]);
  });

  it("allows custom amounts that add up to exactly the price", () => {
    expect(
      "data" in
        parseSharedPlan(
          input({ split_type: "custom", shares: ["0.1", "0.2"] }),
          0.3,
        ),
    ).toBe(true);
  });

  it("rejects custom amounts that add up to more than the price", () => {
    expect(
      parseSharedPlan(
        input({ split_type: "custom", shares: ["6", "6"] }),
        11.99,
      ),
    ).toEqual({
      errors: { members: "Their shares add up to more than the plan costs." },
    });
  });

  it("flags each missing or bad row", () => {
    expect(
      parseSharedPlan(
        input({
          split_type: "custom",
          names: ["", "Sam"],
          shares: ["", "abc"],
        }),
        11.99,
      ),
    ).toEqual({
      errors: {
        "name-0": "Enter their name.",
        "share-0": "Enter what they pay.",
        "share-1": "Enter an amount like 4.99.",
      },
    });
  });

  it("needs at least one person", () => {
    expect(
      parseSharedPlan(input({ ids: [], names: [], shares: [] }), 10),
    ).toEqual({
      errors: { members: "Add at least one person to split with." },
    });
  });

  it("caps the number of people", () => {
    const n = 21;
    const result = parseSharedPlan(
      input({
        ids: Array(n).fill(""),
        names: Array(n).fill("A"),
        shares: Array(n).fill(""),
      }),
      10,
    );
    expect(result).toEqual({
      errors: { members: "You can split a plan with up to 20 people." },
    });
  });

  it("rejects an unknown split type", () => {
    expect(parseSharedPlan(input({ split_type: "half" }), 10)).toEqual({
      errors: { split_type: "Choose how to split it." },
    });
  });

  it("rejects tampered ids and mismatched rows", () => {
    const broken = {
      errors: { members: "Something went wrong. Please try again." },
    };
    expect(parseSharedPlan(input({ ids: ["not-an-id", ""] }), 10)).toEqual(
      broken,
    );
    expect(parseSharedPlan(input({ ids: [ID] }), 10)).toEqual(broken);
  });

  it("rejects very long names", () => {
    const result = parseSharedPlan(
      input({ names: ["x".repeat(101), "Sam"] }),
      10,
    );
    expect(result).toEqual({
      errors: { "name-0": "Keep it under 100 characters." },
    });
  });
});
