import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import {
  RefreshCw,
  SearchX,
  Sparkles,
  TriangleAlert,
} from "lucide-react-native";
import { IngredientRow, RecipePage } from "@/components/recipe/RecipePage";
import { Back, Button, Empty, Row, Screen, T } from "@/components/ui";
import { scaleMeasure } from "@/domain/cook-recipe";
import { useAIRecipes } from "@/state/ai-recipes";
import { useTheme } from "@/theme/useTheme";

export default function AIRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useAIRecipes((s) => s.recipes.find((r) => r.id === id));
  const c = useTheme();
  const [chosen, setServings] = useState<number | null>(null);
  if (!recipe)
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          icon={SearchX}
          title="Recipe not found"
          body="It may have been deleted from this device."
        />
      </Screen>
    );
  const servings = chosen ?? recipe.servings;
  return (
    <RecipePage
      recipe={recipe}
      original
      saveable={false}
      subtitle={recipe.subtitle}
      servings={servings}
      onServings={setServings}
      hero={<AIHero />}
      badge={
        <Row style={{ gap: 6 }}>
          <Sparkles size={13} color={c.text} />
          <T size={13} style={{ fontWeight: "600" }}>
            Created with AI
          </T>
        </Row>
      }
      aside={recipe.cuisine}
      notice={
        recipe.allergens.length ? (
          <Row
            style={{
              gap: 10,
              alignItems: "flex-start",
              backgroundColor: c.surface,
              borderRadius: 16,
              padding: 14,
            }}
          >
            <TriangleAlert size={18} color={c.text} />
            <T size={14} style={{ flex: 1 }}>
              {"Contains: " + recipe.allergens.join(", ")}
            </T>
          </Row>
        ) : null
      }
      ingredients={recipe.ingredients.map((i, n) => (
        <IngredientRow
          key={n}
          first={n === 0}
          original
          name={i.name}
          status={recipe.fromPantry.includes(i.name) ? "In pantry" : undefined}
          amount={scaleMeasure(i.amount, servings / recipe.servings)}
        />
      ))}
      note="Created with AI from your pantry and preferences. Nutrition is an estimate. Always check labels for allergens."
      after={
        <Button
          secondary
          icon={RefreshCw}
          label="Try another idea"
          onPress={() => router.replace("/create")}
        />
      }
    />
  );
}

/** AI recipes have no photo, so the page opens on a calm gradient. */
function AIHero() {
  const c = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Svg width="100%" height="100%" style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="ai" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c.dark ? "#2A2238" : "#FFE8C7"} />
            <Stop offset="1" stopColor={c.dark ? "#16131D" : "#FFD1DC"} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ai)" />
      </Svg>
      <Sparkles
        size={64}
        color={c.dark ? "#F5D58A" : "#B5562C"}
        strokeWidth={1.4}
      />
    </View>
  );
}
