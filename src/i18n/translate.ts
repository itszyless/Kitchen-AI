import { dictionaries } from "./dictionaries";
import type { Language } from "./languages";
export type { Language } from "./languages";

type Template = {
  pattern: RegExp;
  slots: number[];
  value: string;
  loose: boolean;
  joined: boolean;
};
const templates = new Map<Language, Template[]>();
const cache = new Map<Language, Map<string, string>>();

/** Keys like "{0} servings" become patterns that match "4 servings". */
function templatesFor(language: Language): Template[] {
  const existing = templates.get(language);
  if (existing) return existing;
  const dictionary = dictionaries[language] ?? {};
  const list: Template[] = [];
  for (const [key, value] of Object.entries(dictionary)) {
    if (!/\{\d\}/.test(key)) continue;
    const slots: number[] = [];
    const source = key
      .split(/(\{\d\})/)
      .map((part) => {
        const slot = part.match(/^\{(\d)\}$/);
        if (!slot) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        slots.push(Number(slot[1]));
        return "(.+?)";
      })
      .join("");
    // "{0} ingredients" must not turn "Gather your ingredients" into a
    // half-translated sentence: templates with little fixed text only take
    // slots that hold a number.
    const words = key
      .replace(/\{\d\}/g, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => /[A-Za-z]{2}/.test(w));
    list.push({
      pattern: new RegExp(`^${source}$`),
      slots,
      value,
      loose: words.length >= 2,
      joined: key.includes(" · "),
    });
  }
  // Templates with more literal text are more specific and win.
  list.sort((a, b) => b.pattern.source.length - a.pattern.source.length);
  templates.set(language, list);
  return list;
}

function lookup(key: string, language: Language): string | undefined {
  const dictionary = dictionaries[language];
  if (!dictionary) return undefined;
  const exact = dictionary[key];
  if (exact) return exact;
  const joined = key.includes(" · ");
  for (const t of templatesFor(language)) {
    // "2 servings · 20 min" is translated part by part below, not as one slot.
    if (joined && !t.joined) continue;
    const match = key.match(t.pattern);
    if (!match) continue;
    if (!t.loose && match.slice(1).some((part) => !/\d/.test(part))) continue;
    let out = t.value;
    t.slots.forEach((slot, i) => {
      const part = match[i + 1];
      out = out.replace(`{${slot}}`, dictionary[part] ?? part);
    });
    return out;
  }
  if (key.includes(" · ")) {
    const parts = key.split(" · ");
    const translated = parts.map((p) => lookup(p, language) ?? p);
    if (translated.some((p, i) => p !== parts[i]))
      return translated.join(" · ");
  }
  return undefined;
}

export function translate(text: string, language: Language): string {
  if (language === "en" || !text) return text;
  const key = text.replace(/\s+/g, " ").trim();
  if (!key || !/[A-Za-z]/.test(key)) return text;
  let memo = cache.get(language);
  if (!memo) cache.set(language, (memo = new Map()));
  let value = memo.get(key);
  if (value === undefined) {
    value = lookup(key, language) ?? key;
    if (memo.size > 4000) memo.clear();
    memo.set(key, value);
  }
  if (value === key) return text;
  return `${text.startsWith(" ") ? " " : ""}${value}${text.endsWith(" ") ? " " : ""}`;
}
