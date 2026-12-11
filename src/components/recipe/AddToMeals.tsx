import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "@/services/haptics";
import { Check, Minus, Plus, PlusCircle } from "lucide-react-native";
import { CookSheet } from "@/components/CookSheet";
import { Button, Chip, IconButton, Row, T } from "@/components/ui";
import { NutritionPanel } from "./NutritionPanel";
import { dayKey } from "@/domain/activity";
import { mealForTime, meals, type Meal } from "@/domain/diary";
import { formatAmount, type CookRecipe } from "@/domain/cook-recipe";
import { useCook } from "@/state/store";

/** "Add to my meals": pick a meal and portion, then log it to today's diary. */
export function useAddToMeals(recipe: CookRecipe, { primary = false }: { primary?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [meal, setMeal] = useState<Meal>(() => mealForTime());
  const [portion, setPortion] = useState(1);
  const [added, setAdded] = useState<Meal | null>(null);
  const logFood = useCook((s) => s.logFood);
  const n = recipe.nutrition;
  const add = () => {
    if (!n) return;
    logFood({
      day: dayKey(),
      meal,
      name:
        portion === 1
          ? recipe.title
          : `${recipe.title} (${formatAmount(portion)}x)`,
      kcal: Math.round(n.kcal * portion),
      protein: Math.round(n.protein * portion),
      carbs: Math.round(n.carbs * portion),
      fat: Math.round(n.fat * portion),
      recipeId: recipe.id,
    });
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    setAdded(meal);
    setOpen(false);
  };
  const button = n ? (
    <Button
      secondary={!primary || !!added}
      icon={added ? Check : PlusCircle}
      label={added ? `Added to ${added}` : "Add to my meals"}
      onPress={() => (added ? router.push("/diary") : setOpen(true))}
    />
  ) : null;
  const sheet = n ? (
    <CookSheet
      visible={open}
      onClose={() => setOpen(false)}
      title="Add to my meals"
    >
      <View style={{ gap: 16 }}>
        <Row style={{ flexWrap: "wrap" }}>
          {meals.map((m) => (
            <Chip
              key={m}
              label={m}
              selected={meal === m}
              onPress={() => setMeal(m)}
            />
          ))}
        </Row>
        <Row style={{ justifyContent: "space-between" }}>
          <T bold size={17}>
            Servings
          </T>
          <Row style={{ gap: 10 }}>
            <IconButton
              icon={Minus}
              label="Less"
              onPress={() => setPortion((p) => Math.max(0.5, p - 0.5))}
            />
            <T
              bold
              size={18}
              original
              style={{ minWidth: 36, textAlign: "center" }}
            >
              {formatAmount(portion)}
            </T>
            <IconButton
              icon={Plus}
              label="More"
              onPress={() => setPortion((p) => Math.min(6, p + 0.5))}
            />
          </Row>
        </Row>
        <NutritionPanel nutrition={n} portion={portion} source={recipe.source} />
        <Button label={`Add to ${meal}`} onPress={add} />
      </View>
    </CookSheet>
  ) : null;
  return { button, sheet };
}
