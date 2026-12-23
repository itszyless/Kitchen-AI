import { Skeleton } from "@/components/Skeleton";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Button, T } from "./ui";
import { useLanguage } from "@/i18n";
import { translateRecipe } from "@/services/ai/translation";
import { useAuth } from "@/services/supabase/AuthProvider";
import { router } from "expo-router";

export function useRecipeTranslation(id: string, texts: string[]) {
  const { session } = useAuth();
  const language = useLanguage((s) => s.language);
  const [original, setOriginal] = useState(false);
  const [result, setResult] = useState<{
    source: string;
    texts: string[];
  } | null>(null);
  const [failure, setFailure] = useState<{
    source: string;
    message: string;
  } | null>(null);
  const source = JSON.stringify(texts);
  useEffect(() => {
    if (!session || language === "en" || !id || original) return;
    let active = true;
    void translateRecipe(id, JSON.parse(source), language)
      .then((translated) => {
        if (active) setResult({ source, texts: translated });
      })
      .catch(() => {
        if (active)
          setFailure({
            source,
            message: "Translation is unavailable. Showing the original recipe.",
          });
      });
    return () => {
      active = false;
    };
  }, [id, source, language, original, session]);
  const translated = result?.source === source ? result.texts : null;
  const error = failure?.source === source ? failure.message : "";
  return {
    texts: language !== "en" && !original && translated ? translated : texts,
    control:
      language !== "en" && !session ? (
        <Button
          small
          secondary
          label="Create an account to translate recipes"
          onPress={() =>
            router.push({ pathname: "/auth", params: { mode: "register" } })
          }
        />
      ) : language !== "en" ? (
        <View style={{ gap: 8 }}>
          <Button
            small
            secondary
            label={original ? "Show translation" : "Show original"}
            onPress={() => setOriginal(!original)}
          />
          {!original && !translated ? (
            error ? (
              <T muted size={12}>
                {error}
              </T>
            ) : (
              <View style={{ gap: 8 }} accessibilityLabel="Translating recipe">
                <Skeleton width="85%" height={14} />
                <Skeleton width="60%" height={14} />
              </View>
            )
          ) : null}
          {!original && translated ? (
            <T muted size={12}>
              Translated with AI. Check the original if anything is unclear.
            </T>
          ) : null}
        </View>
      ) : null,
  };
}
