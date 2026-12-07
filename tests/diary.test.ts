import { describe, it, expect } from "vitest";
import {
  dayTotals,
  mealTotals,
  mealForTime,
  parseEntry,
  pruneDiary,
  DiaryEntry,
} from "../src/domain/diary";
const e = (over: Partial<DiaryEntry>): DiaryEntry => ({
  id: Math.random().toString(),
  day: "2026-12-07",
  meal: "Lunch",
  name: "Soup",
  kcal: 300,
  protein: 10,
  ...over,
});
describe("food diary", () => {
  it("sums only the selected day", () => {
    const list = [e({}), e({ kcal: 200, protein: 5 }), e({ day: "2026-12-06" })];
    expect(dayTotals(list, "2026-12-07")).toEqual({ kcal: 500, protein: 15 });
  });
  it("groups by meal", () => {
    const list = [e({}), e({ meal: "Dinner", kcal: 700 })];
    expect(mealTotals(list, "2026-12-07", "Dinner").kcal).toBe(700);
    expect(mealTotals(list, "2026-12-07", "Breakfast").items).toHaveLength(0);
  });
  it("picks a meal from the time of day", () => {
    expect(mealForTime(new Date(2026, 0, 1, 8))).toBe("Breakfast");
    expect(mealForTime(new Date(2026, 0, 1, 13))).toBe("Lunch");
    expect(mealForTime(new Date(2026, 0, 1, 19))).toBe("Dinner");
    expect(mealForTime(new Date(2026, 0, 1, 23))).toBe("Snacks");
  });
  it("validates manual entries", () => {
    expect(parseEntry("Apple", "95", "")).toEqual({ name: "Apple", kcal: 95, protein: 0 });
    expect(parseEntry("Toast", "120,4", "4")).toEqual({ name: "Toast", kcal: 120, protein: 4 });
    expect(parseEntry("", "95", "")).toBeNull();
    expect(parseEntry("Apple", "-1", "")).toBeNull();
    expect(parseEntry("Apple", "abc", "")).toBeNull();
    expect(parseEntry("Apple", "100", "x")).toBeNull();
  });
  it("prunes entries older than about a year", () => {
    const list = [e({ day: "2025-01-01" }), e({})];
    expect(pruneDiary(list, new Date(2026, 11, 7))).toHaveLength(1);
  });
});
