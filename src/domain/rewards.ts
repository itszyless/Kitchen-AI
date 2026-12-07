import { dayKey } from "./activity";
import type { DiaryEntry } from "./diary";

/**
 * Daily diamonds: small rewards for showing up, tracking and cooking.
 * Diamonds have no money value; they can only be spent on streak shields.
 */
export type ChestId = "daily" | "morning" | "evening" | "weekend";
export type Chest = {
  id: ChestId;
  title: string;
  task: string;
  reward: number;
};
export const chests: Chest[] = [
  {
    id: "daily",
    title: "Daily chest",
    task: "Open Kitchen AI today",
    reward: 5,
  },
  {
    id: "morning",
    title: "Morning boost",
    task: "Track food between 6:00 and 12:00",
    reward: 10,
  },
  {
    id: "evening",
    title: "Evening energy",
    task: "Track food between 18:00 and midnight",
    reward: 10,
  },
  {
    id: "weekend",
    title: "Weekend chest",
    task: "Track food or cook on Saturday or Sunday",
    reward: 25,
  },
];
export const SHIELD_PRICE = 60;
export const MAX_SHIELDS = 2;

/** The period a chest can be claimed in: a day, or a week for the weekend chest. */
export function periodKey(id: ChestId, now = new Date()) {
  if (id !== "weekend") return dayKey(now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return "week-" + dayKey(monday);
}

const hourOf = (iso?: string) => (iso ? new Date(iso).getHours() : -1);

export type ChestState = "claimable" | "claimed" | "locked";

export function chestState(
  id: ChestId,
  claims: Partial<Record<ChestId, string>>,
  diary: DiaryEntry[],
  cookedDays: string[],
  now = new Date(),
): ChestState {
  if (claims[id] === periodKey(id, now)) return "claimed";
  const today = dayKey(now);
  const loggedToday = diary.filter(
    (e) => e.day === today && e.at && dayKey(new Date(e.at)) === today,
  );
  if (id === "daily") return "claimable";
  if (id === "morning")
    return loggedToday.some((e) => hourOf(e.at) >= 6 && hourOf(e.at) < 12)
      ? "claimable"
      : "locked";
  if (id === "evening")
    return loggedToday.some((e) => hourOf(e.at) >= 18) ? "claimable" : "locked";
  const weekend = now.getDay() === 0 || now.getDay() === 6;
  return weekend && (loggedToday.length > 0 || cookedDays.includes(today))
    ? "claimable"
    : "locked";
}

/** Days that count toward the streak: cooking a recipe or tracking any food. */
export function activeDays(
  cookedDays: string[],
  diary: DiaryEntry[],
  shieldDays: string[],
) {
  return [
    ...new Set([...cookedDays, ...diary.map((e) => e.day), ...shieldDays]),
  ];
}

/**
 * If yesterday was missed but the day before was active, a shield covers
 * yesterday so the streak survives. Returns the day to cover, or null.
 */
export function dayToShield(days: string[], shields: number, now = new Date()) {
  if (shields <= 0) return null;
  const set = new Set(days);
  const at = (offset: number) => {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset,
      12,
    );
    return dayKey(d);
  };
  return !set.has(at(1)) && set.has(at(2)) ? at(1) : null;
}
