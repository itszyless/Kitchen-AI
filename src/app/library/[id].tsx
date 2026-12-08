import { useState } from "react";
import { Linking, View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Clock, Minus, Plus, Users, ChefHat } from "lucide-react-native";
import { useRecipeTranslation } from "@/components/RecipeTranslation";
import { AISubstitutions } from "@/components/AISubstitutions";
import { RecipeHero, RecipeSheet } from "@/components/recipe/RecipeHero";
import { NutritionPanel } from "@/components/recipe/NutritionPanel";
import { useAddToMeals } from "@/components/recipe/AddToMeals";
import { StepsPeek } from "@/components/recipe/StepsPeek";
import { AskChef } from "@/components/recipe/AskChef";
import { Screen, Back, T, Button, Row, Empty, IconButton } from "@/components/ui";
import {
  recipeLibrary,
  libraryEligible,
  libraryCookRecipe,
} from "@/data/recipeLibrary";
import { scaleMeasure } from "@/domain/cook-recipe";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

export default function LibraryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = recipeLibrary.find((r) => r.id === id);
  const p = useCook((s) => s.preferences);
  const [selected, setSelected] = useState<number | null>(null);
  const c = useTheme();
  const translation = useRecipeTranslation(
    recipe?.id ?? "",
    recipe
      ? [recipe.title, recipe.instructions, ...recipe.ingredients.map((i) => i.name)]
      : [],
  );
  const cook = recipe ? libraryCookRecipe(recipe, translation.texts) : null;
  const [servings, setServings] = useState<number | null>(null);
  const meals = useAddToMeals(
    cook ?? {
      id: "",
      source: "library",
      title: "",
      minutes: null,
      servings: 1,
      ingredients: [],
      steps: [],
      nutrition: null,
    },
  );
  if (!recipe || !cook || !libraryEligible(recipe, p))
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          title="Recipe unavailable"
          body="This recipe doesn’t fit your allergy or diet settings."
        />
      </Screen>
    );
  const count = servings ?? Math.min(p.household || cook.servings, 12);
  const factor = count / cook.servings;
  const start = () =>
    router.push({
      pathname: "/cook/[id]",
      params: { id: recipe.id, src: "library", servings: String(count) },
    });
  return (
    <Screen
      style={{ paddingTop: 0, gap: 18 }}
      footer={<Button icon={ChefHat} label="Start cooking" onPress={start} />}
    >
      <RecipeHero id={recipe.id} image={recipe.image} title={cook.title} />
      <RecipeSheet>
        <Row style={{ justifyContent: "space-between" }}>
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
            }}
          >
            <T size={13} style={{ fontWeight: "600" }}>
              Community
            </T>
          </View>
          <T muted size={14}>
            {[recipe.cuisine, recipe.category].filter(Boolean).join(" · ")}
          </T>
        </Row>
        <T bold size={30} original>
          {cook.title}
        </T>
        <Row style={{ gap: 16 }}>
          {recipe.minutes ? (
            <Row style={{ gap: 6 }}>
              <Clock size={16} color={c.muted} />
              <T muted size={14} original>
                {recipe.minutes + " min"}
              </T>
            </Row>
          ) : null}
          <Row style={{ gap: 6 }}>
            <Users size={16} color={c.muted} />
            <T muted size={14}>
              {cook.servings + " servings"}
            </T>
          </Row>
          <T muted size={14}>
            {cook.steps.length + " steps"}
          </T>
        </Row>
        {translation.control}
        {cook.nutrition ? <NutritionPanel nutrition={cook.nutrition} /> : null}
        {meals.button}
      </RecipeSheet>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T bold size={22}>
          Ingredients
        </T>
        <Row style={{ gap: 8 }}>
          <IconButton
            icon={Minus}
            label="Fewer servings"
            onPress={() => setServings(Math.max(1, count - 1))}
          />
          <T bold>{count} servings</T>
          <IconButton
            icon={Plus}
            label="More servings"
            onPress={() => setServings(Math.min(12, count + 1))}
          />
        </Row>
      </Row>
      <View>
        {cook.ingredients.map((i, n) => (
          <View key={n} style={{ gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Substitutions for ${i.name}`}
              onPress={() => setSelected(selected === n ? null : n)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Row
                style={{
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderColor: c.border,
                  paddingVertical: 13,
                  gap: 12,
                }}
              >
                <T original style={{ flex: 1 }}>
                  {i.name}
                </T>
                <T muted original style={{ maxWidth: "45%", textAlign: "right" }}>
                  {scaleMeasure(i.amount, factor)}
                </T>
              </Row>
            </Pressable>
            {selected === n ? (
              <AISubstitutions
                ingredient={scaleMeasure(i.amount, factor) + " " + i.name}
                recipe={
                  recipe.title +
                  "\nIngredients:\n" +
                  recipe.ingredients.map((item) => item.measure + " " + item.name).join("\n") +
                  "\nMethod:\n" +
                  recipe.instructions
                }
              />
            ) : null}
          </View>
        ))}
      </View>
      <T muted size={12}>
        Tap an ingredient to find a substitute for this recipe.
      </T>
      <T bold size={22}>
        The steps
      </T>
      <StepsPeek steps={cook.steps} original />
      <AskChef recipe={cook} />
      {/^https:\/\//.test(recipe.sourceUrl) ? (
        <Button
          label="Read original source"
          secondary
          onPress={() => void Linking.openURL(recipe.sourceUrl)}
        />
      ) : null}
      <T size={12} muted>
        From TheMealDB · Community contributed. Always check ingredient labels
        and allergy cross-contact risks.
      </T>
      {meals.sheet}
    </Screen>
  );
}
