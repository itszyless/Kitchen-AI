import { useColorScheme } from "react-native";
import { useCook } from "@/state/store";
import { palettes } from "./tokens";

// Stable objects, so a theme read never causes a re-render by itself.
const light = { ...palettes.light, dark: false };
const dark = { ...palettes.dark, dark: true };
export type Theme = typeof light;

export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = useCook((s) => s.theme);
  return preference === "dark" || (preference === "system" && system === "dark")
    ? dark
    : light;
}
