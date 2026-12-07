import { describe, expect, it } from "vitest";
import { estimateTotals, mealEstimateSchema } from "@/services/ai/meal";

describe("meal photo estimate", () => {
  it("validates and sums components", () => {
    const e = mealEstimateSchema.parse({
      name: "Pasta",
      confidence: 0.7,
      items: [
        {
          name: "spaghetti",
          grams: 200,
          kcal: 316,
          protein: 11.6,
          carbs: 62,
          fat: 1.8,
        },
        {
          name: "tomato sauce",
          grams: 120,
          kcal: 90,
          protein: 2,
          carbs: 10,
          fat: 4,
        },
      ],
    });
    expect(estimateTotals(e.items)).toEqual({
      kcal: 406,
      protein: 13.6,
      carbs: 72,
      fat: 5.8,
    });
  });
  it("rejects impossible values", () => {
    expect(() =>
      mealEstimateSchema.parse({ name: "x", confidence: 2, items: [] }),
    ).toThrow();
  });
});
