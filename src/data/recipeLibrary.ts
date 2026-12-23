/**
 * Build step for the community library. The app never imports this file: it
 * loads the generated `libraryIndex.json` and `libraryMethods.json` instead.
 * Regenerate them with `npm run build:library` after changing the recipes or
 * any of the rules used below; a test fails while they are out of date.
 */
import imported from "./importedRecipes.json";
import { cuisineLabel, recipeCategories } from "@/domain/recipe-categories";
import { foodFlags } from "@/domain/diets";
import { recipeTimes } from "./recipeTimes";
import { canonicalFood, isStaple } from "@/domain/foods";
import { estimateRecipe } from "@/domain/nutrition-estimate";
import { librarySearchText, type LibraryRecipe } from "@/domain/library";
export {
  instructionSteps,
  stepTitle,
  stepSeconds,
  libraryEligible,
} from "@/domain/library";

export const recipeLibrary: (LibraryRecipe & {
  instructions: string;
  sourceUrl: string;
})[] = imported.map((recipe) => {
  const minutes = recipeTimes[recipe.id]?.minutes ?? null;
  const names = recipe.ingredients.map((i) => i.name);
  return {
    ...recipe,
    cuisine: cuisineLabel(recipe.cuisine),
    minutes,
    /** Ingredient-derived allergen and diet flags (heuristic, not certified). */
    flags: foodFlags(names),
    categories: recipeCategories({ ...recipe, minutes }),
    searchText: librarySearchText(recipe),
    /** Canonical, non-staple ingredient names used for pantry matching. */
    foods: [
      ...new Set(
        names
          .filter((n) => !isStaple(n))
          .map(canonicalFood)
          .filter(Boolean),
      ),
    ],
    nutrition: estimateRecipe(recipe.ingredients, recipe.category),
  };
});

/** Compact rows: ingredients are [name, measure] pairs and search text is rebuilt on load. */
export function libraryIndex() {
  return recipeLibrary.map((r) => ({
    id: r.id,
    title: r.title,
    image: r.image,
    category: r.category,
    cuisine: r.cuisine,
    minutes: r.minutes,
    ingredients: r.ingredients.map((i) => [i.name, i.measure]),
    flags: r.flags,
    categories: r.categories,
    foods: r.foods,
    nutrition: r.nutrition,
  }));
}
export function libraryMethods() {
  return Object.fromEntries(
    recipeLibrary.map((r) => [r.id, [r.instructions, r.sourceUrl ?? ""]]),
  );
}
/**
 * The most common canonical ingredients across the library. Used as candidates
 * for "alternatives to buy", so suggestions are real groceries rather than the
 * small hand-written catalogue.
 */
export function libraryFoods() {
  const counts = new Map<string, number>();
  for (const r of recipeLibrary)
    for (const f of r.foods) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([name, n]) => n >= 3 && name.length > 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 220)
    .map(([name]) => name);
}
