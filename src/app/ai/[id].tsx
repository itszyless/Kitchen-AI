import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ChefHat, Clock, Minus, Plus, RefreshCw, Sparkles, TriangleAlert, Users } from "lucide-react-native";
import { Back, Button, Empty, IconButton, Row, Screen, T } from "@/components/ui";
import { PhotoButton, RecipeSheet } from "@/components/recipe/RecipeHero";
import { NutritionPanel } from "@/components/recipe/NutritionPanel";
import { useAddToMeals } from "@/components/recipe/AddToMeals";
import { StepsPeek } from "@/components/recipe/StepsPeek";
import { AskChef } from "@/components/recipe/AskChef";
import { scaleMeasure } from "@/domain/cook-recipe";
import { useAIRecipes } from "@/state/ai-recipes";
import { useCook } from "@/state/store";
import { goBack } from "@/lib/nav";
import { useTheme } from "@/theme/useTheme";

const blank = { id: "", source: "ai" as const, title: "", minutes: null, servings: 1, ingredients: [], steps: [], nutrition: null };

export default function AIRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useAIRecipes((s) => s.recipes.find((r) => r.id === id));
  const household = useCook((s) => s.preferences.household);
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [servings, setServings] = useState<number | null>(null);
  const meals = useAddToMeals(recipe ?? blank);
  if (!recipe)
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty title="Recipe not found" body="It may have been deleted from this device." />
      </Screen>
    );
  const count = servings ?? recipe.servings;
  const factor = count / recipe.servings;
  return (
    <Screen
      style={{ paddingTop: 0, gap: 18 }}
      footer={
        <Button
          icon={ChefHat}
          label="Start cooking"
          onPress={() =>
            router.push({ pathname: "/cook/[id]", params: { id: recipe.id, src: "ai", servings: String(count) } })
          }
        />
      }
    >
      <View style={{ marginHorizontal: -20, height: 260 }}>
        <Svg width="100%" height="100%" style={{ position: "absolute" }}>
          <Defs>
            <LinearGradient id="ai" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={c.dark ? "#2A2238" : "#FFE8C7"} />
              <Stop offset="1" stopColor={c.dark ? "#16131D" : "#FFD1DC"} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#ai)" />
        </Svg>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Sparkles size={64} color={c.dark ? "#F5D58A" : "#B5562C"} strokeWidth={1.4} />
        </View>
        <View style={{ position: "absolute", top: Math.max(insets.top, 16), left: 16 }}>
          <PhotoButton icon={ArrowLeft} label="Go back" onPress={goBack} />
        </View>
      </View>
      <RecipeSheet>
        <Row style={{ justifyContent: "space-between" }}>
          <Row style={{ gap: 6, backgroundColor: c.surface, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Sparkles size={13} color={c.text} />
            <T size={13} style={{ fontWeight: "600" }}>
              Created with AI
            </T>
          </Row>
          {recipe.cuisine ? (
            <T muted size={14} original>
              {recipe.cuisine}
            </T>
          ) : null}
        </Row>
        <View style={{ gap: 6 }}>
          <T bold size={30} original>
            {recipe.title}
          </T>
          {recipe.subtitle ? (
            <T muted size={16} original>
              {recipe.subtitle}
            </T>
          ) : null}
        </View>
        <Row style={{ gap: 16 }}>
          <Row style={{ gap: 6 }}>
            <Clock size={16} color={c.muted} />
            <T muted size={14} original>
              {recipe.minutes + " min"}
            </T>
          </Row>
          <Row style={{ gap: 6 }}>
            <Users size={16} color={c.muted} />
            <T muted size={14}>
              {recipe.servings + " servings"}
            </T>
          </Row>
          <T muted size={14}>
            {recipe.steps.length + " steps"}
          </T>
        </Row>
        {recipe.allergens.length ? (
          <Row style={{ gap: 10, alignItems: "flex-start", backgroundColor: c.surface, borderRadius: 16, padding: 12 }}>
            <TriangleAlert size={18} color={c.text} />
            <T size={14} style={{ flex: 1 }}>
              {"Contains: " + recipe.allergens.join(", ")}
            </T>
          </Row>
        ) : null}
        {recipe.nutrition ? <NutritionPanel nutrition={recipe.nutrition} source="ai" /> : null}
        {meals.button}
      </RecipeSheet>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T bold size={22}>
          Ingredients
        </T>
        <Row style={{ gap: 8 }}>
          <IconButton icon={Minus} label="Fewer servings" onPress={() => setServings(Math.max(1, count - 1))} />
          <T bold>{count} servings</T>
          <IconButton icon={Plus} label="More servings" onPress={() => setServings(Math.min(12, count + 1))} />
        </Row>
      </Row>
      <View>
        {recipe.ingredients.map((i, n) => (
          <Row key={n} style={{ justifyContent: "space-between", borderBottomWidth: 1, borderColor: c.border, paddingVertical: 13, gap: 12 }}>
            <Row style={{ flex: 1, gap: 8 }}>
              <T original style={{ flexShrink: 1 }}>
                {i.name}
              </T>
              {recipe.fromPantry.includes(i.name) ? (
                <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: c.surface }}>
                  <T size={11} bold>
                    In pantry
                  </T>
                </View>
              ) : null}
            </Row>
            <T muted original style={{ maxWidth: "45%", textAlign: "right" }}>
              {scaleMeasure(i.amount, factor)}
            </T>
          </Row>
        ))}
      </View>
      {household && household !== recipe.servings && servings === null ? (
        <T muted size={12}>
          {"Written for " + recipe.servings + " servings. Adjust above if you need more."}
        </T>
      ) : null}
      <T bold size={22}>
        The steps
      </T>
      <StepsPeek steps={recipe.steps} original />
      <AskChef recipe={recipe} />
      <Button secondary icon={RefreshCw} label="Try another idea" onPress={() => router.replace("/create")} />
      <T size={12} muted>
        Created with AI from your pantry and preferences. Nutrition is an estimate. Always check labels for allergens.
      </T>
      {meals.sheet}
    </Screen>
  );
}
