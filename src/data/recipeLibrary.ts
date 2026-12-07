import imported from "./importedRecipes.json";
import { Preferences } from "@/domain/types";
import { cuisineLabel, recipeCategories } from "@/domain/recipe-categories";
import { fitsPreference, foodFlags, hasCustomAllergy } from "@/domain/diets";
import { ingredientById } from "./catalog";
import { recipeTimes } from "./recipeTimes";
import { canonicalFood, isStaple } from "@/domain/foods";
import { normalize } from "@/domain/matching";
export const recipeLibrary = imported.map((recipe) => {
  const timing = recipeTimes[recipe.id];
  const minutes = timing?.minutes ?? null;
  const names = recipe.ingredients.map((i) => i.name);
  return {
    ...recipe,
    cuisine: cuisineLabel(recipe.cuisine),
    minutes,
    /** Ingredient-derived allergen and diet flags (heuristic, not certified). */
    flags: foodFlags(names),
    timeSource: timing?.source,
    categories: recipeCategories({ ...recipe, minutes }),
    /** Pre-normalized text so search does no work per keystroke per recipe. */
    searchText: normalize(
      [
        recipe.title,
        recipe.cuisine,
        recipe.category,
        ...recipe.ingredients.map((i) => i.name),
      ].join(" "),
    ),
    /** Canonical, non-staple ingredient names used for pantry matching. */
    foods: [
      ...new Set(
        recipe.ingredients
          .map((i) => i.name)
          .filter((n) => !isStaple(n))
          .map(canonicalFood)
          .filter(Boolean),
      ),
    ],
  };
});
export type LibraryRecipe = (typeof recipeLibrary)[number];
export function libraryEligible(recipe: LibraryRecipe, p: Preferences) {
  // No verified allergen metadata: ingredient names are checked with broad
  // patterns so unsure matches are hidden rather than shown.
  const names = recipe.ingredients.map((i) => i.name);
  if (p.allergies.some((a) => recipe.flags.allergens.includes(a))) return false;
  if ((p.customAllergies ?? []).some((a) => hasCustomAllergy(names, a)))
    return false;
  if (
    p.dislikes.some((id) =>
      hasCustomAllergy(names, ingredientById[id]?.name ?? id),
    )
  )
    return false;
  const prefs = [
    ...(p.foodPreferences ?? []),
    ...(p.diet === "Anything" ? [] : [p.diet]),
  ];
  return prefs.every((pref) =>
    fitsPreference(pref, recipe.flags, recipe.category),
  );
}
export function instructionSteps(text: string) {
  return text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** TheMealDB serves resized copies at /small, /medium and /large. */
export const libraryThumb = (url: string) =>
  url.includes("themealdb.com/images/media/meals/") ? url + "/medium" : url;
