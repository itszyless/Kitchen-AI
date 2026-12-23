import { useCook } from "@/state/store";
import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import {
  ChefHat,
  ChevronDown,
  Clock,
  Minus,
  Plus,
  Users,
} from "lucide-react-native";
import { Skeleton } from "@/components/Skeleton";
import {
  Back,
  Button,
  Card,
  IconButton,
  Row,
  Screen,
  T,
} from "@/components/ui";
import { type CookRecipe } from "@/domain/cook-recipe";
import { useTranslate } from "@/i18n";
import { useLayout } from "@/theme/useLayout";
import { useTheme } from "@/theme/useTheme";
import { AskChef } from "./AskChef";
import { useAddToMeals } from "./AddToMeals";
import { NutritionPanel } from "./NutritionPanel";
import { RecipeHero } from "./RecipeHero";
import { StepsPeek } from "./StepsPeek";

/**
 * Shared layout for every recipe source: photo first, then facts, nutrition,
 * ingredients and method. Wide windows place the photo and nutrition beside
 * the text.
 */
export function RecipePage({
  recipe,
  servings,
  onServings,
  badge,
  aside,
  subtitle,
  original = false,
  saveable = true,
  hero,
  notice,
  panel,
  ingredients,
  afterIngredients,
  note,
  after,
}: {
  recipe: CookRecipe;
  servings: number;
  onServings: (n: number) => void;
  badge: ReactNode;
  aside?: string;
  subtitle?: string;
  /** Text is already in the right language. */
  original?: boolean;
  saveable?: boolean;
  /** Replaces the photo. */
  hero?: ReactNode;
  notice?: ReactNode;
  panel?: ReactNode;
  ingredients: ReactNode;
  afterIngredients?: ReactNode;
  note: string;
  after?: ReactNode;
}) {
  const c = useTheme();
  const { wide } = useLayout();
  const meals = useAddToMeals(recipe);
  const onboarded = useCook((s) => s.onboarded);
  const start = () => {
    // Opened from a shared link: set the kitchen up first.
    if (!onboarded) return router.push("/onboarding");
    router.push({
      pathname: "/cook/[id]",
      params: { id: recipe.id, src: recipe.source, servings: String(servings) },
    });
  };
  const photo = (
    <RecipeHero
      id={recipe.id}
      image={recipe.image}
      title={recipe.title}
      saveable={saveable}
      height={wide ? 400 : 360}
      radius={wide ? 28 : 0}
    >
      {hero}
    </RecipeHero>
  );
  const heading = (
    <View style={{ gap: 14 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <View
          style={{
            backgroundColor: c.soft,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          {badge}
        </View>
        {aside ? (
          <T muted size={14} numberOfLines={1} style={{ flexShrink: 1 }}>
            {aside}
          </T>
        ) : null}
      </Row>
      <View style={{ gap: 6 }}>
        <T bold size={30} original={original} accessibilityRole="header">
          {recipe.title}
        </T>
        {subtitle ? (
          <T muted size={16} original={original}>
            {subtitle}
          </T>
        ) : null}
      </View>
      <Row style={{ gap: 16, flexWrap: "wrap" }}>
        {recipe.minutes ? (
          <Fact icon={Clock} text={recipe.minutes + " min"} />
        ) : null}
        <Fact
          icon={Users}
          text={
            recipe.servings === 1 ? "1 serving" : recipe.servings + " servings"
          }
        />
        <Fact icon={ChefHat} text={recipe.steps.length + " steps"} />
      </Row>
      {notice}
    </View>
  );
  const facts = (
    <>
      {recipe.nutrition ? (
        <NutritionPanel nutrition={recipe.nutrition} source={recipe.source} />
      ) : null}
      {meals.button}
      {panel}
    </>
  );
  const body = (
    <>
      <View style={{ gap: 12 }}>
        <Row
          style={{
            justifyContent: "space-between",
            flexWrap: "wrap",
            rowGap: 8,
          }}
        >
          <T bold size={22} accessibilityRole="header">
            Ingredients
          </T>
          <Row style={{ gap: 10 }}>
            <IconButton
              card
              icon={Minus}
              label="Fewer servings"
              onPress={() => onServings(Math.max(1, servings - 1))}
            />
            <T bold size={15} style={{ minWidth: 76, textAlign: "center" }}>
              {servings === 1 ? "1 serving" : servings + " servings"}
            </T>
            <IconButton
              card
              icon={Plus}
              label="More servings"
              onPress={() => onServings(Math.min(12, servings + 1))}
            />
          </Row>
        </Row>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 18, gap: 0 }}>
          {ingredients}
        </Card>
        {afterIngredients}
      </View>
      <View style={{ gap: 12 }}>
        <T bold size={22} accessibilityRole="header">
          The steps
        </T>
        <Card
          style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 4 }}
        >
          <StepsPeek steps={recipe.steps} original={original} />
        </Card>
      </View>
      <AskChef recipe={recipe} />
      {after}
      <T size={13} muted>
        {note}
      </T>
    </>
  );
  return (
    <Screen
      width={wide ? "wide" : "phone"}
      style={wide ? { gap: 24 } : { paddingTop: 0, gap: 20 }}
      footer={
        <Button
          icon={ChefHat}
          label={onboarded ? "Start cooking" : "Get started"}
          onPress={start}
        />
      }
    >
      {wide ? (
        <Row style={{ alignItems: "flex-start", gap: 32 }}>
          <View style={{ flex: 1, gap: 20 }}>
            {photo}
            {facts}
          </View>
          <View style={{ flex: 1.1, gap: 24 }}>
            {heading}
            {body}
          </View>
        </Row>
      ) : (
        <>
          <View style={{ marginHorizontal: -20 }}>{photo}</View>
          <View
            style={{
              marginHorizontal: -20,
              marginTop: -56,
              paddingHorizontal: 20,
              paddingTop: 24,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              backgroundColor: c.bg,
              gap: 20,
            }}
          >
            {heading}
            {facts}
          </View>
          {body}
        </>
      )}
      {meals.sheet}
    </Screen>
  );
}

