import { formatDecimal } from "@/i18n/format";
import { goBack } from "@/lib/nav";
import { setupProgress } from "@/domain/flow";
import { useMemo, useState } from "react";
import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  useReducedMotion,
} from "react-native-reanimated";
import * as Haptics from "@/services/haptics";
import {
  ArrowLeft,
  TrendingDown,
  Equal,
  TrendingUp,
  Salad,
  Armchair,
  Footprints,
  Bike,
  Dumbbell,
  User,
  UserRound,
  Users,
} from "lucide-react-native";
import {
  Screen,
  T,
  Row,
  Button,
  Choice,
  Progress,
  IconButton,
  Segmented,
} from "@/components/ui";
import { Ruler } from "@/components/Ruler";
import { GoalChart, goalColors } from "@/components/GoalChart";
import { AnimatedRing, CountUp } from "@/components/metrics";
import { macroColors } from "@/components/diary";
import {
  Activity,
  Body,
  GoalKind,
  dailyGoal,
  lowestHealthyWeight,
  weeksToTarget,
  paces,
  kgToLb,
  lbToKg,
  cmToIn,
  inToCm,
} from "@/domain/goals";
import { useLanguage } from "@/i18n";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

type StepId =
  | "goal"
  | "sex"
  | "height"
  | "weight"
  | "target"
  | "activity"
  | "pace"
  | "plan";

const goalChoices: {
  id: GoalKind;
  title: string;
  body: string;
  icon: typeof Salad;
  tint: string;
}[] = [
  {
    id: "lose",
    title: "Lose weight",
    body: "A gentle daily calorie deficit",
    icon: TrendingDown,
    tint: "#3FA36B",
  },
  {
    id: "maintain",
    title: "Maintain weight",
    body: "Eat enough to stay where you are",
    icon: Equal,
    tint: "#E5A23A",
  },
  {
    id: "gain",
    title: "Gain weight",
    body: "Build up with a small surplus",
    icon: TrendingUp,
    tint: "#3E8BE0",
  },
  {
    id: "healthier",
    title: "Just eat better",
    body: "Balanced meals, no weight target",
    icon: Salad,
    tint: "#E0565B",
  },
];
const activityChoices: {
  id: Activity;
  title: string;
  body: string;
  icon: typeof Salad;
  tint: string;
}[] = [
  {
    id: "low",
    title: "Mostly sitting",
    body: "Desk job, little exercise",
    icon: Armchair,
    tint: "#8E8E93",
  },
  {
    id: "light",
    title: "Lightly active",
    body: "Walks or exercise 1 to 3 days a week",
    icon: Footprints,
    tint: "#3FA36B",
  },
  {
    id: "moderate",
    title: "Active",
    body: "Exercise 3 to 5 days a week",
    icon: Bike,
    tint: "#E5A23A",
  },
  {
    id: "high",
    title: "Very active",
    body: "Hard training or a physical job",
    icon: Dumbbell,
    tint: "#E0565B",
  },
];

