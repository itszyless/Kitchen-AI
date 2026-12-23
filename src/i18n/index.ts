import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { translate } from "./translate";
import {
  isLanguage,
  languages as allLanguages,
  type Language,
} from "./languages";
import { dictionaryLanguages, loadDictionary } from "./dictionaries";
export { translate } from "./translate";
export { languageName, isLanguage, type Language } from "./languages";

const available = new Set<string>(["en", ...dictionaryLanguages]);
/** Languages with a dictionary in this build, English first. */
export const languages = [...allLanguages].filter((l) => available.has(l.code));
export const isAvailable = (code: string): code is Language =>
  isLanguage(code) && available.has(code);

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
  /** The language whose dictionary is in memory. Text renders in this one. */
  active: Language;
  /** False until the first dictionary has loaded or failed. */
  ready: boolean;
  setLanguage: (language: Language) => void;
}>()(
  persist(
    (set) => ({
      language: deviceLanguage(),
      active: "en",
      ready: false,
      setLanguage: (language) => {
        set({ language });
        void activate(language);
      },
    }),
    {
      name: "cook-language",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ language: s.language }),
      merge: (persisted, current) => {
        const saved = (persisted as { language?: string } | undefined)
          ?.language;
        return {
          ...current,
          ...(saved && isAvailable(saved) ? { language: saved } : {}),
        };
      },
      onRehydrateStorage: () => () => {
        // Runs after hydration, also when storage could not be read.
        queueMicrotask(() => void activate(useLanguage.getState().language));
      },
    },
  ),
);

async function activate(language: Language) {
  try {
    await loadDictionary(language);
    if (useLanguage.getState().language === language)
      useLanguage.setState({ active: language, ready: true });
  } catch {
    // Offline without this dictionary: the app stays usable in the last language.
    useLanguage.setState({ ready: true });
  }
}

export const useTranslate = () => {
  const language = useLanguage((s) => s.active);
  return (text: string) => translate(text, language);
};
