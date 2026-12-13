import { Redirect, router } from "expo-router";
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
} from "expo-router/ui";
import { Pressable, View, StyleSheet } from "react-native";
import { NotebookText, ScanLine } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { T } from "@/components/ui";
import { AppIcon, AppIconName } from "@/components/app-icon";
function Tab({
  name,
  label,
  isFocused,
  onPress,
  ...props
}: TabTriggerSlotProps & {
  name: AppIconName | "diary";
  label: string;
}) {
  const c = useTheme();
  return (
    <Pressable
      {...props}
      onPress={(e) => {
        if (!isFocused) void Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        minHeight: 52,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {name === "diary" ? (
        <NotebookText
          size={24}
          color={isFocused ? c.text : c.muted}
          strokeWidth={isFocused ? 2.4 : 1.9}
        />
      ) : (
        <AppIcon
          name={name}
          filled={isFocused}
          size={24}
          color={isFocused ? c.text : c.muted}
        />
      )}
      <T
        size={11}
        style={{
          color: isFocused ? c.text : c.muted,
          fontWeight: isFocused ? "700" : "500",
        }}
      >
        {label}
      </T>
    </Pressable>
  );
}
export default function Layout() {
  const onboarded = useCook((s) => s.onboarded);
  const c = useTheme();
  const insets = useSafeAreaInsets();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <TabsShell c={c} bottom={insets.bottom} />;
}
function TabsShell({
  c,
  bottom,
}: {
  c: ReturnType<typeof useTheme>;
  bottom: number;
}) {
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.bg }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: c.surface,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: c.border,
            paddingBottom: Math.max(bottom, 8),
            paddingTop: 6,
            paddingHorizontal: 8,
          }}
        >
          <TabTrigger name="home" href="/" asChild>
            <Tab name="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="discover" href="/discover" asChild>
            <Tab name="recipes" label="Recipes" />
          </TabTrigger>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan food"
              onPress={() => {
                void Haptics.impactAsync(
                  Haptics.ImpactFeedbackStyle.Light,
                ).catch(() => {});
                router.push("/capture");
              }}
              style={({ pressed }) => ({
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: c.primary,
                alignItems: "center",
                justifyContent: "center",
                marginTop: -22,
                borderWidth: 4,
                borderColor: c.surface,
                transform: [{ scale: pressed ? 0.93 : 1 }],
                boxShadow: "0px 8px 20px rgba(0,0,0,0.20)",
              })}
            >
              <ScanLine size={25} color={c.onPrimary} strokeWidth={2.3} />
            </Pressable>
          </View>
          <TabTrigger name="diary" href="/diary" asChild>
            <Tab name="diary" label="Diary" />
          </TabTrigger>
          <TabTrigger name="pantry" href="/pantry" asChild>
            <Tab name="pantry" label="Pantry" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" style={{ display: "none" }} />
          <TabTrigger name="scan" href="/scan" style={{ display: "none" }} />
        </View>
      </TabList>
    </Tabs>
  );
}
