import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { translate } from "./translate";
import { isLanguage, languages as allLanguages, type Language } from "./languages";
import { dictionaries } from "./dictionaries";
export { translate } from "./translate";
export { languageName, isLanguage, type Language } from "./languages";

/** Languages with a dictionary in this build, English first. */
export const languages = languagesAll().filter((l) => l.code === "en" || dictionaries[l.code]);
function languagesAll() {
  return [...allLanguages];
}
export const isAvailable = (code: string): code is Language =>
  isLanguage(code) && (code === "en" || !!dictionaries[code]);

/** First device language the app supports, else English. */
export function deviceLanguage(): Language {
  try {
    for (const locale of getLocales()) {
      const code = locale.languageCode?.toLowerCase() ?? "";
      const mapped = code === "no" || code === "nn" ? "nb" : code;
      if (isAvailable(mapped)) return mapped;
    }
  } catch {
    // Locale detection is best effort.
  }
  return "en";
}

export const useLanguage = create<{
  language: Language;
  setLanguage: (language: Language) => void;
}>()(
  persist(
    (set) => ({ language: deviceLanguage(), setLanguage: (language) => set({ language }) }),
    {
      name: "cook-language",
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => {
        const saved = (persisted as { language?: string } | undefined)?.language;
        return { ...current, ...(saved && isAvailable(saved) ? { language: saved } : {}) };
      },
    },
  ),
);
export const useTranslate = () => {
  const language = useLanguage((s) => s.language);
  return (text: string) => translate(text, language);
};
