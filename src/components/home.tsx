import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import {
  Camera,
  Check,
  ChevronRight,
  Flame,
  Gem,
  Lock,
  LucideIcon,
  Search,
  Shield,
  Sparkles,
} from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";
import { tokens } from "@/theme/tokens";
import { useCook } from "@/state/store";
import { dayKey, cookingStreak } from "@/domain/activity";
import {
  dayTotals,
  macroGoals,
  mealGoal,
  mealTotals,
  Meal,
} from "@/domain/diary";
import { activeDays, chestState, chests } from "@/domain/rewards";
import { activeEnergyToday } from "@/services/health";
import { AnimatedRing, CountUp } from "./metrics";
import { Bar, macroColors, mealIcons } from "./diary";
import { DIAMOND } from "./Diamonds";
import { WeekStrip } from "./WeekStrip";
import { AppIcon } from "./app-icon";
import { Card, IconTile, Row, T } from "./ui";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
/** Short checklist wording for the daily chests. */
const goalLabel: Record<string, string> = {
  daily: "Open Kitchen AI",
  morning: "Log a meal before noon",
  evening: "Log a meal after 6 pm",
  weekend: "Log or cook this weekend",
};
export const STREAK = "#FF6A2B";

/** Today at a glance: calories left on a ring, macros next to it. Opens the diary. */
export function TodayCard() {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goals = macroGoals(useCook((s) => s.goals));
  const today = dayKey();
  const total = dayTotals(diary, today);
  const [burned, setBurned] = useState(0);
  useEffect(() => {
    let active = true;
    void activeEnergyToday().then((v) => {
      if (active && v) setBurned(v);
    });
    return () => {
      active = false;
    };
  }, []);
  const budget = goals.kcal + burned;
  const left = budget - total.kcal;
  const over = left < 0;
  const macros = [
    {
      key: "protein",
      label: "Protein",
      eaten: total.protein,
      goal: goals.protein,
    },
    { key: "carbs", label: "Carbs", eaten: total.carbs, goal: goals.carbs },
    { key: "fat", label: "Fat", eaten: total.fat, goal: goals.fat },
  ] as const;
  return (
    <Card
      onPress={() => router.push("/diary")}
      label={`${fmt(Math.abs(left))} kcal ${over ? "over" : "left"} today. Open diary`}
      padding={20}
      style={{ gap: 18 }}
    >
      <Row style={{ gap: 20 }}>
        <AnimatedRing
          value={total.kcal / Math.max(1, budget)}
          size={132}
          stroke={13}
          color={over ? c.danger : c.primary}
        >
          <CountUp
            value={Math.abs(left)}
            size={30}
            style={{ fontWeight: "800", letterSpacing: -1 }}
          />
          <T muted size={12} style={{ fontWeight: "600", marginTop: -2 }}>
            {over ? "kcal over" : "kcal left"}
          </T>
        </AnimatedRing>
        <View style={{ flex: 1, gap: 12 }}>
          {macros.map((m) => (
            <View key={m.key} style={{ gap: 5 }}>
              <Row style={{ justifyContent: "space-between", gap: 6 }}>
                <T size={13} style={{ fontWeight: "700" }}>
                  {m.label}
                </T>
                <T muted size={12} original>
                  {fmt(m.eaten)}/{fmt(m.goal)} g
                </T>
              </Row>
              <Bar
                value={m.eaten / Math.max(1, m.goal)}
                color={m.eaten > m.goal * 1.1 ? c.danger : macroColors[m.key]}
              />
            </View>
          ))}
        </View>
      </Row>
      <View style={{ height: 1, backgroundColor: c.border }} />
      <Row style={{ justifyContent: "space-between" }}>
        <Mini label="Eaten" value={fmt(total.kcal)} />
        <Mini label="Goal" value={fmt(goals.kcal)} />
        <Mini label="Burned" value={burned ? fmt(burned) : "–"} />
        <Row style={{ gap: 2 }}>
          <T size={13} style={{ fontWeight: "600", color: c.muted }}>
            Diary
          </T>
          <ChevronRight size={16} color={c.muted} />
        </Row>
      </Row>
    </Card>
  );
}
function Mini({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 0 }}>
      <T size={16} style={{ fontWeight: "700" }} original>
        {value}
      </T>
      <T muted size={12}>
        {label}
      </T>
    </View>
  );
}

