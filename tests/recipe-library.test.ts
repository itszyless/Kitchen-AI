import { expect, it } from "vitest";
import {
  recipeLibrary,
  instructionSteps,
  libraryEligible,
} from "@/data/recipeLibrary";
it("contains 500–2000 distinct, complete source recipes", () => {
  expect(recipeLibrary.length).toBeGreaterThanOrEqual(500);
  expect(recipeLibrary.length).toBeLessThanOrEqual(2000);
  expect(new Set(recipeLibrary.map((r) => r.id)).size).toBe(
    recipeLibrary.length,
  );
  for (const r of recipeLibrary) {
    expect(r.image).toMatch(/^https:\/\//);
    expect(r.ingredients.length).toBeGreaterThan(0);
    expect(instructionSteps(r.instructions).length).toBeGreaterThan(0);
  }
});
const prefs = {
  country: "AT",
  allergies: [] as ("Milk" | "Gluten")[],
  diet: "Anything" as const,
  skill: "Confident" as const,
  minutes: 30,
  household: 2,
  dislikes: [] as string[],
};
it("hides library recipes whose ingredients match an allergy", () => {
  const milk = { ...prefs, allergies: ["Milk" as const] };
  const withButter = recipeLibrary.find((r) =>
    r.ingredients.some((i) => /butter|milk|cheese/i.test(i.name)),
  )!;
  expect(libraryEligible(withButter, milk)).toBe(false);
  const visible = recipeLibrary.filter((r) => libraryEligible(r, milk));
  expect(visible.length).toBeGreaterThan(150);
  for (const r of visible)
    expect(
      r.ingredients.some(
        (i) =>
          /\b(milk|butter|cheese|cream)\b/i.test(i.name) &&
          !/coconut|peanut|almond|soy|oat|beans/i.test(i.name),
      ),
    ).toBe(false);
});
it("keeps most of the library for a vegetarian with a preference", () => {
  const veg = recipeLibrary.filter((r) =>
    libraryEligible(r, {
      ...prefs,
      diet: "Vegetarian",
      foodPreferences: ["High protein"],
    }),
  );
  expect(veg.length).toBeGreaterThan(20);
  for (const r of veg)
    expect(
      r.ingredients.some((i) =>
        /chicken|beef|pork|bacon|salmon|prawn/i.test(i.name),
      ),
    ).toBe(false);
});
