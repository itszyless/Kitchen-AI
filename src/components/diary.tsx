import { useEffect, useState } from "react";
import { View, Pressable } from "react-native";
import { activeEnergyToday, healthName } from "@/services/health";
import { dayKey } from "@/domain/activity";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  Coffee,
  Sandwich,
  UtensilsCrossed,
  Apple,
  Plus,
  LucideIcon,
} from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { useCook } from "@/state/store";
import { dayTotals, mealTotals, meals, Meal } from "@/domain/diary";
import { Ring } from "./metrics";
import { Progress, Row, T } from "./ui";

export const mealIcons: Record<Meal, LucideIcon> = {
  Breakfast: Coffee,
  Lunch: Sandwich,
  Dinner: UtensilsCrossed,
  Snacks: Apple,
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** Daily calorie summary: eaten, remaining in a ring, and goal, plus protein. */
export function DiarySummary({ day }: { day: string }) {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goals = useCook((s) => s.goals);
  const total = dayTotals(diary, day);
  const [burned, setBurned] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    if (day === dayKey())
      void activeEnergyToday().then((v) => {
        if (active) setBurned(v);
      });
    return () => {
      active = false;
    };
  }, [day]);
  const remaining = goals.kcal - total.kcal;
  const over = remaining < 0;
  return (
    <View
      style={{
        borderRadius: 28,
        borderWidth: 1.5,
        borderColor: c.border,
        paddingVertical: 22,
        paddingHorizontal: 18,
        gap: 20,
      }}
    >
      <Row style={{ justifyContent: "space-between", gap: 8 }}>
        <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
          <T bold size={22} original>
            {fmt(total.kcal)}
          </T>
          <T muted size={14}>
            Eaten
          </T>
        </View>
        <Ring
          value={total.kcal / Math.max(1, goals.kcal)}
          size={136}
          stroke={10}
        >
          <T bold size={30} original style={{ letterSpacing: -1 }}>
            {fmt(Math.abs(remaining))}
          </T>
          <T muted size={13}>
            {over ? "kcal over" : "kcal left"}
          </T>
          <T muted size={12} original>
            {`of ${fmt(goals.kcal)}`}
          </T>
        </Ring>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            burned === null
              ? `Connect ${healthName} to see calories burned`
              : `${burned} kcal burned`
          }
          disabled={burned !== null}
          onPress={() => router.push("/health")}
          style={{ flex: 1, alignItems: "center", gap: 2 }}
        >
          <T bold size={22} original>
            {burned === null ? "–" : fmt(burned)}
          </T>
          <T muted size={14}>
            Burned
          </T>
          {burned === null ? (
            <T
              size={12}
              style={{ fontWeight: "700", textDecorationLine: "underline" }}
            >
              Connect
            </T>
          ) : null}
        </Pressable>
      </Row>
      <View style={{ gap: 8 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <T size={14} style={{ fontWeight: "600" }}>
            Protein
          </T>
          <T muted size={14} original>
            {`${fmt(total.protein)} / ${fmt(goals.protein)} g`}
          </T>
        </Row>
        <Progress value={(total.protein / Math.max(1, goals.protein)) * 100} />
      </View>
    </View>
  );
}

/** One row per meal with its logged calories and a quick add button. */
export function MealList({ day }: { day: string }) {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const open = (meal: Meal) => {
    void Haptics.selectionAsync().catch(() => {});
    router.push({ pathname: "/log", params: { meal, day } });
  };
  return (
    <View
      style={{
        borderRadius: 28,
        borderWidth: 1.5,
        borderColor: c.border,
        overflow: "hidden",
      }}
    >
      {meals.map((meal, index) => {
        const Icon = mealIcons[meal];
        const m = mealTotals(diary, day, meal);
        return (
          <Pressable
            key={meal}
            accessibilityRole="button"
            accessibilityLabel={`${meal}: ${m.kcal} kcal. Add food`}
            onPress={() => open(meal)}
            style={({ pressed }) => ({
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderTopWidth: index ? 1 : 0,
              borderColor: c.border,
              backgroundColor: pressed ? c.surface : c.bg,
            })}
          >
            <Row style={{ gap: 14 }}>
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: c.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={21} color={c.text} strokeWidth={1.9} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <T bold size={17}>
                  {meal}
                </T>
                <T muted size={14} numberOfLines={1} original>
                  {m.items.length
                    ? `${fmt(m.kcal)} kcal · ${m.items.map((i) => i.name).join(", ")}`
                    : "Nothing logged"}
                </T>
              </View>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: m.items.length ? c.surface : c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Plus
                  size={20}
                  color={m.items.length ? c.text : c.onPrimary}
                  strokeWidth={2.4}
                />
              </View>
            </Row>
          </Pressable>
        );
      })}
    </View>
  );
}
