import imported from "./importedRecipes.json";
import { Preferences } from "@/domain/types";
import { cuisineLabel, recipeCategories } from "@/domain/recipe-categories";
import { fitsPreference, foodFlags, hasCustomAllergy } from "@/domain/diets";
import { ingredientById } from "./catalog";
import { recipeTimes } from "./recipeTimes";
import { canonicalFood, isStaple } from "@/domain/foods";
import { normalize } from "@/domain/matching";
import { estimateRecipe } from "@/domain/nutrition-estimate";
import type { CookRecipe } from "@/domain/cook-recipe";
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
/** Splits a method into steps, dropping "step 1" labels and trailing notes. */
export function instructionSteps(text: string) {
  const lines = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const notes = lines.findIndex((l) => /^(notes?|tips?|to store)\b:?$/i.test(l));
  const steps: string[] = [];
  for (const line of notes >= 0 ? lines.slice(0, notes) : lines) {
    if (/^(step\s*)?\d+[.):]?$|^step\s*\d+\s*[:.-]?$/i.test(line)) continue;
    const prev = steps[steps.length - 1];
    // Join short lead-ins like "Blend well:" or bare ingredient lines.
    if (prev && (prev.endsWith(":") || line.length < 28 || (/^\d/.test(line) && line.length < 70 && !/[.!]$/.test(prev))))
      steps[steps.length - 1] = prev + " " + line;
    else steps.push(line.replace(/^(step\s*\d+\s*[:.-]\s*)/i, ""));
  }
  return steps;
}

/** A short title from the first clause of a step, e.g. "Heat the oil". */
export function stepTitle(body: string) {
  const first = body
    .replace(/^\d+[.)]\s*/, "")
    .replace(/\b\d+(?:[./]\d+)?\s*(?:tbsp|tsp|tbs|g|kg|ml|l|cups?|oz|lbs?|cloves?)\b\.?\s*(?:of\s+)?/gi, "")
    .split(/[.,;:!?(]| and | then | until | while | so that | before | after /i)[0]
    .replace(/\s+/g, " ")
    .trim();
  const words = first.split(" ");
  const cut = words.slice(0, 6);
  if (words.length > 6)
    while (cut.length > 2 && /^(a|an|the|in|of|to|with|into|on|for|over|from|at|your|some|it)$/i.test(cut[cut.length - 1]))
      cut.pop();
  const title = cut.join(" ");
  return title ? title[0].toUpperCase() + title.slice(1) : "";
}

/** The longest time mentioned in a step, for a timer. 0 when none. */
export function stepSeconds(body: string) {
  let best = 0;
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;
  for (const m of body.matchAll(re)) {
    const value = Number(m[2] ?? m[1]);
    const unit = m[3].toLowerCase();
    const s = unit.startsWith("h") ? value * 3600 : unit.startsWith("m") ? value * 60 : value;
    if (s > best) best = s;
  }
  return Math.min(best, 4 * 3600);
}

const details = new Map<string, ReturnType<typeof buildDetails>>();
function buildDetails(recipe: LibraryRecipe, method: string) {
  return {
    steps: instructionSteps(method).map((body) => ({
      body,
      title: stepTitle(body),
      seconds: stepSeconds(body),
    })),
    nutrition: estimateRecipe(recipe.ingredients, recipe.category),
  };
}
/** Steps with titles and timers, and an estimated nutrition per serving. */
export function libraryDetails(recipe: LibraryRecipe, method = recipe.instructions) {
  const key = recipe.id + "|" + method.length + method.slice(0, 40);
  let hit = details.get(key);
  if (!hit) {
    hit = buildDetails(recipe, method);
    details.set(key, hit);
  }
  return hit;
}

/** TheMealDB serves resized copies at /small, /medium and /large. */
export const libraryThumb = (url: string) =>
  url.includes("themealdb.com/images/media/meals/") ? url + "/medium" : url;

/**
 * A community recipe in the shared cooking shape. `texts` are optional
 * translations in the order [title, instructions, ...ingredient names].
 */
export function libraryCookRecipe(recipe: LibraryRecipe, texts?: string[]): CookRecipe {
  const method = texts?.[1] ?? recipe.instructions;
  const d = libraryDetails(recipe, method);
  return {
    id: recipe.id,
    source: "library",
    title: texts?.[0] ?? recipe.title,
    image: recipe.image,
    minutes: recipe.minutes,
    servings: d.nutrition.servings,
    cuisine: recipe.cuisine,
    ingredients: recipe.ingredients.map((i, n) => ({
      name: texts?.[n + 2] ?? i.name,
      amount: i.measure,
    })),
    steps: d.steps,
    nutrition:
      d.nutrition.coverage >= 0.6 && d.nutrition.kcal >= 60
        ? {
            kcal: d.nutrition.kcal,
            protein: d.nutrition.protein,
            carbs: d.nutrition.carbs,
            fat: d.nutrition.fat,
            estimate: true,
          }
        : null,
  };
}
