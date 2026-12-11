import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { CookSheet } from "./CookSheet";
import { CountryFlag } from "./CountryFlag";
import { T } from "./ui";
import { languages, useLanguage, useTranslate } from "@/i18n";
import { useTheme } from "@/theme/useTheme";

export function LanguagePicker({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const c = useTheme();
  const t = useTranslate();
  const current = languages.find((l) => l.code === language) ?? languages[0];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Choose language")}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          alignSelf: "flex-end",
          flexDirection: "row",
          alignItems: "center",
          gap: compact ? 6 : 8,
          minHeight: 44,
          minWidth: 44,
          flexShrink: 0,
          justifyContent: "center",
          paddingHorizontal: compact ? 10 : 14,
          borderRadius: 24,
          backgroundColor: c.surface,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        })}
      >
        <CountryFlag code={current.region} width={22} />
        <T size={14} bold original>
          {current.code.toUpperCase()}
        </T>
        <ChevronDown size={compact ? 12 : 14} color={c.text} />
      </Pressable>
      <CookSheet visible={open} title={t("Language")} onClose={() => setOpen(false)}>
        <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
          {languages.map((item) => (
            <Pressable
              key={item.code}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              accessibilityState={{ selected: item.code === language }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setLanguage(item.code);
                setOpen(false);
              }}
              style={({ pressed }) => ({
                minHeight: 60,
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                borderBottomWidth: 1,
                borderColor: c.border,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <CountryFlag code={item.region} width={26} />
              <View style={{ flex: 1 }}>
                <T bold original>
                  {item.name}
                </T>
                {item.name !== item.english ? (
                  <T muted size={13} original>
                    {item.english}
                  </T>
                ) : null}
              </View>
              {item.code === language ? <Check size={22} color={c.text} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      </CookSheet>
    </>
  );
}
