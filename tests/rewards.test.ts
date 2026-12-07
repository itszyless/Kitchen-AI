import { describe, expect, it } from "vitest";
import {
  activeDays,
  chestState,
  dayToShield,
  periodKey,
} from "@/domain/rewards";
import type { DiaryEntry } from "@/domain/diary";

const entry = (at: Date): DiaryEntry => ({
  id: "x",
  day: `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`,
  meal: "Breakfast",
  name: "Oats",
  kcal: 300,
  protein: 10,
  at: at.toISOString(),
});

describe("daily diamonds", () => {
  const saturday = new Date(2026, 11, 5, 20, 0); // Sat 5 Dec 2026, 20:00
  it("unlocks the morning chest only for food tracked before noon", () => {
    const morning = entry(new Date(2026, 11, 5, 8, 30));
    expect(chestState("morning", {}, [morning], [], saturday)).toBe(
      "claimable",
    );
    expect(chestState("evening", {}, [morning], [], saturday)).toBe("locked");
    expect(
      chestState(
        "evening",
        {},
        [entry(new Date(2026, 11, 5, 19))],
        [],
        saturday,
      ),
    ).toBe("claimable");
  });
  it("marks a chest claimed for the current period only", () => {
    const claims = { daily: periodKey("daily", saturday) };
    expect(chestState("daily", claims, [], [], saturday)).toBe("claimed");
    expect(chestState("daily", claims, [], [], new Date(2026, 11, 6, 9))).toBe(
      "claimable",
    );
  });
  it("opens the weekend chest on Saturday or Sunday with activity", () => {
    expect(chestState("weekend", {}, [], ["2026-12-05"], saturday)).toBe(
      "claimable",
    );
    expect(
      chestState("weekend", {}, [], ["2026-12-03"], new Date(2026, 11, 3, 12)),
    ).toBe("locked");
    expect(periodKey("weekend", saturday)).toBe(
      periodKey("weekend", new Date(2026, 11, 6, 12)),
    );
  });
  it("uses a shield to cover exactly one missed day", () => {
    const now = new Date(2026, 11, 7, 10);
    const days = activeDays(["2026-12-05"], [], []);
    expect(dayToShield(days, 1, now)).toBe("2026-12-06");
    expect(dayToShield(days, 0, now)).toBeNull();
    expect(dayToShield(["2026-12-04"], 1, now)).toBeNull();
  });
});