export default function Setup() {
  const c = useTheme();
  const reduced = useReducedMotion();
  const editing = useLocalSearchParams<{ edit?: string }>().edit === "1";
  const p = useCook((s) => s.preferences);
  const saved = useCook((s) => s.body);
  const units = useCook((s) => s.units);
  const setUnits = useCook((s) => s.setUnits);
  const setBody = useCook((s) => s.setBody);
  const setGoals = useCook((s) => s.setGoals);
  const finishOnboarding = useCook((s) => s.finishOnboarding);
  const language = useLanguage((s) => s.active);
  const knownSex = p.gender === "Male" || p.gender === "Female";
  const [goal, setGoal] = useState<GoalKind | null>(saved?.goal ?? null);
  const [sex, setSex] = useState<Body["sex"] | null>(
    knownSex ? (p.gender as Body["sex"]) : (saved?.sex ?? null),
  );
  const [heightCm, setHeightCm] = useState(saved?.heightCm ?? 170);
  const [weightKg, setWeightKg] = useState(saved?.weightKg ?? 70);
  const [targetKg, setTargetKg] = useState<number>(saved?.weightKg ?? 65);
  const [activity, setActivity] = useState<Activity | null>(
    saved?.activity ?? null,
  );
  const [pace, setPace] = useState<number>(saved?.pace ?? 0.5);
  const [index, setIndex] = useState(0);
  const [backward, setBackward] = useState(false);
  const [startedAt] = useState(() => Date.now());
  // Weight targets are for adults. Younger cooks get balanced daily goals.
  const adult = !p.age || p.age >= 18;
  const goals = adult
    ? goalChoices
    : goalChoices.filter((g) => g.id === "healthier" || g.id === "maintain");
  const directional = goal === "lose" || goal === "gain";
  const steps: StepId[] = useMemo(
    () =>
      [
        "goal",
        ...(knownSex ? [] : ["sex"]),
        "height",
        "weight",
        ...(directional ? ["target"] : []),
        "activity",
        ...(directional ? ["pace"] : []),
        "plan",
      ] as StepId[],
    [knownSex, directional],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  const imperial = units === "imperial";
  const body: Body = {
    sex: sex ?? "Unspecified",
    age: p.age && p.age >= 13 ? p.age : 30,
    heightCm,
    weightKg,
    activity: activity ?? "light",
    goal: goal ?? "healthier",
    pace,
  };
  const plan = dailyGoal(body);
  const weeks = weeksToTarget(body, directional ? targetKg : null);
  const targetDate = weeks
    ? new Date(startedAt + weeks * 7 * 86400000).toLocaleDateString(language, {
        month: "long",
        day: "numeric",
      })
    : null;
  const journeyColor =
    goal === "lose"
      ? goalColors.lose
      : goal === "gain"
        ? goalColors.gain
        : goalColors.maintain;
  const lowestTarget = lowestHealthyWeight(heightCm);
  const weightLabel = (kg: number, minDigits = 0) =>
    imperial
      ? `${formatDecimal(kgToLb(kg), language, 1, minDigits)} lb`
      : `${formatDecimal(kg, language, 1, minDigits)} kg`;
  const paceLabel = (kg: number) =>
    imperial
      ? `${formatDecimal(kgToLb(kg), language, 1, 1)} lb`
      : `${formatDecimal(kg, language, 2)} kg`;
  const canContinue =
    step === "goal"
      ? Boolean(goal)
      : step === "sex"
        ? Boolean(sex)
        : step === "activity"
          ? Boolean(activity)
          : step === "target"
            ? goal === "lose"
              ? targetKg < weightKg && targetKg >= lowestTarget
              : targetKg > weightKg
            : true;
  const go = (delta: number) => {
    void Haptics.selectionAsync().catch(() => {});
    setBackward(delta < 0);
    if (delta < 0 && index === 0) {
      goBack();
      return;
    }
    if (steps[index] === "target" && delta > 0) {
      // keep pace sensible for small differences
      if (Math.abs(weightKg - targetKg) < 3) setPace(0.25);
    }
    setIndex((i) => Math.max(0, Math.min(steps.length - 1, i + delta)));
  };
  const savePlan = () => {
    setBody(body, directional ? targetKg : null);
    setGoals({
      kcal: plan.kcal,
      protein: plan.protein,
      carbs: plan.carbs,
      fat: plan.fat,
    });
  };
  const unitToggle = (
    <View style={{ width: 240, alignSelf: "center" }}>
      <Segmented
        label="Units"
        options={[
          { value: "metric", label: "Metric" },
          { value: "imperial", label: "Imperial" },
        ]}
        value={units}
        onChange={setUnits}
      />
    </View>
  );
  const bigValue = (text: string) => (
    <T
      bold
      size={56}
      original
      style={{ textAlign: "center", letterSpacing: -2 }}
    >
      {text}
    </T>
  );
  const titles: Record<StepId, [string, string]> = {
    goal: [
      "What’s your goal?",
      "We’ll set daily calories and macros to match.",
    ],
    sex: [
      "Which formula should we use?",
      "Energy needs differ slightly. Choose the closest fit.",
    ],
    height: ["How tall are you?", "Used only to estimate your energy needs."],
    weight: [
      "What’s your current weight?",
      "You can update it anytime in your profile.",
    ],
    target: [
      goal === "gain"
        ? "What weight are you aiming for?"
        : "What’s your target weight?",
      "Pick a steady, realistic goal.",
    ],
    activity: ["How active are you?", "Think about a normal week."],
    pace: ["How fast?", "Slower is easier to keep up."],
    plan: [
      "Your daily plan is ready",
      "Based on your answers. You can change it anytime.",
    ],
  };
  const [title, subtitle] = titles[step];
  return (
    <Screen
      style={{ flexGrow: 1, gap: 18 }}
      footer={
        <Button
          label={
            step === "plan"
              ? editing
                ? "Save my plan"
                : "Let’s get started"
              : "Continue"
          }
          disabled={!canContinue}
          onPress={() => {
            if (editing && step === "plan") {
              savePlan();
              goBack();
            } else if (step === "plan") {
              savePlan();
              finishOnboarding();
              router.replace("/");
            } else go(1);
          }}
        />
      }
    >
      <Row>
        <IconButton
          icon={ArrowLeft}
          label="Previous step"
          onPress={() => go(-1)}
        />
        <Progress
          value={
            editing
              ? ((index + 1) / steps.length) * 100
              : setupProgress(index, steps.length)
          }
        />
      </Row>
      <Animated.View
        key={step}
        entering={
          reduced
            ? undefined
            : (backward ? FadeInLeft : FadeInRight).duration(220)
        }
        style={{ flexGrow: 1, gap: 16 }}
      >
        <View style={{ gap: 6, marginTop: 8 }}>
          <T bold size={32} accessibilityRole="header">
            {title}
          </T>
          <T muted size={16}>
            {subtitle}
          </T>
        </View>

        {step === "goal" ? (
          <View style={{ gap: 10, paddingTop: 8 }}>
            {goals.map((g) => (
              <Choice
                key={g.id}
                title={g.title}
                body={g.body}
                icon={g.icon}
                tint={g.tint}
                selected={goal === g.id}
                onPress={() => setGoal(g.id)}
              />
            ))}
          </View>
        ) : null}

        {step === "sex" ? (
          <View style={{ gap: 10, paddingTop: 8 }}>
            <Choice
              title="Male"
              icon={User}
              selected={sex === "Male"}
              onPress={() => setSex("Male")}
            />
            <Choice
              title="Female"
              icon={UserRound}
              selected={sex === "Female"}
              onPress={() => setSex("Female")}
            />
            <Choice
              title="Use an average"
              body="A middle estimate between both formulas"
              icon={Users}
              selected={sex === "Unspecified"}
              onPress={() => setSex("Unspecified")}
            />
          </View>
        ) : null}

        {step === "height" ? (
          <View style={{ gap: 28, paddingTop: 24 }}>
            {unitToggle}
            {bigValue(
              imperial
                ? `${Math.floor(cmToIn(heightCm) / 12)}′ ${Math.round(cmToIn(heightCm)) % 12}″`
                : `${heightCm} cm`,
            )}
            {imperial ? (
              <Ruler
                key="in"
                label="Height in inches"
                min={48}
                max={90}
                value={Math.round(cmToIn(heightCm))}
                onChange={(v) => setHeightCm(Math.round(inToCm(v)))}
              />
            ) : (
              <Ruler
                key="cm"
                label="Height in centimeters"
                min={120}
                max={220}
                value={heightCm}
                onChange={setHeightCm}
              />
            )}
          </View>
        ) : null}

        {step === "weight" || step === "target" ? (
          <View style={{ gap: 28, paddingTop: 24 }}>
            {unitToggle}
            {bigValue(weightLabel(step === "weight" ? weightKg : targetKg, 1))}
            {imperial ? (
              <Ruler
                key={step + "lb"}
                decimal
                label="Weight in pounds"
                min={77}
                max={440}
                value={kgToLb(step === "weight" ? weightKg : targetKg)}
                onChange={(v) =>
                  (step === "weight" ? setWeightKg : setTargetKg)(
                    // Two decimals of kg keep every tenth of a pound distinct.
                    Math.round(lbToKg(v) * 100) / 100,
                  )
                }
              />
            ) : (
              <Ruler
                key={step + "kg"}
                decimal
                label="Weight in kilograms"
                min={35}
                max={200}
                value={step === "weight" ? weightKg : targetKg}
                onChange={step === "weight" ? setWeightKg : setTargetKg}
              />
            )}
            {step === "target" && !canContinue ? (
              <T muted size={14} style={{ textAlign: "center" }}>
                {goal === "lose" && weightKg <= lowestTarget
                  ? "That is below the healthy range for your height."
                  : goal === "lose" && targetKg < lowestTarget
                    ? "That is below the healthy range for your height."
                    : goal === "lose"
                      ? "Choose a weight below your current one."
                      : "Choose a weight above your current one."}
              </T>
            ) : null}
          </View>
        ) : null}

        {step === "activity" ? (
          <View style={{ gap: 10, paddingTop: 8 }}>
            {activityChoices.map((a) => (
              <Choice
                key={a.id}
                title={a.title}
                body={a.body}
                icon={a.icon}
                tint={a.tint}
                selected={activity === a.id}
                onPress={() => setActivity(a.id)}
              />
            ))}
          </View>
        ) : null}

        {step === "pace" ? (
          <View style={{ gap: 24, paddingTop: 24 }}>
            {bigValue(paceLabel(pace))}
            <T muted size={16} style={{ textAlign: "center", marginTop: -16 }}>
              per week
            </T>
            <Row style={{ gap: 10 }}>
              {paces.map((value, i) => {
                const active = pace === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setPace(value);
                    }}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      paddingVertical: 16,
                      borderRadius: 20,
                      backgroundColor: c.surface,
                      borderWidth: 2,
                      borderColor: active ? c.primary : "transparent",
                      gap: 2,
                    }}
                  >
                    <T bold size={16}>
                      {["Steady", "Balanced", "Faster"][i]}
                    </T>
                    <T muted size={13} original>
                      {paceLabel(value)}
                    </T>
                  </Pressable>
                );
              })}
            </Row>
            {targetDate ? (
              <View
                style={{
                  borderRadius: 24,
                  backgroundColor: c.surface,
                  padding: 16,
                  gap: 10,
                }}
              >
                <T bold size={16}>
                  {`${weightLabel(targetKg)} by ${targetDate}`}
                </T>
                <GoalChart
                  fromKg={weightKg}
                  toKg={targetKg}
                  weeks={weeks}
                  startedAt={startedAt}
                  color={journeyColor}
                  label={(kg) => weightLabel(kg)}
                  height={120}
                  replayKey={pace}
                />
              </View>
            ) : null}
            <T muted size={14} style={{ textAlign: "center" }}>
              {pace === 0.75
                ? "A faster pace needs more discipline. Check with a professional if unsure."
                : pace === 0.5
                  ? "A common, sustainable pace for most people."
                  : "Small changes that are easy to keep."}
            </T>
          </View>
        ) : null}

        {step === "plan" ? (
          <View style={{ gap: 22, paddingTop: 8, alignItems: "center" }}>
            <AnimatedRing value={0.82} size={150} stroke={12}>
              <CountUp
                value={plan.kcal}
                bold
                size={36}
                style={{ letterSpacing: -1.5 }}
              />
              <T muted size={15}>
                kcal per day
              </T>
            </AnimatedRing>
            <Animated.View
              entering={reduced ? undefined : FadeIn.delay(350).duration(320)}
              style={{
                alignSelf: "stretch",
                borderRadius: 24,
                backgroundColor: c.surface,
                padding: 18,
                gap: 14,
              }}
            >
              <View style={{ gap: 2 }}>
                <T muted size={13}>
                  Your journey
                </T>
                <T bold size={18}>
                  {targetDate
                    ? `${weightLabel(targetKg)} by ${targetDate}`
                    : `Stay around ${weightLabel(weightKg)}`}
                </T>
              </View>
              <GoalChart
                fromKg={weightKg}
                toKg={targetDate ? targetKg : null}
                weeks={weeks}
                startedAt={startedAt}
                color={journeyColor}
                label={(kg) => weightLabel(kg)}
                compare={Boolean(targetDate)}
              />
              {targetDate ? (
                <View style={{ gap: 8 }}>
                  <Row style={{ gap: 16, flexWrap: "wrap" }}>
                    <Row style={{ gap: 6 }}>
                      <View
                        style={{
                          width: 16,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: journeyColor,
                        }}
                      />
                      <T size={13} bold>
                        Your Kitchen AI plan
                      </T>
                    </Row>
                    <Row style={{ gap: 6 }}>
                      <Row style={{ gap: 3 }}>
                        {[0, 1, 2].map((i) => (
                          <View
                            key={i}
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: 2,
                              backgroundColor: c.muted,
                            }}
                          />
                        ))}
                      </Row>
                      <T size={13} muted>
                        Crash diet
                      </T>
                    </Row>
                  </Row>
                  <T muted size={12}>
                    Illustration, not a prediction. Very fast diets are often
                    followed by regain; steady changes are easier to keep.
                  </T>
                </View>
              ) : null}
            </Animated.View>
            <Row style={{ gap: 10, alignSelf: "stretch" }}>
              {(
                [
                  ["Protein", plan.protein, "protein"],
                  ["Carbs", plan.carbs, "carbs"],
                  ["Fat", plan.fat, "fat"],
                ] as const
              ).map(([label, grams, key], i) => (
                <Animated.View
                  key={label}
                  entering={
                    reduced
                      ? undefined
                      : FadeIn.delay(900 + i * 120).duration(300)
                  }
                  style={{
                    flex: 1,
                    borderRadius: 20,
                    backgroundColor: c.surface,
                    padding: 14,
                    gap: 8,
                  }}
                >
                  <Row style={{ gap: 6 }}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: macroColors[key],
                      }}
                    />
                    <T muted size={13}>
                      {label}
                    </T>
                  </Row>
                  <T bold size={20} original>
                    {`${grams} g`}
                  </T>
                </Animated.View>
              ))}
            </Row>
            <T muted size={14}>
              {`Maintenance: ${plan.maintenance.toLocaleString(language)} kcal a day`}
            </T>
            {plan.limited ? (
              <T muted size={14} style={{ textAlign: "center" }}>
                We kept your goal at a minimum daily intake. A slower pace may
                suit you better.
              </T>
            ) : null}
            <T muted size={13} style={{ textAlign: "center" }}>
              Estimated with the Mifflin-St Jeor equation and your activity
              level. This is a starting point, not medical advice.
            </T>
          </View>
        ) : null}
      </Animated.View>
    </Screen>
  );
}
