import { recipeLibrary } from "./recipeLibrary";

/**
 * The most common canonical ingredients across the recipe library. Used as the
 * candidate list for "alternatives to buy" substitutions, so suggestions are
 * real groceries rather than the small hand-written catalogue.
 */
export const commonFoods: string[] = (() => {
  const counts = new Map<string, number>();
  for (const r of recipeLibrary)
    for (const f of r.foods) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([name, n]) => n >= 3 && name.length > 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 220)
    .map(([name]) => name);
})();
