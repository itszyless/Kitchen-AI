import { useState } from "react";
import { router } from "expo-router";
import { View, Pressable } from "react-native";
import { ChevronRight, Gem, Target } from "lucide-react-native";
import { Screen, T, Row, SectionHeader } from "@/components/ui";
import { Streak } from "@/components/streak";
import { DiamondCount, DIAMOND } from "@/components/Diamonds";
import { DiarySummary, MealList } from "@/components/diary";
import { GoalEditor } from "@/components/GoalEditor";
import { WeekStrip, useToday } from "@/components/WeekStrip";
import { dayKey } from "@/domain/activity";
import { chestState, chests } from "@/domain/rewards";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

/** Calorie tracking, separate from cooking: day summary, meals and goals. */
export default function Diary() {
  const c = useTheme();
  const now = useToday();
  const today = dayKey(now);
  const [selected, setSelected] = useState(today);
  const [editGoal, setEditGoal] = useState(false);
  const day = selected > today ? today : selected;
  const goals = useCook((s) => s.goals);
  const claims = useCook((s) => s.chestClaims);
  const diary = useCook((s) => s.diary);
  const cooked = useCook((s) => s.cookedDays);
  const ready = chests.filter(
    (chest) => chestState(chest.id, claims, diary, cooked, now) === "claimable",
  );
  return (
    <Screen style={{ gap: 20 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold size={27}>
          {day === today ? "Today" : "Diary"}
        </T>
        <Row style={{ gap: 6 }}>
          <DiamondCount />
          <Streak />
        </Row>
      </Row>
      <WeekStrip now={now} selected={day} onSelect={setSelected} />
      <DiarySummary day={day} />
      {ready.length ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/diamonds")}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            padding: 14,
            borderRadius: 20,
            backgroundColor: DIAMOND + "1F",
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Gem size={24} color={DIAMOND} strokeWidth={2.2} />
          <View style={{ flex: 1 }}>
            <T bold size={15}>
              {ready.length === 1
                ? ready[0].title + " is ready"
                : ready.length + " chests are ready"}
            </T>
            <T muted size={13}>
              Claim your diamonds
            </T>
          </View>
          <ChevronRight size={20} color={c.muted} />
        </Pressable>
      ) : null}
      <SectionHeader
        title="Nutrition"
        action="Log food"
        onPress={() => router.push({ pathname: "/log", params: { day } })}
      />
      <MealList day={day} />
      <View
        style={{
          borderRadius: 22,
          borderWidth: 1.5,
          borderColor: c.border,
          padding: 16,
          gap: 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: editGoal }}
          onPress={() => setEditGoal((v) => !v)}
        >
          <Row style={{ gap: 12 }}>
            <Target size={22} color={c.text} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <T bold size={16}>
                Daily goal
              </T>
              <T muted size={13} original>
                {goals.kcal.toLocaleString("en-US")} kcal · {goals.protein} g
                protein
              </T>
            </View>
            <T bold size={14} style={{ color: c.primary }}>
              {editGoal ? "Done" : "Edit"}
            </T>
          </Row>
        </Pressable>
        {editGoal ? <GoalEditor /> : null}
      </View>
    </Screen>
  );
}
