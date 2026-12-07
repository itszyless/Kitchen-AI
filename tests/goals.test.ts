import { describe, it, expect } from "vitest";
import { dailyGoal, restingEnergy, weeksToTarget, Body } from "../src/domain/goals";
const base: Body = { sex: "Female", age: 30, heightCm: 165, weightKg: 65, activity: "light", goal: "maintain", pace: 0.5 };
describe("goal calculation", () => {
  it("uses Mifflin-St Jeor", () => {
    expect(restingEnergy(base)).toBeCloseTo(10 * 65 + 6.25 * 165 - 150 - 161);
    expect(restingEnergy({ ...base, sex: "Male" })).toBeCloseTo(10 * 65 + 6.25 * 165 - 150 + 5);
  });
  it("applies activity and pace", () => {
    const m = dailyGoal(base);
    const lose = dailyGoal({ ...base, goal: "lose" });
    const gain = dailyGoal({ ...base, goal: "gain" });
    expect(m.kcal).toBe(Math.round((restingEnergy(base) * 1.375) / 10) * 10);
    expect(m.kcal - lose.kcal).toBeGreaterThan(500);
    expect(gain.kcal - m.kcal).toBeGreaterThan(500);
  });
  it("never drops below a safe floor", () => {
    const r = dailyGoal({ ...base, weightKg: 45, heightCm: 150, age: 60, activity: "low", goal: "lose", pace: 0.75 });
    expect(r.kcal).toBe(1200);
    expect(r.limited).toBe(true);
  });
  it("sets protein per kg", () => {
    expect(dailyGoal(base).protein).toBe(78);
    expect(dailyGoal({ ...base, goal: "gain" }).protein).toBe(104);
  });
  it("estimates weeks to target", () => {
    expect(weeksToTarget({ ...base, goal: "lose" }, 60)).toBe(10);
    expect(weeksToTarget(base, 60)).toBeNull();
    expect(weeksToTarget({ ...base, goal: "lose" }, 70)).toBeNull();
  });
});
