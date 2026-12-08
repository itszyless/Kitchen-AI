import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { SkeletonImage } from "@/components/Skeleton";
import { T } from "@/components/ui";
import { libraryDetails, libraryThumb, type LibraryRecipe } from "@/data/recipeLibrary";

/** Community recipe in a horizontal rail: photo, title, time and calories. */
export function LibraryRailCard({ recipe }: { recipe: LibraryRecipe }) {
  const kcal = libraryKcal(recipe);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Open " + recipe.title}
      onPress={() => router.push({ pathname: "/library/[id]", params: { id: recipe.id } })}
      style={({ pressed }) => ({
        width: 180,
        flexShrink: 0,
        gap: 10,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <SkeletonImage
        source={libraryThumb(recipe.image)}
        recyclingKey={recipe.id}
        cachePolicy="memory-disk"
        style={{ height: 140, width: "100%", borderRadius: 22 }}
        contentFit="cover"
      />
      <View style={{ gap: 3, paddingHorizontal: 2 }}>
        <T bold size={15} numberOfLines={2} original>
          {recipe.title}
        </T>
        <T muted size={13}>
          {[recipe.cuisine, recipe.minutes ? recipe.minutes + " min" : "", kcal ? kcal + " kcal" : ""]
            .filter(Boolean)
            .join(" · ")}
        </T>
      </View>
    </Pressable>
  );
}

/** Kcal per serving for a community recipe, or 0 when the estimate is too unsure. */
export function libraryKcal(recipe: LibraryRecipe) {
  const n = libraryDetails(recipe).nutrition;
  return n.coverage >= 0.6 && n.kcal >= 60 ? n.kcal : 0;
}
