import { recipes, ingredientById } from "@/data/catalog";
import { libraryCookRecipe, libraryEligible } from "@/domain/library";
import { eligible } from "@/domain/matching";
import { fromCatalog, type CookRecipe } from "@/domain/cook-recipe";
import { useRecipeTranslation } from "@/components/RecipeTranslation";
import { useAIRecipes } from "./ai-recipes";
import { useLibraryRecipe } from "./library";
import { useCook } from "./store";

export type RecipeSource = CookRecipe["source"];
const names = Object.fromEntries(
  Object.values(ingredientById).map((i) => [i.id, i.name]),
);

/**
 * Any recipe the app can cook, by source and id. `recipe` is null when it is
 * missing or excluded by the cook's allergy and diet settings.
 */
export function useCookRecipe(
  id: string,
  source: RecipeSource = "catalog",
): { recipe: CookRecipe | null; loading: boolean; failed: boolean } {
  const preferences = useCook((s) => s.preferences);
  const ai = useAIRecipes((s) =>
    source === "ai" ? s.recipes.find((r) => r.id === id) : undefined,
  );
  const library = useLibraryRecipe(source === "library" ? id : undefined);
  const translation = useRecipeTranslation(
    library.recipe?.id ?? "",
    library.recipe && library.method
      ? [
          library.recipe.title,
          library.method.instructions,
          ...library.recipe.ingredients.map((i) => i.name),
        ]
      : [],
  );
  if (source === "ai")
    return { recipe: ai ?? null, loading: false, failed: false };
  if (source === "library")
    return {
      recipe:
        library.recipe &&
        library.method &&
        libraryEligible(library.recipe, preferences)
          ? libraryCookRecipe(
              library.recipe,
              library.method.instructions,
              translation.texts,
            )
          : null,
      loading: library.loading,
      failed: library.failed,
    };
  const r = recipes.find((x) => x.id === id);
  return {
    recipe: r && eligible(r, preferences) ? fromCatalog(r, names) : null,
    loading: false,
    failed: false,
  };
}
