import type { Preferences } from "@/domain/types";
import {
  fitsPreference,
  hasCustomAllergy,
  type foodFlags,
} from "@/domain/diets";
import { ingredientById } from "@/data/catalog";
import { normalize } from "@/domain/matching";
import type { estimateRecipe } from "@/domain/nutrition-estimate";
import type { CookRecipe, CookStep } from "@/domain/cook-recipe";

/**
 * Community recipe as the app loads it. Flags, categories, canonical foods and
 * the nutrition estimate are computed ahead of time (see docs/DEVELOPMENT.md),
 * so opening the app does not analyse the whole library on the device.
 */
export type LibraryRecipe = {
  id: string;
  title: string;
  image: string;
  category: string;
  cuisine: string;
  minutes: number | null;
  ingredients: { name: string; measure: string }[];
  flags: ReturnType<typeof foodFlags>;
  categories: string[];
  foods: string[];
  nutrition: ReturnType<typeof estimateRecipe>;
  /** Normalized text for search. */
  searchText: string;
};
/** The long parts of a recipe, loaded only when one is opened. */
export type LibraryMethod = { instructions: string; sourceUrl: string };

export const librarySearchText = (r: {
  title: string;
  cuisine: string;
  category: string;
  ingredients: { name: string }[];
}) =>
  normalize(
    [r.title, r.cuisine, r.category, ...r.ingredients.map((i) => i.name)].join(
      " ",
    ),
  );

/** Kcal per serving, or 0 when the estimate is too unsure to show. */
export function libraryKcal(recipe: Pick<LibraryRecipe, "nutrition">) {
  const n = recipe.nutrition;
  return n.coverage >= 0.6 && n.kcal >= 60 ? n.kcal : 0;
}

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
  const notes = lines.findIndex((l) =>
    /^(notes?|tips?|to store)\b:?$/i.test(l),
  );
  const steps: string[] = [];
  for (const line of notes >= 0 ? lines.slice(0, notes) : lines) {
    if (/^(step\s*)?\d+[.):]?$|^step\s*\d+\s*[:.-]?$/i.test(line)) continue;
    const prev = steps[steps.length - 1];
    // Join short lead-ins like "Blend well:" or bare ingredient lines.
    if (
      prev &&
      (prev.endsWith(":") ||
        line.length < 28 ||
        (/^\d/.test(line) && line.length < 70 && !/[.!]$/.test(prev)))
    )
      steps[steps.length - 1] = prev + " " + line;
    else steps.push(line.replace(/^(step\s*\d+\s*[:.-]\s*)/i, ""));
  }
  return steps;
}

/** A short title from the first clause of a step, e.g. "Heat the oil". */
export function stepTitle(body: string) {
  const first = body
    .replace(/^\d+[.)]\s*/, "")
    .replace(
      /\b\d+(?:[./]\d+)?\s*(?:tbsp|tsp|tbs|g|kg|ml|l|cups?|oz|lbs?|cloves?)\b\.?\s*(?:of\s+)?/gi,
      "",
    )
    .split(
      /[.,;:!?(]| and | then | until | while | so that | before | after /i,
    )[0]
    .replace(/\s+/g, " ")
    .trim();
  const words = first.split(" ");
  // Long sentences are shortened with an ellipsis, never cut off silently.
  const long = words.length > 9;
  const cut = words.slice(0, long ? 8 : 9);
  if (long)
    while (
      cut.length > 2 &&
      /^(a|an|the|in|of|to|with|into|on|for|over|from|at|your|some|it)$/i.test(
        cut[cut.length - 1],
      )
    )
      cut.pop();
  const title = cut.join(" ") + (long ? "…" : "");
  return title ? title[0].toUpperCase() + title.slice(1) : "";
}

/** The longest time mentioned in a step, for a timer. 0 when none. */
export function stepSeconds(body: string) {
  let best = 0;
  const re =
    /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;
  for (const m of body.matchAll(re)) {
    const value = Number(m[2] ?? m[1]);
    const unit = m[3].toLowerCase();
    const s = unit.startsWith("h")
      ? value * 3600
      : unit.startsWith("m")
        ? value * 60
        : value;
    if (s > best) best = s;
  }
  return Math.min(best, 4 * 3600);
}

const stepCache = new Map<string, CookStep[]>();
/** Steps with titles and timers. Kept per text because a cook reopens recipes. */
export function methodSteps(method: string): CookStep[] {
  let hit = stepCache.get(method);
  if (!hit) {
    hit = instructionSteps(method).map((body) => ({
      body,
      title: stepTitle(body),
      seconds: stepSeconds(body),
    }));
    if (stepCache.size > 40) stepCache.clear();
    stepCache.set(method, hit);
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
export function libraryCookRecipe(
  recipe: LibraryRecipe,
  instructions: string,
  texts?: string[],
): CookRecipe {
  const n = recipe.nutrition;
  return {
    id: recipe.id,
    source: "library",
    title: texts?.[0] ?? recipe.title,
    image: recipe.image,
    minutes: recipe.minutes,
    servings: n.servings,
    cuisine: recipe.cuisine,
    ingredients: recipe.ingredients.map((i, index) => ({
      name: texts?.[index + 2] ?? i.name,
      amount: i.measure,
    })),
    steps: methodSteps(texts?.[1] ?? instructions),
    nutrition: libraryKcal(recipe)
      ? {
          kcal: n.kcal,
          protein: n.protein,
          carbs: n.carbs,
          fat: n.fat,
          estimate: true,
        }
      : null,
  };
}
