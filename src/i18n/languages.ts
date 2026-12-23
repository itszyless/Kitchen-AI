/** Languages the interface is available in. Order is the picker order. */
export const languages = [
  { code: "en", name: "English", english: "English", region: "GB" },
  { code: "de", name: "Deutsch", english: "German", region: "DE" },
  { code: "es", name: "Español", english: "Spanish", region: "ES" },
  { code: "fr", name: "Français", english: "French", region: "FR" },
  { code: "it", name: "Italiano", english: "Italian", region: "IT" },
  { code: "pt", name: "Português", english: "Portuguese", region: "BR" },
  { code: "nl", name: "Nederlands", english: "Dutch", region: "NL" },
  { code: "pl", name: "Polski", english: "Polish", region: "PL" },
  { code: "tr", name: "Türkçe", english: "Turkish", region: "TR" },
  { code: "sv", name: "Svenska", english: "Swedish", region: "SE" },
  { code: "da", name: "Dansk", english: "Danish", region: "DK" },
  { code: "nb", name: "Norsk", english: "Norwegian", region: "NO" },
  { code: "fi", name: "Suomi", english: "Finnish", region: "FI" },
  { code: "cs", name: "Čeština", english: "Czech", region: "CZ" },
  { code: "sk", name: "Slovenčina", english: "Slovak", region: "SK" },
  { code: "hu", name: "Magyar", english: "Hungarian", region: "HU" },
  { code: "ro", name: "Română", english: "Romanian", region: "RO" },
  { code: "hr", name: "Hrvatski", english: "Croatian", region: "HR" },
  { code: "sl", name: "Slovenščina", english: "Slovenian", region: "SI" },
  { code: "bg", name: "Български", english: "Bulgarian", region: "BG" },
  { code: "el", name: "Ελληνικά", english: "Greek", region: "GR" },
  { code: "uk", name: "Українська", english: "Ukrainian", region: "UA" },
  { code: "ru", name: "Русский", english: "Russian", region: "RU" },
  { code: "ja", name: "日本語", english: "Japanese", region: "JP" },
  { code: "ko", name: "한국어", english: "Korean", region: "KR" },
  {
    code: "zh",
    name: "简体中文",
    english: "Chinese (Simplified)",
    region: "CN",
  },
  { code: "id", name: "Bahasa Indonesia", english: "Indonesian", region: "ID" },
  { code: "vi", name: "Tiếng Việt", english: "Vietnamese", region: "VN" },
  { code: "th", name: "ไทย", english: "Thai", region: "TH" },
  { code: "hi", name: "हिन्दी", english: "Hindi", region: "IN" },
] as const;
export type Language = (typeof languages)[number]["code"];
export const languageCodes = languages.map((l) => l.code) as Language[];
export const isLanguage = (code: string): code is Language =>
  (languageCodes as string[]).includes(code);
export const languageName = (code: Language) =>
  languages.find((l) => l.code === code)?.english ?? "English";
