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
  Flame,
  Beef,
  Wheat,
  Droplet,
  LucideIcon,
} from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { useCook } from "@/state/store";
import { dayTotals, macroGoals, mealTotals, meals, Meal } from "@/domain/diary";
import { AnimatedRing, CountUp } from "./metrics";
import { Row, T } from "./ui";

export const mealIcons: Record<Meal, LucideIcon> = {
  Breakfast: Coffee,
  Lunch: Sandwich,
  Dinner: UtensilsCrossed,
  Snacks: Apple,
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const macroColors = {
  protein: "#E0565B",
  carbs: "#E5A23A",
  fat: "#3E8BE0",
};

/** Cal AI style summary: calories left with a ring, eaten and burned, then macros. */
export function DiarySummary({ day }: { day: string }) {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goals = macroGoals(useCook((s) => s.goals));
  const total = dayTotals(diary, day);
  const remaining = goals.kcal - total.kcal;
  const over = remaining < 0;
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
  const macros = [
    {
      key: "protein",
      label: "Protein",
      icon: Beef,
      eaten: total.protein,
      goal: goals.protein,
    },
    {
      key: "carbs",
      label: "Carbs",
      icon: Wheat,
      eaten: total.carbs,
      goal: goals.carbs,
    },
    {
      key: "fat",
      label: "Fat",
      icon: Droplet,
      eaten: total.fat,
      goal: goals.fat,
    },
  ] as const;
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          borderRadius: 28,
          backgroundColor: c.bg,
          borderWidth: 1.5,
          borderColor: c.border,
          padding: 20,
          gap: 18,
        }}
      >
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1, gap: 2 }}>
            <CountUp
              value={Math.abs(remaining)}
              bold
              size={48}
              style={{ letterSpacing: -1.8 }}
            />
            <T muted size={15}>
              {over ? "Calories over" : "Calories left"}
            </T>
          </View>
          <AnimatedRing
            value={total.kcal / Math.max(1, goals.kcal)}
            size={104}
            stroke={10}
            color={over ? c.danger : c.primary}
          >
            <Flame size={28} color={c.text} strokeWidth={2} />
          </AnimatedRing>
        </Row>
        <Row
          style={{
            borderTopWidth: 1,
            borderColor: c.border,
            paddingTop: 14,
            justifyContent: "space-between",
          }}
        >
          <Stat label="Eaten" value={fmt(total.kcal)} />
          <View
            style={{
              width: 1,
              alignSelf: "stretch",
              backgroundColor: c.border,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              burned === null
                ? `Connect ${healthName} to see calories burned`
                : `${burned} kcal burned`
            }
            disabled={burned !== null}
            onPress={() => router.push("/health")}
            style={{ flex: 1, alignItems: "center" }}
          >
            <Stat
              label="Burned"
              value={burned === null ? "Connect" : fmt(burned)}
            />
          </Pressable>
          <View
            style={{
              width: 1,
              alignSelf: "stretch",
              backgroundColor: c.border,
            }}
          />
          <Stat label="Goal" value={fmt(goals.kcal)} />
        </Row>
      </View>
      <Row style={{ gap: 10 }}>
        {macros.map((m) => {
          const left = m.goal - m.eaten;
          const color = macroColors[m.key];
          return (
            <View
              key={m.key}
              accessible
              accessibilityLabel={`${m.label}: ${Math.round(m.eaten)} of ${m.goal} grams`}
              style={{
                flex: 1,
                minWidth: 0,
                borderRadius: 22,
                borderWidth: 1.5,
                borderColor: c.border,
                padding: 14,
                gap: 12,
              }}
            >
              <View>
                <CountUp
                  value={Math.abs(left)}
                  bold
                  size={20}
                  format={(n) => Math.round(n) + "g"}
                />
                <T muted size={13} numberOfLines={1}>
                  {m.label + (left < 0 ? " over" : " left")}
                </T>
              </View>
              <AnimatedRing
                value={m.eaten / Math.max(1, m.goal)}
                size={58}
                stroke={6}
                color={left < 0 ? c.danger : color}
              >
                <m.icon size={18} color={color} strokeWidth={2.2} />
              </AnimatedRing>
            </View>
          );
        })}
      </Row>
    </View>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 1 }}>
      <T bold size={17} original>
        {value}
      </T>
      <T muted size={12}>
        {label}
      </T>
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
