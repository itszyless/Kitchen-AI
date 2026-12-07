import { describe, it, expect } from "vitest";
import { canonicalFood, foodMatches, pantryCoverage, isStaple } from "../src/domain/foods";
describe("canonical foods", () => {
  it("normalizes plurals, descriptors and regional names", () => {
    expect(canonicalFood("Cherry Tomatoes")).toBe("tomato");
    expect(canonicalFood("Baby Plum Tomatoes")).toBe("tomato");
    expect(canonicalFood("Aubergine")).toBe("eggplant");
    expect(canonicalFood("Fresh coriander leaves")).toBe("cilantro");
    expect(canonicalFood("2 Free Range Eggs")).toBe("egg");
    expect(canonicalFood("Red Onions")).toBe("onion");
    expect(canonicalFood("Chicken Breasts")).toBe("chicken");
    expect(canonicalFood("Potatoes")).toBe("potato");
    expect(canonicalFood("Bay Leaves")).toBe("bay leaf");
  });
  it("does not over-match compounds", () => {
    expect(foodMatches("chicken", "chicken stock")).toBe(false);
    expect(foodMatches("cheddar", "Mature Cheddar Cheese")).toBe(true);
    expect(foodMatches("tomato", "tomato puree")).toBe(false);
    expect(foodMatches("milk", "almond milk")).toBe(true);
  });
  it("treats basics as staples", () => {
    expect(isStaple("Salt")).toBe(true);
    expect(isStaple("Extra Virgin Olive Oil")).toBe(true);
    expect(isStaple("Garlic")).toBe(false);
  });
  it("scores recipe coverage ignoring staples", () => {
    const r = pantryCoverage(
      ["Spaghetti", "Cherry Tomatoes", "Garlic", "Salt", "Olive Oil", "Basil Leaves"],
      ["spaghetti", "tomatoes", "garlic clove"],
    );
    expect(r).toMatchObject({ have: 3, total: 4, score: 75, missing: ["basil"] });
  });
});
