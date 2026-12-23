import { Pressable, View } from "react-native";
import { Clock, Flame, Beef, LucideIcon } from "lucide-react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SkeletonImage } from "@/components/Skeleton";
import { Recipe } from "@/domain/types";
import { photoFor } from "@/lib/photo";
import { openCatalog } from "@/lib/recipe-meta";
import { tokens } from "@/theme/tokens";
import { useTranslate } from "@/i18n";
import { useLayout } from "@/theme/useLayout";
import { Scrim } from "./Scrim";
import { SaveButton } from "./recipe/FoodCard";
import { Row, T } from "./ui";

/** The day's recommendation: one large photo with the facts on top of it. */
export function RecipeCard({
  recipe,
  score,
  height = 380,
}: {
  recipe: Recipe;
  score?: number;
  height?: number;
}) {
  const t = useTranslate();
  const { wide } = useLayout();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const zoom = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <View style={[{ borderRadius: 28, height }, tokens.shadow.float]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("View recipe") + ": " + t(recipe.title)}
        onPress={() => openCatalog(recipe.id)}
        onPressIn={() => {
          if (!reduce) scale.set(withTiming(1.03, { duration: 260 }));
        }}
        onPressOut={() => scale.set(withSpring(1, tokens.motion.spring))}
        style={{
          flex: 1,
          borderRadius: 28,
          overflow: "hidden",
          backgroundColor: "#2A2B31",
        }}
      >
        <Animated.View style={[{ position: "absolute", inset: 0 }, zoom]}>
          <SkeletonImage
            source={photoFor(recipe.image, 700)}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            priority="high"
          />
        </Animated.View>
        <Scrim />
        <View
          style={{ flex: 1, justifyContent: "flex-end", padding: 20, gap: 12 }}
        >
          <View style={{ gap: 4 }}>
            <T bold size={28} style={{ color: "#FFFFFF" }}>
              {recipe.title}
            </T>
            <T
              size={15}
              numberOfLines={2}
              style={{ color: "rgba(255,255,255,0.86)" }}
            >
              {recipe.subtitle}
            </T>
          </View>
          <Row style={{ gap: 6, flexWrap: "wrap" }}>
            {score !== undefined && score > 0 ? (
              <PhotoPill label={`${score}% pantry match`} solid />
            ) : null}
            <PhotoPill icon={Clock} label={`${recipe.minutes} min`} />
            {recipe.calories > 0 ? (
              <PhotoPill icon={Flame} label={`${recipe.calories} kcal`} />
            ) : null}
            {wide && recipe.protein > 0 ? (
              <PhotoPill icon={Beef} label={`${recipe.protein} g protein`} />
            ) : null}
          </Row>
        </View>
      </Pressable>
      <View style={{ position: "absolute", top: 14, right: 14 }}>
        <SaveButton id={recipe.id} title={recipe.title} />
      </View>
    </View>
  );
}
function PhotoPill({
  icon: Icon,
  label,
  solid = false,
}: {
  icon?: LucideIcon;
  label: string;
  solid?: boolean;
}) {
  const color = solid ? "#111113" : "#FFFFFF";
  return (
    <Row
      style={{
        gap: 5,
        backgroundColor: solid ? "#FFFFFF" : "rgba(255,255,255,0.2)",
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      {Icon ? <Icon size={14} color={color} strokeWidth={2.2} /> : null}
      <T size={13} style={{ color, fontWeight: "600" }}>
        {label}
      </T>
    </Row>
  );
}
