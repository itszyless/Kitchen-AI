import { tokens } from "@/theme/tokens";
import { View } from "react-native";
import { Flame } from "lucide-react-native";
import { Bar, macroColors } from "@/components/diary";
import { Row, T } from "@/components/ui";
import { macroGoals } from "@/domain/diary";
import type { CookNutrition, CookRecipe } from "@/domain/cook-recipe";
import { useCook } from "@/state/store";
import { useTranslate } from "@/i18n";
import { useTheme } from "@/theme/useTheme";

/** Calories and macros for one serving, with each value's share of the daily goal. */
export function NutritionPanel({
  nutrition,
  portion = 1,
  source,
}: {
  nutrition: CookNutrition;
  portion?: number;
  /** AI recipes say who estimated the values. */
  source?: CookRecipe["source"];
}) {
  const c = useTheme();
  const t = useTranslate();
  const goals = macroGoals(useCook((s) => s.goals));
  const kcal = Math.round(nutrition.kcal * portion);
  const macros = [
    {
      key: "carbs",
      label: "Carbs",
      value: nutrition.carbs * portion,
      goal: goals.carbs,
    },
    {
      key: "protein",
      label: "Protein",
      value: nutrition.protein * portion,
      goal: goals.protein,
    },
    {
      key: "fat",
      label: "Fat",
      value: nutrition.fat * portion,
      goal: goals.fat,
    },
  ] as const;
  const share = Math.round((kcal / Math.max(1, goals.kcal)) * 100);
  return (
    <View
      style={{
        borderRadius: 24,
        backgroundColor: c.surface,
        ...(c.dark ? { borderWidth: 1, borderColor: c.border } : null),
        ...tokens.shadow.card,
        padding: 18,
        gap: 16,
      }}
    >
      <Row style={{ gap: 14 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: c.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Flame size={24} color={c.text} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Row style={{ gap: 6, alignItems: "baseline" }}>
            <T bold size={30} original style={{ letterSpacing: -0.8 }}>
              {String(kcal)}
            </T>
            <T muted size={15}>
              kcal
            </T>
          </Row>
          <T muted size={13} original>
            {t(portion === 1 ? "per serving" : "for your portion") +
              " · " +
              t(share + "% of your daily goal")}
          </T>
        </View>
        {nutrition.estimate ? (
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <T size={12} bold>
              Estimate
            </T>
          </View>
        ) : null}
      </Row>
      <Row style={{ gap: 14 }}>
        {macros.map((m) => (
          <View
            key={m.key}
            accessible
            accessibilityLabel={`${m.label}: ${Math.round(m.value)} g`}
            style={{ flex: 1, gap: 6 }}
          >
            <T bold size={16} original>
              {Math.round(m.value) + " g"}
            </T>
            <T muted size={12} numberOfLines={1}>
              {m.label}
            </T>
            <Bar
              value={m.value / Math.max(1, m.goal)}
              color={macroColors[m.key]}
            />
          </View>
        ))}
      </Row>
      {nutrition.estimate ? (
        <T muted size={12}>
          {source === "ai"
            ? "Estimated by AI. Actual values depend on brands and portions."
            : "Estimated from the ingredient list. Actual values depend on brands and portions."}
        </T>
      ) : null}
    </View>
  );
}
