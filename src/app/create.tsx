import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import * as Haptics from "@/services/haptics";
import { ChefHat, Sparkles, Trash2 } from "lucide-react-native";
import {
  Back,
  Button,
  Chip,
  Field,
  Group,
  IconButton,
  ListRow,
  Row,
  Screen,
  T,
} from "@/components/ui";
import { UndoBar } from "@/components/UndoBar";
import { Skeleton } from "@/components/Skeleton";
import { createRecipe } from "@/services/ai/create";
import { useAuth } from "@/services/supabase/AuthProvider";
import { type AIRecipe, useAIRecipes } from "@/state/ai-recipes";
import { useCook } from "@/state/store";
import { ingredientById } from "@/data/catalog";
import { useTranslate } from "@/i18n";
import { useTheme } from "@/theme/useTheme";

const ideas = [
  "Quick dinner",
  "High protein",
  "Comfort food",
  "Light and fresh",
  "One pot",
  "Something sweet",
  "Kid friendly",
  "Meal prep for the week",
];
const thinking = [
  "Checking your pantry…",
  "Respecting your allergies and diet…",
  "Balancing flavours…",
  "Writing clear steps…",
  "Estimating calories and macros…",
];

export default function Create() {
  const c = useTheme();
  const t = useTranslate();
  const { session } = useAuth();
  const pantry = useCook((s) => s.pantry);
  const saved = useAIRecipes((s) => s.recipes);
  const remove = useAIRecipes((s) => s.remove);
  const restore = useAIRecipes((s) => s.restore);
  const [request, setRequest] = useState("");
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [line, setLine] = useState(0);
  const [deleted, setDeleted] = useState<AIRecipe | null>(null);
  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 6000);
    return () => clearTimeout(timer);
  }, [deleted]);
  useEffect(() => {
    if (!busy) return;
    const interval = setInterval(
      () => setLine((n) => (n + 1) % thinking.length),
      1800,
    );
    return () => clearInterval(interval);
  }, [busy]);
  const names = pantry.map(
    (i) => ingredientById[i.ingredientId]?.name ?? i.name,
  );
  const create = async () => {
    setBusy(true);
    setLine(0);
    setError("");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => {},
    );
    try {
      const recipe = await createRecipe(request, extra.split(/[,\n]/));
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
      router.push({ pathname: "/ai/[id]", params: { id: recipe.id } });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "The recipe could not be created. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const canCreate = !!(names.length || extra.trim() || request.trim());
  return (
    <Screen
      style={{ gap: 20 }}
      overlay={
        deleted ? (
          <View style={{ width: "100%", maxWidth: 420, marginBottom: 78 }}>
            <UndoBar
              message="Item removed"
              onUndo={() => {
                restore(deleted);
                setDeleted(null);
              }}
            />
          </View>
        ) : null
      }
      footer={
        session ? (
          <Button
            icon={Sparkles}
            label={busy ? "Creating your recipe…" : "Create my recipe"}
            disabled={busy || !canCreate}
            onPress={() => void create()}
          />
        ) : (
          <Button
            label="Create an account to use AI recipes"
            onPress={() =>
              router.push({ pathname: "/auth", params: { mode: "register" } })
            }
          />
        )
      }
    >
      <Back title="AI chef" />
      <View style={{ gap: 8 }}>
        <T bold size={32} style={{ letterSpacing: -0.8, lineHeight: 38 }}>
          What should we cook?
        </T>
        <T muted size={16}>
          A new recipe from what you have, written for your diet, allergies,
          time and skill.
        </T>
      </View>
      {busy ? (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={{ gap: 16, paddingVertical: 8 }}
        >
          <Row style={{ gap: 10 }}>
            <Sparkles size={20} color={c.text} />
            <Animated.View key={line} entering={FadeInDown.duration(260)}>
              <T bold size={17}>
                {thinking[line]}
              </T>
            </Animated.View>
          </Row>
          <Skeleton width="100%" height={180} radius={24} />
          <Skeleton width="70%" height={22} />
          <Skeleton width="45%" height={16} />
        </Animated.View>
      ) : (
        <>
          <View style={{ gap: 10 }}>
            <T bold size={17}>
              Any wishes?
            </T>
            <Field
              value={request}
              onChangeText={setRequest}
              placeholder={t("e.g. something spicy with rice")}
              maxLength={300}
            />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {ideas.map((idea) => {
                const on = request === t(idea);
                return (
                  <Chip
                    key={idea}
                    label={idea}
                    selected={on}
                    onPress={() => setRequest(on ? "" : t(idea))}
                  />
                );
              })}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T bold size={17}>
                From your pantry
              </T>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/pantry")}
                hitSlop={8}
              >
                <T muted size={14}>
                  Edit
                </T>
              </Pressable>
            </Row>
            {names.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {names.slice(0, 18).map((n, i) => (
                  <View
                    key={i}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: c.surface,
                    }}
                  >
                    <T size={13}>{n}</T>
                  </View>
                ))}
                {names.length > 18 ? (
                  <T muted size={13} style={{ alignSelf: "center" }}>
                    {"+" + (names.length - 18)}
                  </T>
                ) : null}
              </View>
            ) : (
              <T muted size={14}>
                Your pantry is empty. Type a few ingredients below or scan your
                fridge.
              </T>
            )}
            <Field
              value={extra}
              onChangeText={setExtra}
              placeholder={t("Also use… (comma separated)")}
              maxLength={400}
            />
          </View>
          {error ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <T
                size={14}
                accessibilityRole="alert"
                style={{ color: c.danger }}
              >
                {error}
              </T>
            </Animated.View>
          ) : null}
          {saved.length ? (
            <Group title="Your AI recipes">
              {saved.map((r) => (
                <ListRow
                  key={r.id}
                  icon={ChefHat}
                  title={r.title}
                  original
                  body={[
                    r.minutes + " min",
                    r.nutrition ? r.nutrition.kcal + " kcal" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  onPress={() =>
                    router.push({ pathname: "/ai/[id]", params: { id: r.id } })
                  }
                  action={
                    <IconButton
                      icon={Trash2}
                      label={t("Delete recipe") + ": " + r.title}
                      onPress={() => {
                        remove(r.id);
                        setDeleted(r);
                      }}
                    />
                  }
                />
              ))}
            </Group>
          ) : null}
          <T muted size={12}>
            To write your recipe, your pantry, wish, diet, allergies, dislikes,
            time, skill and household size are sent to our AI provider. We don’t
            store the request; the recipe is saved on this device.
          </T>
          <T muted size={12}>
            AI recipes are suggestions. Check ingredient labels and cooking
            temperatures, especially for allergies.
          </T>
        </>
      )}
    </Screen>
  );
}
