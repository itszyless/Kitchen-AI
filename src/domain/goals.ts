/**
 * Daily calorie and protein goal from body measurements.
 * Mifflin-St Jeor resting energy x activity factor, adjusted for the chosen
 * weekly pace (about 7,700 kcal per kg of body weight). A starting point the
 * user can edit, not medical advice.
 */
export type GoalKind = "lose" | "maintain" | "gain" | "healthier";
export type Activity = "low" | "light" | "moderate" | "high";
export type Body = {
  sex: "Male" | "Female" | "Unspecified";
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: GoalKind;
  /** kg per week, used for lose and gain. */
  pace: number;
};
export const activityFactors: Record<Activity, number> = {
  low: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};
export const paces = [0.25, 0.5, 0.75] as const;

export function restingEnergy(
  b: Pick<Body, "sex" | "age" | "heightCm" | "weightKg">,
) {
  const base = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age;
  const offset = b.sex === "Male" ? 5 : b.sex === "Female" ? -161 : -78;
  return base + offset;
}
export function dailyGoal(b: Body) {
  const maintenance = restingEnergy(b) * activityFactors[b.activity];
  // No deficit or surplus for anyone under 18.
  const delta =
    b.age < 18
      ? 0
      : b.goal === "lose"
        ? -(b.pace * 7700) / 7
        : b.goal === "gain"
          ? (b.pace * 7700) / 7
          : 0;
  const floor = b.sex === "Male" ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenance + delta) / 10) * 10);
  const perKg = b.goal === "maintain" || b.goal === "healthier" ? 1.2 : 1.6;
  const protein = Math.round(b.weightKg * perKg);
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return {
    kcal,
    protein,
    carbs,
    fat,
    maintenance: Math.round(maintenance / 10) * 10,
    /** True when the floor stopped a deficit from going lower. */
    limited: b.goal === "lose" && kcal === floor && maintenance + delta < floor,
  };
}
/** Weight at a body mass index of 18.5, the lower end of the healthy adult range. */
export const lowestHealthyWeight = (heightCm: number) =>
  Math.ceil(18.5 * (heightCm / 100) ** 2);
/** Weeks to reach a target weight at the chosen pace, or null. */
export function weeksToTarget(b: Body, targetKg: number | null) {
  if (!targetKg || b.goal === "maintain" || b.goal === "healthier") return null;
  const diff =
    b.goal === "lose" ? b.weightKg - targetKg : targetKg - b.weightKg;
  if (diff <= 0) return null;
  // Rounded first so 70.6 - 70.1 counts as 0.5 and not as slightly more.
  return Math.ceil(Number((diff / b.pace).toFixed(4)));
}
export const lbToKg = (lb: number) => lb * 0.45359237;
export const kgToLb = (kg: number) => kg / 0.45359237;
export const inToCm = (inches: number) => inches * 2.54;
export const cmToIn = (cm: number) => cm / 2.54;

/**
 * Points for the onboarding projection chart, from today (t = 0) to the
 * target (t = 1). Progress is quicker at first and eases out near the goal,
 * with a small natural wobble so the line does not look mechanical. For a
 * maintenance goal the line stays within about half a kilogram.
 */
export function projection(fromKg: number, toKg: number | null, samples = 48) {
  const points: { t: number; kg: number }[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    if (toKg === null) {
      points.push({
        t,
        kg: fromKg + 0.45 * Math.sin(t * Math.PI * 3) * (1 - t * 0.4),
      });
      continue;
    }
    const diff = toKg - fromKg;
    const eased = 1 - Math.pow(1 - t, 1.7);
    const wobble = Math.sin(t * Math.PI * 4) * (1 - t) * t * 0.06 * diff;
    points.push({ t, kg: fromKg + diff * eased + wobble });
  }
  return points;
}

/**
 * Illustrative crash-diet curve for the comparison chart: a fast drop past
 * the target, then a rebound that ends a little beyond the starting weight.
 * It is a teaching sketch, not a prediction for any person.
 */
export function crashProjection(fromKg: number, toKg: number, samples = 48) {
  const diff = toKg - fromKg;
  const points: { t: number; kg: number }[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const drop = t < 0.32 ? Math.sin((t / 0.32) * (Math.PI / 2)) : 1;
    const back = t < 0.32 ? 0 : Math.pow((t - 0.32) / 0.68, 1.3);
    const rel = 1.15 * drop - 1.27 * back;
    points.push({ t, kg: fromKg + diff * rel });
  }
  return points;
}
