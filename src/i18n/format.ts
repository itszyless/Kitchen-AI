import { useLanguage } from "./index";
import type { Language } from "./languages";

const numbers = new Map<Language, Intl.NumberFormat>();
const weekdays = new Map<string, Intl.DateTimeFormat>();

/** 1100 becomes "1,100", "1.100" or "1 100", depending on the language. */
export function formatNumber(value: number, language: Language) {
  const rounded = Math.round(value) || 0;
  try {
    let format = numbers.get(language);
    if (!format)
      numbers.set(language, (format = new Intl.NumberFormat(language)));
    return format.format(rounded);
  } catch {
    return String(rounded);
  }
}

const decimals = new Map<string, Intl.NumberFormat>();

/** 70.5 becomes "70.5" or "70,5", depending on the language. */
export function formatDecimal(
  value: number,
  language: Language,
  maxDigits = 1,
  minDigits = 0,
) {
  try {
    const id = `${language}/${maxDigits}/${minDigits}`;
    let format = decimals.get(id);
    if (!format)
      decimals.set(
        id,
        (format = new Intl.NumberFormat(language, {
          minimumFractionDigits: minDigits,
          maximumFractionDigits: maxDigits,
        })),
      );
    return format.format(value);
  } catch {
    const fixed = value.toFixed(maxDigits);
    return minDigits ? fixed : String(Number(fixed));
  }
}

/** Weekday name for a "2026-12-23" key, or the fallback where Intl is missing. */
export function weekdayName(
  key: string,
  language: Language,
  width: "short" | "long",
  fallback: string,
) {
  try {
    const id = language + width;
    let format = weekdays.get(id);
    if (!format)
      weekdays.set(
        id,
        (format = new Intl.DateTimeFormat(language, {
          weekday: width,
          timeZone: "UTC",
        })),
      );
    const name = format.format(new Date(key + "T12:00:00Z")).replace(/\.$/, "");
    return name[0].toLocaleUpperCase(language) + name.slice(1);
  } catch {
    return fallback;
  }
}

export function useFormat() {
  const language = useLanguage((s) => s.active);
  return {
    number: (value: number) => formatNumber(value, language),
    weekday: (key: string, width: "short" | "long", fallback: string) =>
      weekdayName(key, language, width, fallback),
  };
}
