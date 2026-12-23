import { useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import * as Haptics from "@/services/haptics";
import { ArrowUp, Sparkles } from "lucide-react-native";
import { Button, Field, Row, T } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
import { askChef, type ChefTurn } from "@/services/ai/chef";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTranslate } from "@/i18n";
import type { CookRecipe } from "@/domain/cook-recipe";
import { useTheme } from "@/theme/useTheme";

const recipeQuestions = [
  "What can I prepare ahead?",
  "How do I make it lighter?",
  "What goes well with this?",
  "How long does it keep?",
];
const stepQuestions = [
  "How do I know it’s done?",
  "What heat should I use?",
  "I don’t have one of these. What now?",
  "Something went wrong. Can I fix it?",
];

/** Questions about a recipe, answered by AI in the app language. */
export function AskChef({
  recipe,
  step,
  compact = false,
}: {
  recipe: CookRecipe;
  /** Current step while cooking; answers then focus on it. */
  step?: number;
  compact?: boolean;
}) {
  const c = useTheme();
  const t = useTranslate();
  const { session } = useAuth();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ChefTurn[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const request = useRef(0);
  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    const id = ++request.current;
    setBusy(q);
    setError("");
    setQuestion("");
    void Haptics.selectionAsync().catch(() => {});
    try {
      const a = await askChef(recipe, q, turns, step);
      if (id !== request.current) return;
      setTurns((list) => [...list, { q, a }].slice(-6));
    } catch (e) {
      if (id !== request.current) return;
      setError(
        e instanceof Error ? e.message : "The chef could not answer right now.",
      );
      setQuestion(q);
    } finally {
      if (id === request.current) setBusy(null);
    }
  };
  const suggestions = step === undefined ? recipeQuestions : stepQuestions;
  return (
    <View
      style={{
        gap: 14,
        borderRadius: 24,
        padding: compact ? 0 : 18,
        backgroundColor: compact ? "transparent" : c.surface,
      }}
    >
      {compact ? (
        <T muted size={14}>
          Stuck on this step? Just ask.
        </T>
      ) : (
        <Row style={{ gap: 10 }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: c.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={17} color={c.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <T bold size={17}>
              Ask the chef
            </T>
            <T muted size={13}>
              {step === undefined
                ? "Questions about this recipe"
                : "Stuck on this step? Just ask."}
            </T>
          </View>
        </Row>
      )}
      {!session ? (
        <Button
          label="Create an account to ask the chef"
          onPress={() =>
            router.push({ pathname: "/auth", params: { mode: "register" } })
          }
        />
      ) : (
        <>
          {turns.map((turn, n) => (
            <Animated.View
              key={n}
              entering={FadeInDown.duration(220)}
              style={{ gap: 8 }}
            >
              <View
                style={{
                  alignSelf: "flex-end",
                  maxWidth: "85%",
                  backgroundColor: c.primary,
                  borderRadius: 18,
                  borderBottomRightRadius: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                }}
              >
                <T size={15} original style={{ color: c.onPrimary }}>
                  {turn.q}
                </T>
              </View>
              <View
                style={{
                  alignSelf: "flex-start",
                  maxWidth: "92%",
                  backgroundColor: c.soft,
                  borderRadius: 18,
                  borderBottomLeftRadius: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                }}
              >
                <T size={15} original style={{ lineHeight: 21 }}>
                  {turn.a}
                </T>
              </View>
            </Animated.View>
          ))}
          {busy ? (
            <Animated.View
              entering={FadeInDown.duration(220)}
              style={{ gap: 8 }}
            >
              <View
                style={{
                  alignSelf: "flex-end",
                  maxWidth: "85%",
                  backgroundColor: c.primary,
                  borderRadius: 18,
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                }}
              >
                <T size={15} original style={{ color: c.onPrimary }}>
                  {busy}
                </T>
              </View>
              <View
                style={{ gap: 6, padding: 4 }}
                accessibilityLabel={t("The chef is thinking")}
              >
                <Skeleton width="80%" height={13} />
                <Skeleton width="55%" height={13} />
              </View>
            </Animated.View>
          ) : null}
          {!turns.length && !busy ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  accessibilityRole="button"
                  onPress={() => void ask(t(s))}
                  style={({ pressed }) => ({
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 999,
                    backgroundColor: c.soft,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  })}
                >
                  <T size={14} style={{ fontWeight: "600" }}>
                    {s}
                  </T>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {error ? (
            <T size={14} accessibilityRole="alert">
              {error}
            </T>
          ) : null}
          <Row style={{ gap: 8 }}>
            <Field
              value={question}
              onChangeText={setQuestion}
              placeholder={t("Ask anything about this recipe")}
              returnKeyType="send"
              maxLength={500}
              onSubmitEditing={() => void ask(question)}
              style={{ flex: 1 }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("Send question")}
              disabled={!question.trim() || !!busy}
              onPress={() => void ask(question)}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: 24,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: question.trim() && !busy ? c.primary : c.soft,
                transform: [{ scale: pressed ? 0.92 : 1 }],
              })}
            >
              <ArrowUp
                size={22}
                color={question.trim() && !busy ? c.onPrimary : c.muted}
              />
            </Pressable>
          </Row>
          <T muted size={12}>
            AI answers can be wrong. Never rely on them for allergies.
          </T>
        </>
      )}
    </View>
  );
}
