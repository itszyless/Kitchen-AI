import { SkeletonImage } from "@/components/Skeleton";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Bookmark, Clock, Flame, Beef, LucideIcon } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { Recipe } from "@/domain/types";
import { useTheme } from "@/theme/useTheme";
import { useCook } from "@/state/store";
import { tokens } from "@/theme/tokens";
import { Row, T, IconButton, Progress } from "./ui";
export function RecipeCard({
  recipe,
  score,
  compact = false,
  variant,
}: {
  recipe: Recipe;
  score?: number;
  compact?: boolean;
  variant?: "featured" | "rail" | "list";
}) {
  const c = useTheme();
  const saved = useCook((s) => s.saved.includes(recipe.id));
  const toggle = useCook((s) => s.toggleSaved);
  const kind = variant || (compact ? "list" : "featured");
  const open = () =>
    router.push({ pathname: "/recipe/[id]", params: { id: recipe.id } });
  const save = () => {
    toggle(recipe.id);
    void Haptics.selectionAsync().catch(() => {});
  };
  if (kind === "list")
    return (
      <Row
        style={{
          padding: 10,
          gap: 14,
          borderRadius: tokens.radius.lg,
          backgroundColor: c.surface,
          ...(c.dark ? { borderWidth: 1, borderColor: c.border } : null),
          ...tokens.shadow.card,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Open " + recipe.title}
          onPress={open}
        >
          <SkeletonImage
            source={recipe.image}
            style={{ width: 92, height: 92, borderRadius: 16 }}
            contentFit="cover"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Recipe " + recipe.title}
          onPress={open}
          style={{ flex: 1, gap: 5 }}
        >
          <T size={16} style={{ fontWeight: "700" }} numberOfLines={2}>
            {recipe.title}
          </T>
          <T muted size={12}>
            {[
              recipe.minutes + " min",
              recipe.calories > 0 ? recipe.calories + " kcal" : "",
              recipe.tags[0],
            ]
              .filter(Boolean)
              .join(" · ")}
          </T>
          {score ? (
            <T size={12} style={{ color: c.success, fontWeight: "700" }}>
              {score}% pantry match
            </T>
          ) : null}
          {recipe.source === "Community" ? (
            <T muted size={11}>
              Community
            </T>
          ) : null}
        </Pressable>
        <IconButton
          icon={Bookmark}
          active={saved}
          label={saved ? "Unsave " + recipe.title : "Save " + recipe.title}
          onPress={save}
        />
      </Row>
    );
  const meta = (
    <Row style={{ gap: 6, flexWrap: "wrap" }}>
      <MetaPill icon={Clock} label={`${recipe.minutes} min`} />
      {recipe.calories > 0 ? (
        <MetaPill icon={Flame} label={`${recipe.calories} kcal`} />
      ) : null}
      {recipe.protein > 0 ? (
        <MetaPill icon={Beef} label={`${recipe.protein} g protein`} />
      ) : null}
    </Row>
  );
  if (kind === "rail")
    return (
      <View style={{ width: 210, flexShrink: 0 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Open " + recipe.title}
          onPress={open}
          style={({ pressed }) => ({
            gap: 10,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          <SkeletonImage
            source={recipe.image}
            style={{ height: 150, width: "100%", borderRadius: 20 }}
            contentFit="cover"
          />
          <View style={{ gap: 3, paddingHorizontal: 2 }}>
            <T size={16} style={{ fontWeight: "700" }} numberOfLines={2}>
              {recipe.title}
            </T>
            <T muted size={13}>
              {recipe.minutes} min
              {recipe.calories > 0 ? ` · ${recipe.calories} kcal` : ""}
            </T>
          </View>
        </Pressable>
        <View style={{ position: "absolute", top: 10, right: 10 }}>
          <SaveButton saved={saved} title={recipe.title} onPress={save} />
        </View>
      </View>
    );
  return (
    <View
      style={{
        borderRadius: tokens.radius.lg,
        overflow: "hidden",
        backgroundColor: c.surface,
        ...(c.dark ? { borderWidth: 1, borderColor: c.border } : null),
        ...tokens.shadow.card,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Open " + recipe.title}
        onPress={open}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.985 : 1 }],
        })}
      >
        <SkeletonImage
          source={recipe.image}
          style={{ height: 220, width: "100%" }}
          contentFit="cover"
        />
        <View style={{ padding: 18, gap: 12 }}>
          <View style={{ gap: 4 }}>
            <T size={22} style={{ fontWeight: "800", letterSpacing: -0.4 }}>
              {recipe.title}
            </T>
            <T muted size={15} numberOfLines={2}>
              {recipe.subtitle}
            </T>
          </View>
          {meta}
          {score !== undefined ? (
            <View style={{ gap: 8 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T muted size={14}>
                  Pantry match
                </T>
                <T bold size={14} original>
                  {score + "%"}
                </T>
              </Row>
              <Progress value={score} />
            </View>
          ) : null}
        </View>
      </Pressable>
      <View style={{ position: "absolute", top: 12, right: 12 }}>
        <SaveButton saved={saved} title={recipe.title} onPress={save} />
      </View>
    </View>
  );
}
function MetaPill({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  const c = useTheme();
  return (
    <Row
      style={{
        gap: 5,
        backgroundColor: c.fill,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      <Icon size={14} color={c.text} strokeWidth={2} />
      <T size={13} style={{ fontWeight: "600" }}>
        {label}
      </T>
    </Row>
  );
}
function SaveButton({
  saved,
  title,
  onPress,
}: {
  saved: boolean;
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? "Unsave " + title : "Save " + title}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.94)",
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Bookmark
        size={19}
        color="#111113"
        fill={saved ? "#111113" : "none"}
        strokeWidth={2}
      />
    </Pressable>
  );
}
