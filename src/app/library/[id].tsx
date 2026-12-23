import { useState } from "react";
import { Linking } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SearchX, WifiOff } from "lucide-react-native";
import { AISubstitutions } from "@/components/AISubstitutions";
import { useRecipeTranslation } from "@/components/RecipeTranslation";
import {
  IngredientRow,
  RecipePage,
  RecipePageSkeleton,
} from "@/components/recipe/RecipePage";
import { Back, Button, Empty, Screen, T } from "@/components/ui";
import { scaleMeasure } from "@/domain/cook-recipe";
import { libraryCookRecipe, libraryEligible } from "@/domain/library";
import { retryLibrary, useLibraryRecipe } from "@/state/library";
import { useCook } from "@/state/store";

export default function LibraryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recipe, method, loading, failed } = useLibraryRecipe(id);
  const p = useCook((s) => s.preferences);
  const [selected, setSelected] = useState<number | null>(null);
  const [chosen, setServings] = useState<number | null>(null);
  const translation = useRecipeTranslation(
    recipe && method ? recipe.id : "",
    recipe && method
      ? [
          recipe.title,
          method.instructions,
          ...recipe.ingredients.map((i) => i.name),
        ]
      : [],
  );
  if (loading) return <RecipePageSkeleton />;
  if (failed)
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          icon={WifiOff}
          title="Something went wrong"
          body="Could not load your recipes. Please check your connection."
        >
          <Button secondary label="Try again" onPress={retryLibrary} />
        </Empty>
      </Screen>
    );
  if (!recipe || !method || !libraryEligible(recipe, p))
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          icon={SearchX}
          title={recipe ? "Recipe unavailable" : "Recipe not found"}
          body={
            recipe
              ? "It has been excluded based on your allergy or food preferences."
              : "Return to Discover to choose another recipe."
          }
        />
      </Screen>
    );
  const cook = libraryCookRecipe(
    recipe,
    method.instructions,
    translation.texts,
  );
  const servings = chosen ?? Math.min(p.household || cook.servings, 12);
  const factor = servings / cook.servings;
  const context = [
    recipe.title,
    "Ingredients:",
    ...recipe.ingredients.map((i) => i.measure + " " + i.name),
    "Method:",
    method.instructions,
  ].join("\n");
  return (
    <RecipePage
      recipe={cook}
      original
      servings={servings}
      onServings={setServings}
      badge={
        <T size={13} style={{ fontWeight: "600" }}>
          Community
        </T>
      }
      aside={[recipe.cuisine, recipe.category]
        .filter((x) => x && x !== "Miscellaneous")
        .join(" · ")}
      notice={translation.control}
      ingredients={cook.ingredients.map((i, n) => (
        <IngredientRow
          key={n}
          first={n === 0}
          original
          name={i.name}
          amount={scaleMeasure(i.amount, factor)}
          open={selected === n}
          onToggle={() => setSelected(selected === n ? null : n)}
        >
          <AISubstitutions
            ingredient={scaleMeasure(i.amount, factor) + " " + i.name}
            recipe={context}
          />
        </IngredientRow>
      ))}
      afterIngredients={
        <T muted size={13}>
          Tap an ingredient to find a substitute for this recipe.
        </T>
      }
      note="From TheMealDB · Community contributed. Always check ingredient labels and allergy cross-contact risks."
      after={
        /^https:\/\//.test(method.sourceUrl) ? (
          <Button
            label="Read original source"
            secondary
            onPress={() => void Linking.openURL(method.sourceUrl)}
          />
        ) : null
      }
    />
  );
}
