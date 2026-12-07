import { Brand } from "@/components/Brand";
import { Streak } from "@/components/streak";
import { AppIcon } from "@/components/app-icon";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View, ScrollView, Pressable, AppState } from "react-native";
import { ChevronRight, Bookmark, Carrot, CookingPot } from "lucide-react-native";
import { Screen, T, Row, Empty, SectionHeader } from "@/components/ui";
import { RecipeCard } from "@/components/RecipeCard";
import { Ring, StatCard, metricTints } from "@/components/metrics";
import { recipes } from "@/data/catalog";
import { eligible, match } from "@/domain/matching";
import { cookingWeek, dayKey } from "@/domain/activity";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
function useToday() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => sub.remove();
  }, []);
  return now;
}
function WeekStrip({ now }: { now: Date }) {
  const c = useTheme();
  const days = useCook((s) => s.cookedDays);
  const today = dayKey(now);
  return (
    <Row style={{ justifyContent: "space-between", gap: 4 }}>
      {cookingWeek(days, now).map((day) => {
        const isToday = day.key === today;
        return (
          <View
            key={day.key}
            accessibilityLabel={`${day.label}: ${day.done ? "cooked" : "not cooked"}`}
            style={{
              alignItems: "center",
              gap: 6,
              flex: 1,
              paddingVertical: 8,
              borderRadius: 16,
              backgroundColor: isToday ? c.surface : "transparent",
            }}
          >
            <T
              size={12}
              style={{
                color: isToday ? c.text : c.muted,
                fontWeight: isToday ? "700" : "500",
              }}
            >
              {day.label}
            </T>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: day.done ? c.primary : "transparent",
                borderWidth: day.done ? 0 : 1.5,
                borderColor: isToday ? c.text : c.border,
                borderStyle: day.done || isToday ? "solid" : "dashed",
              }}
            >
              <T
                bold
                size={13}
                original
                style={{ color: day.done ? c.onPrimary : c.text }}
              >
                {String(Number(day.key.slice(8)))}
              </T>
            </View>
          </View>
        );
      })}
    </Row>
  );
}
export default function Home() {
  const c = useTheme();
  const now = useToday();
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const saved = useCook((s) => s.saved);
  const completed = useCook((s) => s.completed);
  const cookedDays = useCook((s) => s.cookedDays);
  const week = cookingWeek(cookedDays, now);
  const cookedThisWeek = week.filter((d) => d.done).length;
  const ranked = recipes
    .filter((r) => eligible(r, p))
    .map((r) => ({ recipe: r, ...match(r, pantry) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(a.recipe.minutes > p.minutes) -
          Number(b.recipe.minutes > p.minutes),
    );
  const hero = ranked[0];
  return (
    <Screen style={{ gap: 22 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Brand width={132} />
        <Streak />
      </Row>
      <WeekStrip now={now} />
      <View
        style={{
          borderRadius: 28,
          borderWidth: 1.5,
          borderColor: c.border,
          padding: 20,
          flexDirection: "row",
          alignItems: "center",
          gap: 16,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <T bold size={44} original style={{ letterSpacing: -1.5 }}>
            {`${cookedThisWeek}/7`}
          </T>
          <T muted size={15}>
            Days cooked this week
          </T>
        </View>
        <Ring value={cookedThisWeek / 7} size={92} stroke={9}>
          <CookingPot size={26} color={c.text} strokeWidth={1.9} />
        </Ring>
      </View>
      <Row style={{ gap: 10 }}>
        <StatCard
          value={pantry.length}
          label="In pantry"
          icon={Carrot}
          tint={metricTints.pantry}
        />
        <StatCard
          value={saved.length}
          label="Saved"
          icon={Bookmark}
          tint={metricTints.saved}
        />
        <StatCard
          value={completed}
          label="Cooked"
          icon={CookingPot}
          tint={metricTints.cooked}
        />
      </Row>
      <SectionHeader title="Tonight’s pick" />
      {hero ? (
        <RecipeCard
          recipe={hero.recipe}
          score={pantry.length ? hero.score : undefined}
        />
      ) : (
        <Empty
          title="Let’s find another idea"
          body="No recipes fit your preferences. Allergy exclusions stay in place."
        />
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(pantry.length ? "/pantry" : "/scan")}
        style={({ pressed }) => ({
          padding: 16,
          borderRadius: 22,
          backgroundColor: c.surface,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Row style={{ gap: 14 }}>
          <View
            style={{
              width: 48,
              height: 48,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.bg,
              borderRadius: 24,
            }}
          >
            <AppIcon name="pantry" size={24} color={c.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T bold size={17}>
              Cook with what you have
            </T>
            <T muted size={14}>
              {pantry.length
                ? pantry.length + " ingredients ready for a good meal"
                : "Your next meal could be in your fridge"}
            </T>
          </View>
          <ChevronRight size={20} color={c.muted} />
        </Row>
      </Pressable>
      {ranked.length > 1 ? (
        <>
          <SectionHeader
            title="Quick tonight"
            action="See all"
            onPress={() => router.push("/discover")}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
          >
            {ranked.slice(1).map((r) => (
              <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />
            ))}
          </ScrollView>
        </>
      ) : null}
    </Screen>
  );
}
