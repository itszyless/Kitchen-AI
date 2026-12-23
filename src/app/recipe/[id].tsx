import { useMemo, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Check, Plus, SearchX, ShoppingBasket } from "lucide-react-native";
import { AISubstitutions } from "@/components/AISubstitutions";
import { IngredientRow, RecipePage } from "@/components/recipe/RecipePage";
import {
  Back,
  Button,
  Card,
  Empty,
  Progress,
  Row,
  Screen,
  T,
} from "@/components/ui";
import { ingredientById, recipes } from "@/data/catalog";
import { fromCatalog } from "@/domain/cook-recipe";
import { available, eligible, match, substitutes } from "@/domain/matching";
import { amountText } from "@/domain/units";
import { useLanguage, useTranslate } from "@/i18n";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

const names = Object.fromEntries(
  Object.values(ingredientById).map((i) => [i.id, i.name]),
);

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const t = useTranslate();
  const r = recipes.find((x) => x.id === id);
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const addShopping = useCook((s) => s.addShopping);
  const language = useLanguage((s) => s.language);
  const [servings, setServings] = useState(
    Math.min(p.household || r?.servings || 2, 12),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [original, setOriginal] = useState(false);
  const cook = useMemo(() => (r ? fromCatalog(r, names) : null), [r]);
  if (!r || !cook || !eligible(r, p))
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          icon={SearchX}
          title={
            r ? "This recipe doesn’t fit your preferences" : "Recipe not found"
          }
          body={
            r
              ? "It has been excluded based on your allergy or food preferences."
              : "Return to Discover to choose another recipe."
          }
        />
      </Screen>
    );
  const m = match(r, pantry, servings);
  const context = [
    r.title,
    "Ingredients:",
    ...r.ingredients.map(
      (i) => `${i.quantity} ${i.unit} ${ingredientById[i.ingredientId].name}`,
    ),
    "Method:",
    ...r.steps.map((s) => s.body),
  ].join("\n");
  return (
    <RecipePage
      recipe={cook}
      original={original}
      subtitle={r.subtitle}
      servings={servings}
      onServings={(n) => {
        setServings(n);
        setAdded(false);
      }}
      badge={
        <T size={13} style={{ fontWeight: "600" }}>
          {r.source === "Kitchen AI" ? "Kitchen AI recipe" : "Community"}
        </T>
      }
      aside={r.cuisine}
      notice={
        language !== "en" ? (
          <Button
            small
            secondary
            label={original ? "Show translation" : "Show original"}
            onPress={() => setOriginal(!original)}
          />
        ) : null
      }
      panel={
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <T bold size={15}>{`${m.score}% in your pantry`}</T>
            <T muted size={14}>{`${m.missing.length} missing`}</T>
          </Row>
          <Progress value={m.score} />
        </Card>
      }
      ingredients={r.ingredients.map((i, n) => {
        const amount = (i.quantity * servings) / r.servings;
        const owned = available(i, pantry) >= amount;
        const swap =
          !owned &&
          substitutes(i.ingredientId, p.allergies, pantry, p.diet).some(
            (s) => s.owned,
          );
        return (
          <IngredientRow
            key={i.ingredientId}
            first={n === 0}
            name={ingredientById[i.ingredientId].name}
            amount={t(amountText(amount, i.unit))}
            status={
              owned
                ? "You have it"
                : swap
                  ? "Substitute in pantry"
                  : i.optional
                    ? "Optional"
                    : "Missing"
            }
            icon={
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: owned ? c.primary : c.soft,
                }}
              >
                {owned ? (
                  <Check size={15} color={c.onPrimary} strokeWidth={3} />
                ) : (
                  <Plus size={15} color={c.muted} strokeWidth={2.4} />
                )}
              </View>
            }
            open={selected === i.ingredientId}
            onToggle={() =>
              setSelected(selected === i.ingredientId ? null : i.ingredientId)
            }
          >
            <AISubstitutions
              ingredient={`${Math.round(amount * 10) / 10} ${i.unit} ${ingredientById[i.ingredientId].name}`}
              recipe={context}
            />
          </IngredientRow>
        );
      })}
      afterIngredients={
        <Button
          secondary
          icon={added || !m.missing.length ? Check : ShoppingBasket}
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
      }
      note="Always check ingredient labels and allergy cross-contact risks."
    />
  );
}
