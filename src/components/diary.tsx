import { useEffect, useState } from "react";
import { View, Pressable } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { activeEnergyToday, healthName } from "@/services/health";
import { dayKey } from "@/domain/activity";
import { router } from "expo-router";
import * as Haptics from "@/services/haptics";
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
import {
  dayTotals,
  macroGoals,
  mealGoal,
  mealTotals,
  meals,
  Meal,
} from "@/domain/diary";
import { CountUp } from "./metrics";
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

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** 240 degree gauge, open at the bottom, filled by `value` from 0 to 1. */
function Gauge({
  value,
  size,
  stroke,
  color,
}: {
  value: number;
  size: number;
  stroke: number;
  color: string;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const sweep = (240 * Math.PI) / 180;
  const start = Math.PI / 2 + (Math.PI * 2 - sweep) / 2;
  const point = (a: number) =>
    `${(cx + r * Math.cos(a)).toFixed(2)} ${(cx + r * Math.sin(a)).toFixed(2)}`;
  const d = `M${point(start)} A${r} ${r} 0 1 1 ${point(start + sweep)}`;
  const length = r * sweep;
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withTiming(Math.max(0, Math.min(1, value)), {
        duration: reduced ? 0 : 900,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [value, reduced, progress]);
  const props = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
    strokeOpacity: progress.get() > 0.004 ? 1 : 0,
  }));
  return (
    <Svg width={size} height={size * 0.86} style={{ position: "absolute" }}>
      <Path
        d={d}
        stroke={c.soft}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
      />
      <AnimatedPath
        d={d}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${length} ${length}`}
        animatedProps={props}
      />
    </Svg>
  );
}

/** Thin progress bar that grows to its value. */
export function Bar({ value, color }: { value: number; color: string }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(
      withTiming(Math.max(0, Math.min(1, value)), {
        duration: reduced ? 0 : 800,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [value, reduced, width]);
  const style = useAnimatedStyle(() => ({
    width: `${width.get() * 100}%`,
  }));
  return (
    <View
      style={{
        height: 6,
        borderRadius: 3,
        backgroundColor: c.soft,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[{ height: 6, borderRadius: 3, backgroundColor: color }, style]}
      />
    </View>
  );
}

/** Yazio style summary: eaten, calories remaining on a gauge, burned, then macro bars. */
export function DiarySummary({ day }: { day: string }) {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goals = macroGoals(useCook((s) => s.goals));
  const total = dayTotals(diary, day);
  const [burned, setBurned] = useState<number | null>(null);
  const isToday = day === dayKey();
  useEffect(() => {
    let active = true;
    if (isToday)
      void activeEnergyToday().then((v) => {
        if (active) setBurned(v);
      });
    return () => {
      active = false;
    };
  }, [isToday]);
  const budget = goals.kcal + (isToday && burned ? burned : 0);
  const remaining = budget - total.kcal;
  const over = remaining < 0;
  const macros = [
    { key: "carbs", label: "Carbs", eaten: total.carbs, goal: goals.carbs },
    {
      key: "protein",
      label: "Protein",
      eaten: total.protein,
      goal: goals.protein,
    },
    { key: "fat", label: "Fat", eaten: total.fat, goal: goals.fat },
  ] as const;
  const size = 176;
  return (
    <View
      style={{
        borderRadius: 28,
        backgroundColor: c.bg,
        borderWidth: 1.5,
        borderColor: c.border,
        padding: 20,
        gap: 20,
      }}
    >
      <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
        <Side label="Eaten" value={fmt(total.kcal)} />
        <View
          accessible
          accessibilityLabel={`${fmt(Math.abs(remaining))} kcal ${over ? "over" : "remaining"}`}
          style={{
            width: size,
            height: size * 0.86,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Gauge
            value={total.kcal / Math.max(1, budget)}
            size={size}
            stroke={12}
            color={over ? c.danger : c.primary}
          />
          <CountUp
            value={Math.abs(remaining)}
            bold
            size={36}
            style={{ letterSpacing: -1.2, marginTop: 6 }}
          />
          <T muted size={13}>
            {over ? "Over" : "Remaining"}
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            burned === null
              ? `Connect ${healthName} to see calories burned`
              : `${burned} kcal burned`
          }
          disabled={burned !== null}
          onPress={() => router.push("/health")}
        >
          <Side
            label="Burned"
            value={burned === null ? (isToday ? "Connect" : "0") : fmt(burned)}
          />
        </Pressable>
      </Row>
      <Row style={{ gap: 14 }}>
        {macros.map((m) => (
          <View
            key={m.key}
            accessible
            accessibilityLabel={`${m.label}: ${Math.round(m.eaten)} of ${m.goal} grams`}
            style={{ flex: 1, minWidth: 0, gap: 7 }}
          >
            <T bold size={13} style={{ textAlign: "center" }}>
              {m.label}
            </T>
            <Bar
              value={m.eaten / Math.max(1, m.goal)}
              color={m.eaten > m.goal ? c.danger : macroColors[m.key]}
            />
            <T muted size={12} original style={{ textAlign: "center" }}>
              {fmt(m.eaten)} / {fmt(m.goal)} g
            </T>
          </View>
        ))}
      </Row>
    </View>
  );
}
function Side({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: "center", gap: 1, minWidth: 64 }}>
      <T bold size={19} original>
        {value}
      </T>
      <T muted size={12}>
        {label}
      </T>
    </View>
  );
}

/** One card per meal: logged against the meal's share of the goal, food names and a + button. */
export function MealList({ day }: { day: string }) {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goal = useCook((s) => s.goals.kcal);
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
        const target = mealGoal(goal, meal);
        return (
          <Pressable
            key={meal}
            accessibilityRole="button"
            accessibilityLabel={`${meal}: ${fmt(m.kcal)} of ${fmt(target)} kcal. Add food`}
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
              <View style={{ flex: 1, gap: 2 }}>
                <Row style={{ gap: 6 }}>
                  <T bold size={17}>
                    {meal}
                  </T>
                  <T muted size={13} original>
                    {fmt(m.kcal)} / {fmt(target)} kcal
                  </T>
                </Row>
                <T muted size={14} numberOfLines={1} original>
                  {m.items.length
                    ? m.items.map((i) => i.name).join(", ")
                    : `Recommended ${fmt(target)} kcal`}
                </T>
              </View>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Plus size={20} color={c.onPrimary} strokeWidth={2.4} />
              </View>
            </Row>
          </Pressable>
        );
      })}
    </View>
  );
}