function Fact({ icon: Icon, text }: { icon: typeof Clock; text: string }) {
  const c = useTheme();
  return (
    <Row style={{ gap: 6 }}>
      <Icon size={16} color={c.muted} />
      <T muted size={14}>
        {text}
      </T>
    </Row>
  );
}

/** One ingredient. With `children` it opens to show substitution ideas. */
export function IngredientRow({
  name,
  amount,
  original = false,
  first,
  status,
  icon,
  open = false,
  onToggle,
  children,
}: {
  name: string;
  amount: string;
  original?: boolean;
  first: boolean;
  status?: string;
  icon?: ReactNode;
  open?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useTranslate();
  const reduce = useReducedMotion();
  const row = (
    <Row style={{ gap: 12, minHeight: 52, paddingVertical: 10 }}>
      {icon}
      <View style={{ flex: 1 }}>
        <T original={original} style={{ fontWeight: "500" }}>
          {name}
        </T>
        {status ? (
          <T muted size={13}>
            {status}
          </T>
        ) : null}
      </View>
      <T
        muted
        original
        size={15}
        style={{ maxWidth: "45%", textAlign: "right" }}
      >
        {amount}
      </T>
      {onToggle ? (
        <ChevronDown
          size={16}
          color={c.muted}
          style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
        />
      ) : null}
    </Row>
  );
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: c.border }}>
      {onToggle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={t(
            `Substitutions for ${original ? name : t(name)}`,
          )}
          onPress={onToggle}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          {row}
        </Pressable>
      ) : (
        row
      )}
      {open ? (
        <Animated.View
          entering={reduce ? undefined : FadeIn.duration(180)}
          style={{
            backgroundColor: c.soft,
            borderRadius: 18,
            padding: 16,
            marginBottom: 14,
          }}
        >
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Placeholder while a community recipe loads. */
export function RecipePageSkeleton() {
  const { wide } = useLayout();
  if (wide)
    return (
      <Screen width="wide">
        <Back title="Recipe" />
        <Row style={{ gap: 32, alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Skeleton height={400} radius={28} />
          </View>
          <View style={{ flex: 1.1, gap: 16 }}>
            <Skeleton width="70%" height={34} />
            <Skeleton width="45%" height={16} />
            <Skeleton height={280} radius={24} />
          </View>
        </Row>
      </Screen>
    );
  return (
    <Screen style={{ paddingTop: 0 }}>
      <View style={{ marginHorizontal: -20 }}>
        <Skeleton height={320} radius={0} />
      </View>
      <Skeleton width="75%" height={32} />
      <Skeleton width="50%" height={16} />
      <Skeleton height={150} radius={24} />
      <Skeleton height={240} radius={24} />
    </Screen>
  );
}
