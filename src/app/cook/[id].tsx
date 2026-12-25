import { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  Easing,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import * as Haptics from "@/services/haptics";
import {
  Check,
  ChevronLeft,
  Lightbulb,
  MessageCircleQuestion,
  Plus,
  SearchX,
  Timer,
  WifiOff,
  X,
} from "lucide-react-native";
import { Screen, Back, T, Button, Card, Empty, Row } from "@/components/ui";
import { SkeletonImage, SkeletonList } from "@/components/Skeleton";
import { CookSheet } from "@/components/CookSheet";
import { AskChef } from "@/components/recipe/AskChef";
import { useAddToMeals } from "@/components/recipe/AddToMeals";
import { NutritionPanel } from "@/components/recipe/NutritionPanel";
import { goBack, goHome } from "@/lib/nav";
import { photoFor } from "@/lib/photo";
import {
  ingredientsInStep,
  scaleMeasure,
  type CookRecipe,
} from "@/domain/cook-recipe";
import { useCookRecipe, type RecipeSource } from "@/state/use-cook-recipe";
import { retryLibrary } from "@/state/library";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import {
  cancelTimerAlert,
  scheduleTimerAlert,
} from "@/services/timer-notifications";

/** Wall clock for event handlers; timers survive the app going to the background. */
const wallClock = () => Date.now();
type CookTimer = {
  id: number;
  step: number;
  label: string;
  total: number;
  end: number;
};
const clock = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
    : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const minutesLabel = (s: number) =>
  s >= 3600
    ? `${Math.round((s / 3600) * 10) / 10} h`
    : `${Math.max(1, Math.round(s / 60))} min`;

export default function Cooking() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const {
    id,
    src,
    servings: servingParam,
  } = useLocalSearchParams<{
    id: string;
    src?: string;
    servings?: string;
  }>();
  const source: RecipeSource =
    src === "library" || src === "ai" ? src : "catalog";
  const { recipe, loading, failed } = useCookRecipe(id, source);
  if (loading)
    return (
      <Screen>
        <Back title="Get ready" />
        <SkeletonList rows={6} thumb={26} />
      </Screen>
    );
  if (!recipe)
    return (
      <Screen>
        <Back title="Cooking" />
        {failed ? (
          <Empty
            icon={WifiOff}
            title="Something went wrong"
            body="Could not load your recipes. Please check your connection."
          >
            <Button secondary label="Try again" onPress={retryLibrary} />
          </Empty>
        ) : (
          <Empty
            icon={SearchX}
            title="Recipe unavailable"
            body="Choose a recipe that fits your preferences."
          />
        )}
      </Screen>
    );
  const servings = Math.min(
    12,
    Math.max(1, Number(servingParam) || recipe.servings),
  );
  return <CookingSession recipe={recipe} servings={servings} />;
}

function CookingSession({
  recipe,
  servings,
}: {
  recipe: CookRecipe;
  servings: number;
}) {
  const [phase, setPhase] = useState<"prep" | "steps" | "done">("prep");
  const [step, setStep] = useState(0);
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const complete = useCook((s) => s.complete);
  const completed = useRef(false);
  const factor = servings / recipe.servings;
  const ingredients = useMemo(
    () =>
      recipe.ingredients.map((i) => ({
        ...i,
        amount: scaleMeasure(i.amount, factor),
      })),
    [recipe.ingredients, factor],
  );
  // Catalog text is translated by the app dictionary; library and AI text
  // arrive already translated (or in the source language).
  const literal = recipe.source !== "catalog";
  const finish = () => {
    if (!completed.current) {
      complete();
      completed.current = true;
    }
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    setPhase("done");
  };
  if (phase === "prep")
    return (
      <Prep
        recipe={recipe}
        servings={servings}
        ingredients={ingredients}
        literal={literal}
        onStart={() => setPhase("steps")}
      />
    );
  if (phase === "done") return <Finished recipe={recipe} timers={timers} />;
  return (
    <Steps
      recipe={recipe}
      ingredients={ingredients}
      literal={literal}
      step={step}
      setStep={setStep}
      timers={timers}
      setTimers={setTimers}
      onFinish={finish}
    />
  );
}

/* ---------------------------------------------------------------- Prep */

