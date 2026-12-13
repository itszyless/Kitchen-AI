import { useState } from "react";
import { router } from "expo-router";
import { View, Pressable } from "react-native";
import { ChevronRight, Gem, Target } from "lucide-react-native";
import { Screen, T, Row, SectionHeader, Card, IconTile } from "@/components/ui";
import { useLanguage } from "@/i18n";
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
  const language = useLanguage((s) => s.language);
  const dateLabel = new Date(day + "T12:00:00").toLocaleDateString(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <Screen
      tab
      title={day === today ? "Today" : "Diary"}
      subtitle={dateLabel}
      right={
        <>
          <DiamondCount />
          <Streak />
        </>
      }
    >
      <WeekStrip now={now} selected={day} onSelect={setSelected} />
      <DiarySummary day={day} />
      {ready.length ? (
        <Card onPress={() => router.push("/diamonds")} padding={14}>
          <Row style={{ gap: 12 }}>
            <IconTile icon={Gem} tint={DIAMOND} />
            <View style={{ flex: 1 }}>
              <T size={15} style={{ fontWeight: "700" }}>
                {ready.length === 1
                  ? ready[0].title + " is ready"
                  : ready.length + " chests are ready"}
              </T>
              <T muted size={13}>
                Claim your diamonds
              </T>
            </View>
            <ChevronRight size={20} color={c.muted} />
          </Row>
        </Card>
      ) : null}
      <View style={{ gap: 12 }}>
        <SectionHeader
          title="Meals"
          action="Log food"
          onPress={() => router.push({ pathname: "/log", params: { day } })}
        />
        <MealList day={day} />
      </View>
      <Card padding={16}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: editGoal }}
          onPress={() => setEditGoal((v) => !v)}
        >
          <Row style={{ gap: 12 }}>
            <IconTile icon={Target} />
            <View style={{ flex: 1 }}>
              <T size={16} style={{ fontWeight: "700" }}>
                Daily goal
              </T>
              <T muted size={13} original>
                {goals.kcal.toLocaleString("en-US")} kcal · {goals.protein} g
                protein
              </T>
            </View>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c.fill,
              }}
            >
              <T size={14} style={{ fontWeight: "700" }}>
                {editGoal ? "Done" : "Edit"}
              </T>
            </View>
          </Row>
        </Pressable>
        {editGoal ? <GoalEditor /> : null}
      </Card>
    </Screen>
  );
}
