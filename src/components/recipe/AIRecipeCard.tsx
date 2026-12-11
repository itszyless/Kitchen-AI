import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { T } from "@/components/ui";
import type { AIRecipe } from "@/state/ai-recipes";
import { useTheme } from "@/theme/useTheme";

const tints = [
  ["#FFE8C7", "#B5562C"],
  ["#DDF3E4", "#2E7D4F"],
  ["#E3E8FF", "#3D4FB8"],
  ["#FFE0EA", "#B23A62"],
] as const;

/** AI recipe in a horizontal rail. AI recipes have no photo, so a tinted tile stands in. */
export function AIRecipeCard({ recipe, index = 0 }: { recipe: AIRecipe; index?: number }) {
  const c = useTheme();
  const [bg, fg] = tints[index % tints.length];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Open " + recipe.title}
      onPress={() => router.push({ pathname: "/ai/[id]", params: { id: recipe.id } })}
      style={({ pressed }) => ({ width: 180, flexShrink: 0, gap: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <View
        style={{
          height: 140,
          borderRadius: 22,
          backgroundColor: c.dark ? "#26222E" : bg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Sparkles size={40} color={c.dark ? "#F5D58A" : fg} strokeWidth={1.5} />
      </View>
      <View style={{ gap: 3, paddingHorizontal: 2 }}>
        <T bold size={15} numberOfLines={2} original>
          {recipe.title}
        </T>
        <T muted size={13}>
          {[recipe.minutes + " min", recipe.nutrition ? recipe.nutrition.kcal + " kcal" : ""].filter(Boolean).join(" · ")}
        </T>
      </View>
    </Pressable>
  );
}