function Prep({
  recipe,
  servings,
  ingredients,
  literal,
  onStart,
}: {
  recipe: CookRecipe;
  servings: number;
  ingredients: CookRecipe["ingredients"];
  literal: boolean;
  onStart: () => void;
}) {
  const c = useTheme();
  const [ready, setReady] = useState<Set<number>>(new Set());
  const toggle = (n: number) => {
    void Haptics.selectionAsync().catch(() => {});
    setReady((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };
  const all = ready.size === ingredients.length;
  return (
    <Screen
      style={{ gap: 18 }}
      footer={
        <Button
          label={all ? "Everything’s ready. Let’s cook" : "Start cooking"}
          onPress={onStart}
        />
      }
    >
      <Back title="Get ready" />
      <Row style={{ gap: 14 }}>
        {recipe.image ? (
          <SkeletonImage
            source={photoFor(recipe.image, 160)}
            contentFit="cover"
            style={{ width: 72, height: 72, borderRadius: 18 }}
          />
        ) : null}
        <View style={{ flex: 1, gap: 4 }}>
          <T bold size={22} original={literal}>
            {recipe.title}
          </T>
          <T muted size={14}>
            {[
              servings + " servings",
              recipe.steps.length + " steps",
              recipe.minutes ? recipe.minutes + " min" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </T>
        </View>
      </Row>
      <View style={{ gap: 6 }}>
        <T bold size={20}>
          Gather your ingredients
        </T>
        <T muted size={14}>
          Tick things off as you set them out. Cooking goes calmer when
          everything is in reach.
        </T>
      </View>
      <Card style={{ paddingVertical: 4, gap: 0 }}>
        {ingredients.map((i, n) => {
          const on = ready.has(n);
          return (
            <Pressable
              key={n}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggle(n)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                paddingVertical: 13,
                borderTopWidth: n ? 1 : 0,
                borderColor: c.border,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Animated.View
                layout={LinearTransition}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  borderWidth: on ? 0 : 2,
                  borderColor: c.border,
                  backgroundColor: on ? c.primary : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {on ? (
                  <Animated.View entering={FadeIn.duration(140)}>
                    <Check size={16} color={c.onPrimary} strokeWidth={3} />
                  </Animated.View>
                ) : null}
              </Animated.View>
              <T
                original={literal}
                style={{
                  flex: 1,
                  textDecorationLine: on ? "line-through" : "none",
                  color: on ? c.muted : c.text,
                }}
              >
                {i.name}
              </T>
              <T muted original style={{ maxWidth: "40%", textAlign: "right" }}>
                {i.amount}
              </T>
            </Pressable>
          );
        })}
      </Card>
      <T muted size={13} style={{ textAlign: "center" }}>
        {ready.size + " of " + ingredients.length}
      </T>
    </Screen>
  );
}

/* --------------------------------------------------------------- Steps */

function Steps({
  recipe,
  ingredients,
  literal,
  step,
  setStep,
  timers,
  setTimers,
  onFinish,
}: {
  recipe: CookRecipe;
  ingredients: CookRecipe["ingredients"];
  literal: boolean;
  step: number;
  setStep: (fn: (s: number) => number) => void;
  timers: CookTimer[];
  setTimers: (fn: (t: CookTimer[]) => CookTimer[]) => void;
  onFinish: () => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const notificationsEnabled = useCook(
    (s) => s.preferences.notificationsEnabled !== false,
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [tip, setTip] = useState(false);
  const [chef, setChef] = useState(false);
  const [custom, setCustom] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [rang, setRang] = useState<number[]>([]);
  const alerts = useRef(new Map<number, string>());
  const nextId = useRef(1);
  const current = recipe.steps[step];
  const last = step === recipe.steps.length - 1;
  const uses = ingredientsInStep(current, ingredients);

  // One clock for every running timer; it catches up after the app returns.
  useEffect(() => {
    if (!timers.length) return;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 500);
    const sub = AppState.addEventListener("change", tick);
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [timers.length]);
  const finished = timers
    .filter((t) => t.end <= now && !rang.includes(t.id))
    .map((t) => t.id);
  useEffect(() => {
    if (!finished.length) return;
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
    // Remember which timers have already buzzed so each rings once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRang((r) => [...r, ...finished]);
  }, [finished.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Leaving cooking mode cancels every scheduled alert.
  useEffect(() => {
    const map = alerts.current;
    return () => {
      map.forEach((alert) => void cancelTimerAlert(alert).catch(() => {}));
    };
  }, []);

  const startTimer = (seconds: number) => {
    const timer: CookTimer = {
      id: nextId.current++,
      step,
      label: current.title,
      total: seconds,
      end: wallClock() + seconds * 1000,
    };
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => {},
    );
    setNow(wallClock());
    setTimers((list) => [...list, timer]);
    void scheduleTimerAlert(
      timer.end,
      `${recipe.title}: ${timer.label}`,
      notificationsEnabled,
    )
      .then((alert) => {
        if (alert) alerts.current.set(timer.id, alert);
      })
      .catch(() => {});
  };
  const removeTimer = (id: number) => {
    const alert = alerts.current.get(id);
    if (alert) void cancelTimerAlert(alert).catch(() => {});
    alerts.current.delete(id);
    setTimers((list) => list.filter((t) => t.id !== id));
  };
  const addMinute = (id: number) => {
    const timer = timers.find((t) => t.id === id);
    if (!timer) return;
    const end = Math.max(timer.end, wallClock()) + 60_000;
    removeTimer(id);
    setRang((r) => r.filter((x) => x !== id));
    const next = {
      ...timer,
      id: nextId.current++,
      end,
      total: timer.total + 60,
    };
    setTimers((list) => [...list, next]);
    void scheduleTimerAlert(
      end,
      `${recipe.title}: ${timer.label}`,
      notificationsEnabled,
    )
      .then((alert) => {
        if (alert) alerts.current.set(next.id, alert);
      })
      .catch(() => {});
  };
  const go = (delta: 1 | -1) => {
    if (delta === 1 && last) return onFinish();
    if (delta === -1 && step === 0) return;
    void Haptics.selectionAsync().catch(() => {});
    setDirection(delta);
    setTip(false);
    setStep((s) => s + delta);
  };
  // Arrow keys turn the page on a laptop in the kitchen.
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  const blocked = chef || custom;
  useEffect(() => {
    if (Platform.OS !== "web" || blocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goRef.current(1);
      if (e.key === "ArrowLeft") goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [blocked]);
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-24, 24])
    .failOffsetY([-14, 14])
    .onEnd((e) => {
      if (e.translationX < -70 || e.velocityX < -600) go(1);
      else if (e.translationX > 70 || e.velocityX > 600) go(-1);
    });
  const stepTimer = timers.find((t) => t.step === step && t.end > now);
  const entering = reduce
    ? undefined
    : (direction === 1 ? FadeInRight : FadeInLeft)
        .springify()
        .damping(22)
        .stiffness(220);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        paddingTop: Math.max(insets.top, 16),
      }}
    >
      <Row
        style={{
          width: "100%",
          maxWidth: 680,
          alignSelf: "center",
          paddingHorizontal: 20,
          gap: 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave cooking mode"
          onPress={() => goBack()}
          hitSlop={8}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: c.surface,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <X size={20} color={c.text} />
        </Pressable>
        <View style={{ flex: 1, flexDirection: "row", gap: 4 }}>
          {recipe.steps.map((_, n) => (
            <Segment key={n} filled={n <= step} />
          ))}
        </View>
        <T bold size={14} original>
          {`${step + 1}/${recipe.steps.length}`}
        </T>
      </Row>
      <GestureDetector gesture={swipe}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: 20,
            paddingBottom: 32,
            gap: 20,
            maxWidth: 680,
            width: "100%",
            alignSelf: "center",
          }}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View key={step} entering={entering} style={{ gap: 18 }}>
            <T muted size={13} bold style={{ letterSpacing: 1 }}>
              {"STEP " + (step + 1) + " OF " + recipe.steps.length}
            </T>
            <T
              bold
              size={30}
              original={literal}
              style={{ letterSpacing: -0.6, lineHeight: 36 }}
            >
              {current.title}
            </T>
            {uses.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {uses.map((i, n) => (
                  <View
                    key={n}
                    style={{
                      flexDirection: "row",
                      gap: 6,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: c.surface,
                    }}
                  >
                    <T size={14} bold original>
                      {i.amount}
                    </T>
                    <T size={14} original={literal}>
                      {i.name}
                    </T>
                  </View>
                ))}
              </View>
            ) : null}
            <T size={22} original={literal} style={{ lineHeight: 33 }}>
              {current.body}
            </T>
            {current.tip ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setTip(!tip)}
                style={({ pressed }) => ({
                  borderRadius: 20,
                  padding: 16,
                  gap: 8,
                  backgroundColor: c.surface,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Row style={{ gap: 10 }}>
                  <Lightbulb size={18} color={c.text} />
                  <T bold size={15} style={{ flex: 1 }}>
                    {tip ? "Chef’s tip" : "Show chef’s tip"}
                  </T>
                </Row>
                {tip ? (
                  <Animated.View entering={FadeInDown.duration(180)}>
                    <T size={16} original={literal} style={{ lineHeight: 23 }}>
                      {current.tip}
                    </T>
                  </Animated.View>
                ) : null}
              </Pressable>
            ) : null}
            {current.seconds > 0 && !stepTimer ? (
              <Button
                secondary
                icon={Timer}
                label={"Start " + minutesLabel(current.seconds) + " timer"}
                onPress={() => startTimer(current.seconds)}
              />
            ) : null}
            <Row style={{ gap: 10 }}>
              <SmallAction
                icon={MessageCircleQuestion}
                label="Ask the chef"
                onPress={() => setChef(true)}
              />
              <SmallAction
                icon={Plus}
                label="Custom timer"
                onPress={() => setCustom(true)}
              />
            </Row>
          </Animated.View>
        </ScrollView>
      </GestureDetector>
      {timers.length ? (
        <Animated.View
          layout={LinearTransition.springify().damping(20)}
          style={{
            width: "100%",
            maxWidth: 680,
            alignSelf: "center",
            paddingHorizontal: 20,
            paddingBottom: 8,
            gap: 8,
          }}
        >
          {timers.map((t) => (
            <TimerCard
              key={t.id}
              timer={t}
              now={now}
              literal={literal}
              onDismiss={() => removeTimer(t.id)}
              onAddMinute={() => addMinute(t.id)}
            />
          ))}
        </Animated.View>
      ) : null}
      <Row
        style={{
          width: "100%",
          maxWidth: 680,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 16),
          gap: 10,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous step"
          disabled={step === 0}
          onPress={() => go(-1)}
          style={({ pressed }) => ({
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: c.surface,
            alignItems: "center",
            justifyContent: "center",
            opacity: step === 0 ? 0.35 : pressed ? 0.7 : 1,
          })}
        >
          <ChevronLeft size={24} color={c.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Button
            label={last ? "Done. Time to eat" : "Next step"}
            icon={last ? Check : undefined}
            onPress={() => go(1)}
          />
        </View>
      </Row>
      <CookSheet
        visible={custom}
        onClose={() => setCustom(false)}
        title="Set a timer"
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 10,
            paddingBottom: 8,
          }}
        >
          {[1, 2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 45, 60, 90].map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              onPress={() => {
                setCustom(false);
                startTimer(m * 60);
              }}
              style={({ pressed }) => ({
                width: 74,
                height: 56,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.surface,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              })}
            >
              <T bold size={17}>
                {m + " min"}
              </T>
            </Pressable>
          ))}
        </View>
      </CookSheet>
      <CookSheet
        visible={chef}
        onClose={() => setChef(false)}
        title="Ask the chef"
      >
        <AskChef recipe={recipe} step={step} compact />
      </CookSheet>
    </View>
  );
}

function Segment({ filled }: { filled: boolean }) {
  const c = useTheme();
  const progress = useSharedValue(filled ? 1 : 0);
  useEffect(() => {
    progress.set(
      withTiming(filled ? 1 : 0, {
        duration: 280,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [filled, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  return (
    <View
      style={{
        flex: 1,
        height: 5,
        borderRadius: 3,
        backgroundColor: c.soft,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[{ height: 5, borderRadius: 3, backgroundColor: c.text }, fill]}
      />
    </View>
  );
}

function SmallAction({
  icon: Icon,
  label,
  onPress,
}: {
  icon: typeof Plus;
  label: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 48,
        borderRadius: 24,
        backgroundColor: c.surface,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Icon size={18} color={c.text} />
      <T bold size={14}>
        {label}
      </T>
    </Pressable>
  );
}

function TimerCard({
  timer,
  now,
  literal,
  onDismiss,
  onAddMinute,
}: {
  timer: CookTimer;
  now: number;
  literal: boolean;
  onDismiss: () => void;
  onAddMinute: () => void;
}) {
  const c = useTheme();
  const left = Math.max(0, Math.ceil((timer.end - now) / 1000));
  const done = left === 0;
  const fraction = timer.total ? left / timer.total : 0;
  const r = 17;
  const length = 2 * Math.PI * r;
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(18)}
      exiting={FadeOut.duration(160)}
      accessibilityRole={done ? "alert" : undefined}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 10,
        paddingRight: 8,
        borderRadius: 22,
        backgroundColor: done ? c.primary : c.surface,
      }}
    >
      <Svg width={40} height={40} viewBox="0 0 40 40">
        <Circle
          cx={20}
          cy={20}
          r={r}
          stroke={done ? c.onPrimary : c.border}
          strokeWidth={4}
          fill="none"
          opacity={done ? 0.3 : 1}
        />
        <Circle
          cx={20}
          cy={20}
          r={r}
          stroke={done ? c.onPrimary : c.text}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          strokeDashoffset={length * (1 - fraction)}
          transform="rotate(-90 20 20)"
        />
      </Svg>
      <View style={{ flex: 1 }}>
        <T
          bold
          size={20}
          original
          style={{
            color: done ? c.onPrimary : c.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {done ? "0:00" : clock(left)}
        </T>
        <T
          size={12}
          numberOfLines={1}
          original={literal}
          style={{ color: done ? c.onPrimary : c.muted }}
        >
          {done ? "Time’s up · " + timer.label : timer.label}
        </T>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add one minute"
        onPress={onAddMinute}
        style={({ pressed }) => ({
          paddingHorizontal: 12,
          height: 36,
          borderRadius: 18,
          justifyContent: "center",
          backgroundColor: done ? "rgba(128,128,128,0.35)" : c.soft,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <T bold size={13} style={{ color: done ? c.onPrimary : c.text }}>
          +1 min
        </T>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={done ? "Dismiss timer" : "Cancel timer"}
        onPress={onDismiss}
        hitSlop={6}
        style={({ pressed }) => ({
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: done ? "rgba(128,128,128,0.35)" : c.soft,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        {done ? (
          <Check size={18} color={c.onPrimary} />
        ) : (
          <X size={18} color={c.text} />
        )}
      </Pressable>
    </Animated.View>
  );
}

/* ------------------------------------------------------------ Finished */

function Finished({
  recipe,
  timers,
}: {
  recipe: CookRecipe;
  timers: CookTimer[];
}) {
  const c = useTheme();
  const meals = useAddToMeals(recipe, { primary: true });
  const cookedMinutes = timers.reduce((sum, t) => sum + t.total, 0) / 60;
  return (
    <Screen
      style={{ gap: 18 }}
      footer={
        <View style={{ gap: 10 }}>
          {meals.button}
          <Button
            secondary={!!recipe.nutrition}
            label="Back to my kitchen"
            onPress={() => goHome()}
          />
        </View>
      }
    >
      <Confetti />
      <Animated.View
        entering={FadeInDown.delay(120).springify().damping(16)}
        style={{ gap: 14, paddingTop: 40 }}
      >
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: c.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Check size={40} color={c.onPrimary} strokeWidth={3} />
        </View>
        <T size={38} bold style={{ letterSpacing: -1, lineHeight: 44 }}>
          You made something good.
        </T>
        <T muted size={17} original={recipe.source !== "catalog"}>
          {recipe.title}
        </T>
        {cookedMinutes >= 1 ? (
          <T muted size={14}>
            {Math.round(cookedMinutes) + " minutes on the timer"}
          </T>
        ) : null}
      </Animated.View>
      {recipe.nutrition ? (
        <Animated.View
          entering={FadeInDown.delay(260).springify().damping(18)}
          style={{ gap: 10 }}
        >
          <T bold size={20}>
            Track what you eat
          </T>
          <NutritionPanel nutrition={recipe.nutrition} source={recipe.source} />
        </Animated.View>
      ) : null}
      <T muted size={13}>
        Pantry quantities haven’t been deducted automatically.
      </T>
      {meals.sheet}
      {recipe.source === "ai" ? (
        <Button
          secondary
          label="Cook something else with AI"
          onPress={() => router.replace("/create")}
        />
      ) : null}
    </Screen>
  );
}

const confettiColors = [
  "#FF6B6B",
  "#FFC94D",
  "#4DD599",
  "#4DA3FF",
  "#B57BFF",
  "#FF8FC7",
];
function Confetti() {
  const reduce = useReducedMotion();
  const { width } = useWindowDimensions();
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, n) => ({
        x: ((n * 37) % 100) / 100,
        delay: (n * 53) % 400,
        drift: ((n * 29) % 60) - 30,
        spin: ((n * 71) % 720) - 360,
        color: confettiColors[n % confettiColors.length],
        size: 6 + (n % 4) * 2,
      })),
    [],
  );
  if (reduce) return null;
  return (
    <View
      style={{
        pointerEvents: "none",
        position: "absolute",
        top: 0,
        left: -20,
        right: -20,
        height: 420,
        zIndex: 10,
      }}
    >
      {pieces.map((p, n) => (
        <Piece key={n} {...p} width={Math.min(width, 640)} />
      ))}
    </View>
  );
}
function Piece({
  x,
  delay,
  drift,
  spin,
  color,
  size,
  width,
}: {
  x: number;
  delay: number;
  drift: number;
  spin: number;
  color: string;
  size: number;
  width: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withDelay(
        delay,
        withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }),
      ),
    );
  }, [delay, t]);
  const style = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: v < 0.8 ? 1 : (1 - v) * 5,
      transform: [
        { translateX: x * width + drift * v },
        { translateY: -30 + v * 420 },
        { rotate: `${spin * v}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size * 1.6,
          borderRadius: 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
