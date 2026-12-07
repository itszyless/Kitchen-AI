import { describe, expect, it } from "vitest";
import {
  fitsPreference,
  foodFlags,
  hasCustomAllergy,
  isVegan,
  isVegetarian,
} from "@/domain/diets";
import { matchesFilters, recipeCategories } from "@/domain/recipe-categories";
import { recipeLibrary } from "@/data/recipeLibrary";

describe("ingredient flags", () => {
  it("spots allergens without confusing look-alikes", () => {
    const f = foodFlags([
      "Butternut squash",
      "Coconut milk",
      "Nutmeg",
      "Onion",
    ]);
    expect(f.allergens).not.toContain("Tree nuts");
    expect(isVegetarian(f)).toBe(true);
    const g = foodFlags(["Plain flour", "Butter", "Eggs", "Soy sauce"]);
    expect(g.allergens).toEqual(
      expect.arrayContaining(["Gluten", "Milk", "Eggs", "Soy"]),
    );
    expect(isVegan(g)).toBe(false);
  });
  it("treats meat and fish as non vegetarian", () => {
    expect(isVegetarian(foodFlags(["Chicken thighs"]))).toBe(false);
    expect(isVegetarian(foodFlags(["Anchovy fillet"]))).toBe(false);
    expect(fitsPreference("Pescatarian", foodFlags(["Salmon", "Rice"]))).toBe(
      true,
    );
    expect(fitsPreference("Halal", foodFlags(["Bacon", "Eggs"]))).toBe(false);
    expect(fitsPreference("Mediterranean", foodFlags(["Bacon"]))).toBe(true);
  });
  it("matches custom allergies by name", () => {
    expect(hasCustomAllergy(["Red onions"], "Onion")).toBe(true);
    expect(hasCustomAllergy(["Minced beef"], "Red meat (alpha-gal)")).toBe(
      true,
    );
    expect(hasCustomAllergy(["Rice"], "Kiwi")).toBe(false);
  });
});

describe("grouped filters", () => {
  const chickenPasta = recipeCategories({
    title: "Chicken pasta",
    category: "Chicken",
    ingredients: [{ name: "Chicken breast" }, { name: "Penne" }],
  });
  it("widens within a group and narrows across groups", () => {
    expect(
      matchesFilters({ categories: chickenPasta }, ["Chicken", "Beef"], false),
    ).toBe(true);
    expect(
      matchesFilters(
        { categories: chickenPasta, cuisine: "Italian" },
        ["Chicken", "Italian"],
        false,
      ),
    ).toBe(true);
    expect(
      matchesFilters(
        { categories: chickenPasta, cuisine: "Thai" },
        ["Chicken", "Italian"],
        false,
      ),
    ).toBe(false);
    expect(matchesFilters({ categories: chickenPasta }, ["Saved"], false)).toBe(
      false,
    );
  });
  it("gives every common combination real results", () => {
    const count = (sel: string[]) =>
      recipeLibrary.filter((r) => matchesFilters(r, sel, false)).length;
    expect(count(["Chicken", "Beef", "Pork"])).toBeGreaterThan(200);
    expect(count(["Main course", "Vegetarian"])).toBeGreaterThan(40);
    expect(count(["Quick & easy"])).toBeGreaterThan(80);
    expect(count(["Protein-rich", "Main course"])).toBeGreaterThan(200);
    expect(count(["Dessert", "Quick & easy"])).toBeGreaterThan(10);
    expect(count(["French"])).toBeGreaterThan(20);
  });
});
