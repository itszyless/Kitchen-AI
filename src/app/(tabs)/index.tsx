import { useMemo } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import Animated, {
  FadeInDown,
  useReducedMotion,
} from "react-native-reanimated";
import {
  ChevronRight,
  Refrigerator,
  Sparkles,
  type LucideIcon,
} from "lucide-react-native";
import { Brand } from "@/components/Brand";
import { Streak } from "@/components/streak";
import { DiamondCount } from "@/components/Diamonds";
import { Bar, macroColors } from "@/components/diary";
import { AnimatedRing, CountUp } from "@/components/metrics";
import { RecipeCard } from "@/components/RecipeCard";
import { FoodCard } from "@/components/recipe/FoodCard";
import { Rail } from "@/components/recipe/Rail";
import { Skeleton } from "@/components/Skeleton";
import {
  Card,
  Empty,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  T,
  Tap,
} from "@/components/ui";
import { recipes } from "@/data/catalog";
import { dayKey } from "@/domain/activity";
import { dayTotals, macroGoals } from "@/domain/diary";
import { eligible, match } from "@/domain/matching";
import type { PantryItem, Preferences } from "@/domain/types";
import type { LibraryRecipe } from "@/domain/library";
import {
  catalogMeta,
  libraryMeta,
  openAI,
  openCatalog,
  openLibrary,
} from "@/lib/recipe-meta";
import { useAIRecipes } from "@/state/ai-recipes";
import { eligibleLibrary, libraryCoverage, useLibrary } from "@/state/library";
import { useCook } from "@/state/store";
import { tokens } from "@/theme/tokens";
import { useLayout } from "@/theme/useLayout";
import { useTheme } from "@/theme/useTheme";

const RAIL_CARD = 184;

