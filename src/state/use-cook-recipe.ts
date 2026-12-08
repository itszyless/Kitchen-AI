import { recipes, ingredientById } from "@/data/catalog";
import { recipeLibrary, libraryEligible, libraryCookRecipe } from "@/data/recipeLibrary";
import { eligible } from "@/domain/matching";
import { fromCatalog, type CookRecipe } from "@/domain/cook-recipe";
import { useRecipeTranslation } from "@/components/RecipeTranslation";
import { useAIRecipes } from "./ai-recipes";
import { useCook } from "./store";

export type RecipeSource = CookRecipe["source"];
const names = Object.fromEntries(Object.values(ingredientById).map((i) => [i.id, i.name]));

/**
 * Any recipe the app can cook, by source and id. Returns null when it is
 * missing or excluded by the cook's allergy and diet settings.
 */
export function useCookRecipe(id: string, source: RecipeSource = "catalog"): CookRecipe | null {
  const preferences = useCook((s) => s.preferences);
  const ai = useAIRecipes((s) => (source === "ai" ? s.recipes.find((r) => r.id === id) : undefined));
  const library = source === "library" ? recipeLibrary.find((r) => r.id === id) : undefined;
  const translation = useRecipeTranslation(
    library?.id ?? "",
    library ? [library.title, library.instructions, ...library.ingredients.map((i) => i.name)] : [],
  );
  if (source === "ai") return ai ?? null;
  if (source === "library")
    return library && libraryEligible(library, preferences) ? libraryCookRecipe(library, translation.texts) : null;
  const r = recipes.find((x) => x.id === id);
  return r && eligible(r, preferences) ? fromCatalog(r, names) : null;
}
