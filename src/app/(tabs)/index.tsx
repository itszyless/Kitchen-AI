import { Brand } from "@/components/Brand";
import { Streak } from "@/components/streak";
import { DiamondCount } from "@/components/Diamonds";
import { AppIcon } from "@/components/app-icon";
import { router } from "expo-router";
import { View, ScrollView, Pressable } from "react-native";
import { ChevronRight, Sparkles } from "lucide-react-native";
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
import { Bar } from "@/components/diary";

/** Home starts with cooking. Tracking lives in the Diary tab; a slim card links there. */
export default function Home() {
  const c = useTheme();
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const diary = useCook((s) => s.diary);
  const aiRecipes = useAIRecipes((s) => s.recipes);
  const reduce = useReducedMotion();
  const enter = (n: number) => (reduce ? undefined : FadeInDown.delay(60 * n).springify().damping(20));
  const goals = macroGoals(useCook((s) => s.goals));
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
  return (
    <Screen style={{ gap: 22 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Brand width={132} />
        <Row style={{ gap: 6 }}>
          <DiamondCount />
          <Streak />
        </Row>
      </Row>
      <View style={{ gap: 2 }}>
        <T muted size={15}>
          {greeting}
        </T>
        <T bold size={28} style={{ letterSpacing: -0.6 }}>
          What are we cooking?
        </T>
      </View>
      <SectionHeader title="Tonight’s pick" />
      {hero ? (
        <Animated.View entering={enter(1)}>
          <RecipeCard
            recipe={hero.recipe}
            score={pantry.length ? hero.score : undefined}
          />
        </Animated.View>
      ) : (
        <Empty
          title="Let’s find another idea"
          body="No recipes fit your preferences. Allergy exclusions stay in place."
        />
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          pantry.length
            ? router.push("/pantry")
            : router.push({ pathname: "/capture", params: { mode: "fridge" } })
        }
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
                : "Scan your fridge and get ideas"}
            </T>
          </View>
          <ChevronRight size={20} color={c.muted} />
        </Row>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/create")}
        style={({ pressed }) => ({
          padding: 18,
          borderRadius: 24,
          backgroundColor: c.primary,
          gap: 12,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <Row style={{ gap: 12 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: "rgba(255,255,255,0.16)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={22} color={c.onPrimary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T bold size={17} style={{ color: c.onPrimary }}>
              Ask the AI chef
            </T>
            <T size={14} style={{ color: c.onPrimary, opacity: 0.75 }}>
              A new recipe from your pantry, made for you
            </T>
          </View>
          <ChevronRight size={20} color={c.onPrimary} />
        </Row>
      </Pressable>
      {aiRecipes.length ? (
        <Animated.View entering={enter(3)} style={{ gap: 14 }}>
          <SectionHeader title="Your AI recipes" action="New" onPress={() => router.push("/create")} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
          >
            {aiRecipes.slice(0, 10).map((r, n) => (
              <AIRecipeCard key={r.id} recipe={r} index={n} />
            ))}
          </ScrollView>
        </Animated.View>
      ) : null}
      {quick.length ? (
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
            {quick.map((r) => (
              <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />
            ))}
          </ScrollView>
        </>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Diary: ${Math.round(eaten)} of ${goals.kcal} kcal today`}
        onPress={() => router.push("/diary")}
        style={({ pressed }) => ({
          padding: 16,
          borderRadius: 22,
          borderWidth: 1.5,
          borderColor: c.border,
          gap: 10,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Row style={{ justifyContent: "space-between" }}>
          <T bold size={17}>
            Today’s food
          </T>
          <Row style={{ gap: 4 }}>
            <T muted size={14} original>
              {Math.round(eaten).toLocaleString("en-US")} /{" "}
              {goals.kcal.toLocaleString("en-US")} kcal
            </T>
            <ChevronRight size={18} color={c.muted} />
          </Row>
        </Row>
        <Bar
          value={eaten / Math.max(1, goals.kcal)}
          color={eaten > goals.kcal ? c.danger : c.primary}
        />
      </Pressable>
      {community.length ? (
        <>
          <SectionHeader
            title={pantry.length ? "Community picks for you" : "From the community"}
            action="See all"
            onPress={() => router.push("/discover")}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
          >
            {community.map((r) => (
              <LibraryRailCard key={r.id} recipe={r} />
            ))}
          </ScrollView>
        </>
      ) : null}
      {more.length ? (
        <>
          <SectionHeader
            title="More for you"
            action="See all"
            onPress={() => router.push("/discover")}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
          >
            {more.slice(0, 12).map((r) => (
              <RecipeCard key={r.recipe.id} recipe={r.recipe} variant="rail" />
            ))}
          </ScrollView>
        </>
      ) : null}
    </Screen>
  );
}

/** Rough effort for beginners: more steps and ingredients mean more work. */
function effort(r: { steps: unknown[]; ingredients: unknown[] }) {
  return r.steps.length * 2 + r.ingredients.length;
}
