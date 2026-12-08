import { useState } from "react";
import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Check, Plus, Minus, Clock, Users, ChefHat, ShoppingBasket } from "lucide-react-native";
import { useLanguage } from "@/i18n";
import {
  Back,
  Screen,
  T,
  Row,
  IconButton,
  Panel,
  Button,
  Empty,
  Progress,
} from "@/components/ui";
import { RecipeHero, RecipeSheet } from "@/components/recipe/RecipeHero";
import { NutritionPanel } from "@/components/recipe/NutritionPanel";
import { useAddToMeals } from "@/components/recipe/AddToMeals";
import { StepsPeek } from "@/components/recipe/StepsPeek";
import { AskChef } from "@/components/recipe/AskChef";
import { recipes, ingredientById } from "@/data/catalog";
import { eligible, match, available, substitutes } from "@/domain/matching";
import { formatAmount, fromCatalog } from "@/domain/cook-recipe";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { AISubstitutions } from "@/components/AISubstitutions";
const names = Object.fromEntries(
  Object.values(ingredientById).map((i) => [i.id, i.name]),
);
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = recipes.find((r) => r.id === id);
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const addShopping = useCook((s) => s.addShopping);
  const [servings, setServings] = useState(
    Math.min(p.household || r?.servings || 2, 8),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const c = useTheme();
  const language = useLanguage((s) => s.language);
  const [original, setOriginal] = useState(false);
  const cook = r ? fromCatalog(r, names) : null;
  const meals = useAddToMeals(
    cook ?? { id: "", source: "catalog", title: "", minutes: null, servings: 1, ingredients: [], steps: [], nutrition: null },
  );
  if (!r)
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          title="Recipe not found"
          body="Return to Discover to choose another recipe."
        />
      </Screen>
    );
  if (!eligible(r, p))
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          title="This recipe doesn’t fit your preferences"
          body="It has been excluded based on your allergy or food preferences."
        />
      </Screen>
    );
  const m = match(r, pantry, servings);
  const start = () =>
    router.push({
      pathname: "/cook/[id]",
      params: { id: r.id, servings: String(servings) },
    });
  return (
    <Screen
      style={{ paddingTop: 0, gap: 18 }}
      footer={<Button icon={ChefHat} label="Start cooking" onPress={start} />}
    >
      <RecipeHero id={r.id} image={r.image} title={r.title} />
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
              {r.source === "Kitchen AI" ? "Kitchen AI recipe" : "Community"}
            </T>
          </View>
          <T muted size={14}>
            {r.cuisine}
          </T>
        </Row>
        <View style={{ gap: 6 }}>
          <T bold size={30} original={original}>
            {r.title}
          </T>
          <T muted size={16} original={original}>
            {r.subtitle}
          </T>
        </View>
        {language !== "en" ? (
          <Button
            secondary
            label={original ? "Show translation" : "Show original"}
            onPress={() => setOriginal(!original)}
          />
        ) : null}
        <Row style={{ gap: 16 }}>
          {r.minutes ? (
            <Row style={{ gap: 6 }}>
              <Clock size={16} color={c.muted} />
              <T muted size={14} original>
                {r.minutes + " min"}
              </T>
            </Row>
          ) : null}
          <Row style={{ gap: 6 }}>
            <Users size={16} color={c.muted} />
            <T muted size={14}>
              {r.servings === 1 ? "1 serving" : r.servings + " servings"}
            </T>
          </Row>
          <T muted size={14}>
            {r.steps.length + " steps"}
          </T>
        </Row>
        {cook?.nutrition ? <NutritionPanel nutrition={cook.nutrition} /> : null}
        {meals.button}
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 20,
            padding: 16,
            gap: 10,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <T bold size={15}>
              {m.score}% in your pantry
            </T>
            <T muted size={14}>
              {m.missing.length} missing
            </T>
          </Row>
          <Progress value={m.score} />
        </View>
      </RecipeSheet>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T bold size={22}>
          Ingredients
        </T>
        <Row style={{ gap: 8 }}>
          <IconButton
            icon={Minus}
            label="Fewer servings"
            onPress={() => {
              setServings((s) => Math.max(1, s - 1));
              setAdded(false);
            }}
          />
          <T bold>{servings} servings</T>
          <IconButton
            icon={Plus}
            label="More servings"
            onPress={() => {
              setServings((s) => Math.min(12, s + 1));
              setAdded(false);
            }}
          />
        </Row>
      </Row>
      {r.ingredients.map((i) => {
        const amount =
          Math.round(((i.quantity * servings) / r.servings) * 10) / 10;
        const owned = available(i, pantry) >= amount;
        const swaps = substitutes(i.ingredientId, p.allergies, pantry, p.diet);
        return (
          <View
            key={i.ingredientId}
            style={{
              gap: 12,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                "Ingredient details for " + ingredientById[i.ingredientId].name
              }
              onPress={() =>
                setSelected(selected === i.ingredientId ? null : i.ingredientId)
              }
            >
              <Row>
                {owned ? (
                  <Check size={20} color={c.primary} />
                ) : (
                  <Plus size={20} color={c.muted} />
                )}
                <View style={{ flex: 1 }}>
                  <T bold>{ingredientById[i.ingredientId].name}</T>
                  <T muted size={12}>
                    {owned
                      ? "You have it"
                      : i.optional
                        ? "Optional"
                        : "Missing"}
                    {swaps.some((s) => s.owned)
                      ? " · Substitute in pantry"
                      : ""}
                  </T>
                </View>
                <T original>
                  {formatAmount(amount) + " " + (i.unit === "piece" ? "" : i.unit)}
                </T>
              </Row>
            </Pressable>
            {selected === i.ingredientId ? (
              <Panel>
                <T bold>Substitution ideas</T>
                <AISubstitutions
                  ingredient={`${amount} ${i.unit} ${ingredientById[i.ingredientId].name}`}
                  recipe={
                    r.title +
                    "\nIngredients:\n" +
                    r.ingredients
                      .map(
                        (item) =>
                          `${item.quantity} ${item.unit} ${ingredientById[item.ingredientId].name}`,
                      )
                      .join("\n") +
                    "\nMethod:\n" +
                    r.steps.map((step) => step.body).join("\n")
                  }
                />
              </Panel>
            ) : null}
          </View>
        );
      })}
      <Button
        secondary
        icon={added ? Check : ShoppingBasket}
        disabled={!m.missing.length || added}
        label={
          added
            ? "Added to shopping list"
            : m.missing.length
              ? "Add missing ingredients to list"
              : "Pantry is ready"
        }
        onPress={() => {
          addShopping(m.missing);
          setAdded(true);
        }}
      />
      <T bold size={22}>
        The steps
      </T>
      <StepsPeek steps={cook!.steps} original={original} />
      {cook ? <AskChef recipe={cook} /> : null}
      <T size={12} muted>
        Always check ingredient labels and allergy cross-contact risks.
      </T>
      {meals.sheet}
    </Screen>
  );
}
