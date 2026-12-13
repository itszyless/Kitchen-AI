import { Streak } from "@/components/streak";
import { DiamondCount } from "@/components/Diamonds";
import { AppIcon } from "@/components/app-icon";
import { router } from "expo-router";
import { View, ScrollView, Pressable } from "react-native";
import { useMemo } from "react";
import { recipeLibrary, libraryEligible } from "@/data/recipeLibrary";
import { foodMatches } from "@/domain/foods";
import { LibraryRailCard } from "@/components/recipe/LibraryCard";
import { AIRecipeCard } from "@/components/recipe/AIRecipeCard";
import { useAIRecipes } from "@/state/ai-recipes";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { Screen, T, Row, Empty, SectionHeader } from "@/components/ui";
import { RecipeCard } from "@/components/RecipeCard";
import { recipes } from "@/data/catalog";
import { eligible, match } from "@/domain/matching";
import { dayKey } from "@/domain/activity";
import { dayTotals, macroGoals } from "@/domain/diary";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { Image } from "expo-image";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTranslate, useLanguage } from "@/i18n";
import { mealForTime, mealGoal, meals } from "@/domain/diary";
import { TodayCard, NextMeal, StreakCard, DailyGoals, CookTiles } from "@/components/home";

/** Home starts with cooking. Tracking lives in the Diary tab; a slim card links there. */
export default function Home() {
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const diary = useCook((s) => s.diary);
  const aiRecipes = useAIRecipes((s) => s.recipes);
  const reduce = useReducedMotion();
  const enter = (n: number) => (reduce ? undefined : FadeInDown.delay(60 * n).springify().damping(20));
  const goalsRaw = useCook((s) => s.goals);
  const goals = macroGoals(goalsRaw);
  const t = useTranslate();
  const language = useLanguage((s) => s.language);
  const eaten = dayTotals(diary, dayKey()).kcal;
  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const ranked = recipes
    .filter((r) => eligible(r, p))
    .map((r) => ({ recipe: r, ...match(r, pantry) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(a.recipe.minutes > p.minutes) -
          Number(b.recipe.minutes > p.minutes) ||
        (p.skill === "Getting started"
          ? effort(a.recipe) - effort(b.recipe)
          : 0),
    );
  const hero = ranked[0];
  const quick = ranked
    .slice(1)
    .filter((r) => r.recipe.minutes <= Math.max(p.minutes, 20));
  const more = ranked.slice(1).filter((r) => !quick.includes(r));
  const today = dayKey();
  const community = useMemo(() => {
    const names = pantry.map((i) => i.name);
    // Pantry matches first, then a selection that changes every day.
    const seed = [...today].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);
    return recipeLibrary
      .filter((r) => libraryEligible(r, p))
      .map((r, n) => ({
        r,
        have: names.length ? r.foods.filter((f) => names.some((x) => foodMatches(x, f))).length / Math.max(1, r.foods.length) : 0,
        shuffle: ((n + 1) * 2654435761 + seed) % 1000,
      }))
      .sort((a, b) => b.have - a.have || a.shuffle - b.shuffle)
      .slice(0, 12)
      .map((x) => x.r);
  }, [pantry, p, today]);
  // The meal that comes next: the current one, or the next one not logged yet.
  const now = mealForTime();
  const order = meals.slice(meals.indexOf(now));
  const meal =
    order.find((m) => !diary.some((e) => e.day === today && e.meal === m)) ?? now;
  const target = mealGoal(goalsRaw.kcal, meal);
  const left = Math.max(0, goals.kcal - eaten);
  const budget = Math.max(250, Math.min(target * 1.15, left || target));
  const fits = ranked
    .filter((r) => r.recipe.calories > 0 && r.recipe.calories <= budget)
    .slice(0, 10);
  const date = new Date().toLocaleDateString(language || undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const rail = (children: React.ReactNode) => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
    >
      {children}
    </ScrollView>
  );
  return (
    <Screen tab>
      <View style={{ gap: 14 }}>
        <Row style={{ gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profile"
            onPress={() => router.push("/profile")}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, marginRight: "auto" })}
          >
            <HeaderAvatar />
          </Pressable>
          <DiamondCount />
          <Streak />
        </Row>
        <View>
          <T muted size={14} style={{ fontWeight: "600" }} original>
            {date}
          </T>
          <T size={32} style={{ fontWeight: "800", letterSpacing: -1 }}>
            {greeting}
          </T>
        </View>
      </View>
      <Animated.View entering={enter(0)}>
        <TodayCard />
      </Animated.View>
      <Animated.View entering={enter(1)}>
        <NextMeal meal={meal} />
      </Animated.View>
      {fits.length ? (
        <Animated.View entering={enter(2)} style={{ gap: 14 }}>
          <SectionHeader
            title={`Fits your ${meal.toLowerCase()}`}
            action="See all"
            onPress={() => router.push("/discover")}
          />
          <T muted size={14} style={{ marginTop: -6 }} original>
            {t(`Under ${Math.round(budget / 10) * 10} kcal`) + " · " + t("matched to your pantry")}
          </T>
          {rail(
            fits.map((r) => (
              <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />
            )),
          )}
        </Animated.View>
      ) : null}
      <Animated.View entering={enter(3)}>
        <StreakCard />
      </Animated.View>
      <Animated.View entering={enter(4)}>
        <DailyGoals />
      </Animated.View>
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
      <CookTiles />
      {aiRecipes.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader title="Your AI recipes" action="New" onPress={() => router.push("/create")} />
          {rail(aiRecipes.slice(0, 10).map((r, n) => <AIRecipeCard key={r.id} recipe={r} index={n} />))}
        </View>
      ) : null}
      {quick.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader title="Quick tonight" action="See all" onPress={() => router.push("/discover")} />
          {rail(quick.map((r) => <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />))}
        </View>
      ) : null}
      {community.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader
            title={pantry.length ? "Community picks for you" : "From the community"}
            action="See all"
            onPress={() => router.push("/discover")}
          />
          {rail(community.map((r) => <LibraryRailCard key={r.id} recipe={r} />))}
        </View>
      ) : null}
      {more.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader title="More for you" action="See all" onPress={() => router.push("/discover")} />
          {rail(more.slice(0, 12).map((r) => <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />))}
        </View>
      ) : null}
    </Screen>
  );
}

/** Small profile photo for the Home header; a person icon without one. */
function HeaderAvatar() {
  const c = useTheme();
  const local = useCook((s) => s.preferences.avatar);
  const { session } = useAuth();
  const remote = session?.user.user_metadata?.avatar_url;
  const uri = local || (typeof remote === "string" && remote.startsWith("https://") ? remote : undefined);
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        overflow: "hidden",
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {uri ? (
        <Image source={uri} style={{ width: 44, height: 44 }} contentFit="cover" />
      ) : (
        <AppIcon name="profile" size={22} color={c.text} />
      )}
    </View>
  );
}

/** Rough effort for beginners: more steps and ingredients mean more work. */
function effort(r: { steps: unknown[]; ingredients: unknown[] }) {
  return r.steps.length * 2 + r.ingredients.length;
}
