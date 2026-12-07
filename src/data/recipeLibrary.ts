import imported from "./importedRecipes.json";
import { Preferences } from "@/domain/types";
import { recipeCategories } from "@/domain/recipe-categories";
import { recipeTimes } from "./recipeTimes";
import { canonicalFood, isStaple } from "@/domain/foods";
import { normalize } from "@/domain/matching";
export const recipeLibrary = imported.map((recipe) => {
  const timing = recipeTimes[recipe.id];
  const minutes = timing?.minutes ?? null;
  return {
    ...recipe,
    minutes,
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
  // The source does not provide verified allergen or certification metadata.
  if (
    p.allergies.length ||
    p.customAllergies?.length ||
    p.foodPreferences?.length ||
    p.dislikes.length
  )
    return false;
  return (
    p.diet === "Anything" ||
    recipe.category === p.diet ||
    (p.diet === "Vegetarian" && recipe.category === "Vegan")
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