/** Home starts with cooking. Tracking lives in the Diary tab; one card links there. */
export default function Home() {
  const { wide, desktop } = useLayout();
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const aiRecipes = useAIRecipes((s) => s.recipes);
  const { recipes: libraryRecipes, failed } = useLibrary();
  const reduce = useReducedMotion();
  const enter = (n: number) =>
    reduce
      ? undefined
      : FadeInDown.delay(50 * n)
          .duration(380)
          .springify()
          .damping(22);
  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = dayKey();
  const ranked = useMemo(() => rankCatalog(p, pantry), [p, pantry]);
  const community = useMemo(
    () =>
      libraryRecipes ? pickCommunity(libraryRecipes, p, pantry, today) : null,
    [libraryRecipes, p, pantry, today],
  );
  const hero = ranked[0];
  const quick = ranked
    .slice(1)
    .filter((r) => r.recipe.minutes <= Math.max(p.minutes, 20));
  const more = ranked.slice(1).filter((r) => !quick.includes(r));
  const pick = hero ? (
    <RecipeCard
      recipe={hero.recipe}
      score={pantry.length ? hero.score : undefined}
      height={wide ? 448 : 380}
    />
  ) : (
    <Card>
      <Empty
        title="Let’s find another idea"
        body="No recipes fit your preferences. Allergy exclusions stay in place."
      />
    </Card>
  );
  const actions = (
    <>
      <ActionTile
        icon={Refrigerator}
        title="Cook with what you have"
        body={
          pantry.length
            ? pantry.length === 1
              ? "1 ingredient ready"
              : `${pantry.length} ingredients ready`
            : "Scan your fridge and get ideas"
        }
        onPress={() =>
          pantry.length
            ? router.push({ pathname: "/discover", params: { pantry: "1" } })
            : router.push({ pathname: "/capture", params: { mode: "fridge" } })
        }
      />
      <ActionTile
        dark
        icon={Sparkles}
        title="Ask the AI chef"
        body="A new recipe from your pantry, made for you"
        onPress={() => router.push("/create")}
      />
    </>
  );
  return (
    <Screen width="wide" style={{ gap: 26 }}>
      {desktop ? null : (
        <Row style={{ justifyContent: "space-between" }}>
          <Brand width={132} />
          <Row style={{ gap: 6 }}>
            <DiamondCount />
            <Streak />
          </Row>
        </Row>
      )}
      <View style={{ gap: 2, marginBottom: -6 }}>
        <T muted size={15}>
          {greeting}
        </T>
        <T bold size={desktop ? 36 : 30} accessibilityRole="header">
          What are we cooking?
        </T>
      </View>
      {wide ? (
        <Row style={{ alignItems: "stretch", gap: 20 }}>
          <Animated.View entering={enter(0)} style={{ flex: 1.65 }}>
            {pick}
          </Animated.View>
          <Animated.View entering={enter(1)} style={{ flex: 1, gap: 14 }}>
            <TodayCard />
            <Row style={{ flex: 1, gap: 14, alignItems: "stretch" }}>
              {actions}
            </Row>
          </Animated.View>
        </Row>
      ) : (
        <>
          <Animated.View entering={enter(0)}>{pick}</Animated.View>
          <Animated.View entering={enter(1)} style={{ gap: 14 }}>
            <Row style={{ gap: 14, alignItems: "stretch" }}>{actions}</Row>
            <TodayCard />
          </Animated.View>
        </>
      )}
      {aiRecipes.length ? (
        <View style={{ gap: 14 }}>
          <SectionHeader
            title="Your AI recipes"
            action="New"
            onPress={() => router.push("/create")}
          />
          <Rail>
            {aiRecipes.slice(0, 10).map((r) => (
              <FoodCard
                key={r.id}
                ai
                original
                saveable={false}
                id={r.id}
                title={r.title}
                meta={[
                  r.minutes + " min",
                  r.nutrition ? r.nutrition.kcal + " kcal" : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
                width={RAIL_CARD}
                onOpen={openAI}
              />
            ))}
          </Rail>
        </View>
      ) : null}
      {quick.length ? (
        <CatalogRail title="Quick tonight" items={quick} />
      ) : null}
      {community?.length || (!community && !failed) ? (
        <View style={{ gap: 14 }}>
          <SectionHeader
            title={
              pantry.length ? "Community picks for you" : "From the community"
            }
            action="See all"
            onPress={() => router.push("/discover")}
          />
          <Rail>
            {community
              ? community.map((r) => (
                  <FoodCard
                    key={r.id}
                    original
                    id={r.id}
                    title={r.title}
                    image={r.image}
                    meta={libraryMeta(r)}
                    width={RAIL_CARD}
                    onOpen={openLibrary}
                  />
                ))
              : [0, 1, 2, 3, 4, 5].map((n) => (
                  <Skeleton
                    key={n}
                    width={RAIL_CARD}
                    height={RAIL_CARD * 0.78 + 86}
                    radius={22}
                  />
                ))}
          </Rail>
        </View>
      ) : null}
      {more.length ? (
        <CatalogRail title="More for you" items={more.slice(0, 12)} />
      ) : null}
    </Screen>
  );
}

type Ranked = ReturnType<typeof rankCatalog>;
function CatalogRail({ title, items }: { title: string; items: Ranked }) {
  return (
    <View style={{ gap: 14 }}>
      <SectionHeader
        title={title}
        action="See all"
        onPress={() => router.push("/discover")}
      />
      <Rail>
        {items.map(({ recipe }) => (
          <FoodCard
            key={recipe.id}
            id={recipe.id}
            title={recipe.title}
            image={recipe.image}
            meta={catalogMeta(recipe)}
            width={RAIL_CARD}
            onOpen={openCatalog}
          />
        ))}
      </Rail>
    </View>
  );
}

function ActionTile({
  icon: Icon,
  title,
  body,
  dark = false,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  dark?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const fg = dark ? c.onPrimary : c.text;
  return (
    <Tap
      onPress={onPress}
      containerStyle={{ flex: 1 }}
      style={{
        flex: 1,
        minHeight: 156,
        borderRadius: 24,
        padding: 16,
        gap: 14,
        justifyContent: "space-between",
        backgroundColor: dark ? c.primary : c.surface,
        ...(c.dark ? null : tokens.shadow.card),
      }}
    >
      <IconTile
        icon={Icon}
        color={fg}
        background={
          dark
            ? c.dark
              ? "rgba(0,0,0,0.08)"
              : "rgba(255,255,255,0.16)"
            : c.soft
        }
      />
      <View style={{ gap: 3 }}>
        <T bold size={17} style={{ color: fg, lineHeight: 21 }}>
          {title}
        </T>
        <T
          size={13}
          style={{
            color: dark ? fg : c.muted,
            opacity: dark ? 0.72 : 1,
            lineHeight: 17,
          }}
        >
          {body}
        </T>
      </View>
    </Tap>
  );
}

/** Calories left today with the three macros. Opens the diary. */
function TodayCard() {
  const c = useTheme();
  const diary = useCook((s) => s.diary);
  const goals = macroGoals(useCook((s) => s.goals));
  const total = dayTotals(diary, dayKey());
  const left = goals.kcal - total.kcal;
  return (
    <Tap
      accessibilityLabel={`Diary: ${Math.round(total.kcal)} of ${goals.kcal} kcal today`}
      onPress={() => router.push("/diary")}
      style={{
        borderRadius: 24,
        padding: 18,
        gap: 16,
        backgroundColor: c.surface,
        ...(c.dark ? null : tokens.shadow.card),
      }}
    >
      <Row style={{ gap: 16 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Row style={{ gap: 4 }}>
            <T muted size={14} style={{ fontWeight: "600" }}>
              Today’s food
            </T>
            <ChevronRight size={16} color={c.muted} />
          </Row>
          <CountUp
            value={Math.abs(left)}
            bold
            size={36}
            style={{ letterSpacing: -1.4 }}
          />
          <T muted size={14}>
            {left < 0 ? "Calories over" : "Calories left"}
          </T>
        </View>
        <AnimatedRing
          value={total.kcal / Math.max(1, goals.kcal)}
          size={84}
          stroke={9}
          color={left < 0 ? c.danger : undefined}
        >
          <T bold size={16} original>
            {Math.round((total.kcal / Math.max(1, goals.kcal)) * 100) + "%"}
          </T>
        </AnimatedRing>
      </Row>
      <Row style={{ gap: 14 }}>
        {(
          [
            ["Carbs", total.carbs, goals.carbs, macroColors.carbs],
            ["Protein", total.protein, goals.protein, macroColors.protein],
            ["Fat", total.fat, goals.fat, macroColors.fat],
          ] as const
        ).map(([label, eaten, goal, color]) => (
          <View key={label} style={{ flex: 1, gap: 6, minWidth: 0 }}>
            <Bar value={eaten / Math.max(1, goal)} color={color} />
            <T muted size={12} numberOfLines={1}>
              {label}
            </T>
          </View>
        ))}
      </Row>
    </Tap>
  );
}

function rankCatalog(p: Preferences, pantry: PantryItem[]) {
  return recipes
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
}
/** Rough effort for beginners: more steps and ingredients mean more work. */
const effort = (r: { steps: unknown[]; ingredients: unknown[] }) =>
  r.steps.length * 2 + r.ingredients.length;

/** Pantry matches first, then a selection that changes every day. */
function pickCommunity(
  all: LibraryRecipe[],
  p: Preferences,
  pantry: PantryItem[],
  today: string,
) {
  const coverage = libraryCoverage(all, pantry);
  const seed = [...today].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);
  return eligibleLibrary(all, p)
    .map((r, n) => ({
      r,
      have: (coverage.get(r.id) ?? 0) / Math.max(1, r.foods.length),
      shuffle: ((n + 1) * 2654435761 + seed) % 1000,
    }))
    .sort((a, b) => b.have - a.have || a.shuffle - b.shuffle)
    .slice(0, 12)
    .map((x) => x.r);
}