/** The streak and this week, with a nudge that matches today's state. */
export function StreakCard() {
  const cooked = useCook((s) => s.cookedDays);
  const diary = useCook((s) => s.diary);
  const shieldDays = useCook((s) => s.shieldDays);
  const shields = useCook((s) => s.shields);
  const now = new Date();
  const days = activeDays(cooked, diary, shieldDays);
  const streak = cookingStreak(days, now);
  const [selected, setSelected] = useState(dayKey(now));
  return (
    <Card padding={16} style={{ gap: 14 }}>
      <Row style={{ gap: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: streak.active ? STREAK : STREAK + "1F",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Flame
            size={22}
            color={streak.active ? "#FFFFFF" : STREAK}
            fill={streak.active ? "#FFFFFF" : "none"}
            strokeWidth={2.2}
          />
        </View>
        <View style={{ flex: 1 }}>
          <T size={17} style={{ fontWeight: "700" }} original>
            {streak.count === 1 ? "1 day streak" : `${streak.count} day streak`}
          </T>
          <T muted size={13}>
            {streak.active
              ? "Today counts. See you tomorrow."
              : streak.count
                ? "Log a meal or cook today to keep it going."
                : "Log a meal or cook to start a streak."}
          </T>
        </View>
        {shields ? (
          <Row style={{ gap: 4 }}>
            <Shield size={16} color={DIAMOND} strokeWidth={2.2} />
            <T size={13} style={{ fontWeight: "700", color: DIAMOND }} original>
              {String(shields)}
            </T>
          </Row>
        ) : null}
      </Row>
      <WeekStrip
        now={now}
        selected={selected}
        onSelect={(day) => {
          setSelected(day);
          router.push("/diary");
        }}
      />
    </Card>
  );
}

/** What to eat next: the coming meal, its calorie target and quick ways to log it. */
export function NextMeal({ meal }: { meal: Meal }) {
  const diary = useCook((s) => s.diary);
  const goal = useCook((s) => s.goals.kcal);
  const today = dayKey();
  const logged = mealTotals(diary, today, meal);
  const target = mealGoal(goal, meal);
  const Icon = mealIcons[meal];
  const done = logged.kcal > 0;
  return (
    <Card padding={18} style={{ gap: 16 }}>
      <Row style={{ gap: 14 }}>
        <IconTile icon={Icon} size={48} />
        <View style={{ flex: 1, gap: 1 }}>
          <T muted size={13} style={{ fontWeight: "600" }}>
            {done ? "Logged" : "Up next"}
          </T>
          <T size={20} style={{ fontWeight: "800", letterSpacing: -0.4 }}>
            {meal}
          </T>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <T size={17} style={{ fontWeight: "700" }} original>
            {done ? fmt(logged.kcal) : "~" + fmt(target)}
          </T>
          <T muted size={12}>
            kcal
          </T>
        </View>
      </Row>
      {done ? (
        <T muted size={14} numberOfLines={2} original>
          {logged.items.map((i) => i.name).join(", ")}
        </T>
      ) : null}
      <Row style={{ gap: 10 }}>
        <Action
          icon={Camera}
          label="Scan meal"
          primary
          onPress={() => router.push("/capture")}
        />
        <Action
          icon={Search}
          label="Log food"
          onPress={() =>
            router.push({ pathname: "/log", params: { meal, day: today } })
          }
        />
      </Row>
    </Card>
  );
}
function Action({
  icon: Icon,
  label,
  onPress,
  primary = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        borderRadius: 999,
        backgroundColor: primary ? c.primary : c.fill,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Icon
        size={18}
        color={primary ? c.onPrimary : c.text}
        strokeWidth={2.2}
      />
      <T
        size={15}
        style={{ fontWeight: "700", color: primary ? c.onPrimary : c.text }}
      >
        {label}
      </T>
    </Pressable>
  );
}

/** Daily chests as a checklist: small goals that pay out diamonds. */
export function DailyGoals() {
  const c = useTheme();
  const claims = useCook((s) => s.chestClaims);
  const diary = useCook((s) => s.diary);
  const cooked = useCook((s) => s.cookedDays);
  const claim = useCook((s) => s.claimChest);
  const now = new Date();
  const weekend = now.getDay() === 0 || now.getDay() === 6;
  const list = chests.filter((ch) => ch.id !== "weekend" || weekend);
  const states = list.map((ch) => ({
    chest: ch,
    state: chestState(ch.id, claims, diary, cooked, now),
  }));
  const claimed = states.filter((s) => s.state === "claimed").length;
  return (
    <Card padding={0} style={{ gap: 0, overflow: "hidden" }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/diamonds")}
        style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 10 }}
      >
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <T size={17} style={{ fontWeight: "700" }}>
              Today’s goals
            </T>
            <T muted size={13} original>
              {`${claimed} of ${list.length} done`}
            </T>
          </View>
          <Row style={{ gap: 4 }}>
            <View style={{ flexDirection: "row", gap: 4 }}>
              {list.map((ch, i) => (
                <View
                  key={ch.id}
                  style={{
                    width: 18,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i < claimed ? DIAMOND : c.soft,
                  }}
                />
              ))}
            </View>
            <ChevronRight size={16} color={c.muted} />
          </Row>
        </Row>
      </Pressable>
      {states.map(({ chest, state }) => (
        <Row
          key={chest.id}
          style={{
            gap: 12,
            paddingHorizontal: 18,
            paddingVertical: 11,
            borderTopWidth: 1,
            borderColor: c.border,
          }}
        >
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: state === "claimed" ? c.success : "transparent",
              borderWidth: state === "claimed" ? 0 : 1.5,
              borderColor: state === "claimable" ? DIAMOND : c.border,
            }}
          >
            {state === "claimed" ? (
              <Check size={15} color="#FFFFFF" strokeWidth={3} />
            ) : state === "locked" ? (
              <Lock size={12} color={c.muted} strokeWidth={2.4} />
            ) : null}
          </View>
          <View style={{ flex: 1 }}>
            <T
              size={15}
              style={{
                fontWeight: "600",
                color: state === "claimed" ? c.muted : c.text,
                textDecorationLine:
                  state === "claimed" ? "line-through" : "none",
              }}
            >
              {goalLabel[chest.id] ?? chest.task}
            </T>
          </View>
          {state === "claimable" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Claim ${chest.reward} diamonds`}
              onPress={() => {
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                ).catch(() => {});
                claim(chest.id);
              }}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor: DIAMOND,
                borderRadius: 999,
                paddingHorizontal: 12,
                minHeight: 32,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              <Gem size={14} color="#FFFFFF" strokeWidth={2.4} />
              <T
                size={13}
                style={{ fontWeight: "800", color: "#FFFFFF" }}
                original
              >
                {"+" + chest.reward}
              </T>
            </Pressable>
          ) : (
            <Row style={{ gap: 3, opacity: state === "claimed" ? 0.5 : 1 }}>
              <Gem size={13} color={DIAMOND} strokeWidth={2.2} />
              <T
                size={13}
                style={{ fontWeight: "700", color: DIAMOND }}
                original
              >
                {String(chest.reward)}
              </T>
            </Row>
          )}
        </Row>
      ))}
    </Card>
  );
}

/** Two square shortcuts: cook from the pantry, ask the AI chef. */
export function CookTiles() {
  const c = useTheme();
  const pantry = useCook((s) => s.pantry);
  return (
    <Row style={{ gap: 12, alignItems: "stretch" }}>
      <Card
        onPress={() =>
          pantry.length
            ? router.push({
                pathname: "/discover",
                params: { filter: "pantry" },
              })
            : router.push({ pathname: "/capture", params: { mode: "fridge" } })
        }
        style={{ flex: 1, gap: 22 }}
        label="Cook with what you have"
      >
        <IconTile icon={pantryIcon} tint="#1F9D55" />
        <View style={{ gap: 2 }}>
          <T size={16} style={{ fontWeight: "700" }}>
            From your pantry
          </T>
          <T muted size={13}>
            {pantry.length
              ? `${pantry.length} ingredients at home`
              : "Scan your fridge first"}
          </T>
        </View>
      </Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask the AI chef"
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          router.push("/create");
        }}
        style={({ pressed }) => ({
          flex: 1,
          gap: 22,
          padding: 18,
          borderRadius: tokens.radius.lg,
          backgroundColor: c.primary,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        })}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: c.dark
              ? "rgba(0,0,0,0.08)"
              : "rgba(255,255,255,0.14)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Sparkles size={21} color={c.onPrimary} strokeWidth={2} />
        </View>
        <View style={{ gap: 2 }}>
          <T size={16} style={{ fontWeight: "700", color: c.onPrimary }}>
            AI chef
          </T>
          <T size={13} style={{ color: c.onPrimary, opacity: 0.72 }}>
            A new recipe, made for you
          </T>
        </View>
      </Pressable>
    </Row>
  );
}
const pantryIcon = ((props: { size?: number; color?: string }) => (
  <AppIcon name="pantry" size={props.size ?? 22} color={props.color} />
)) as unknown as LucideIcon;
