import { useEffect, useState } from "react";
import { Redirect, router, usePathname } from "expo-router";
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
} from "expo-router/ui";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import {
  NotebookText,
  ScanLine,
  Settings,
  ShoppingBasket,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "@/services/haptics";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { tokens } from "@/theme/tokens";
import { SidebarInset, TabBarInset, isDesktopWidth } from "@/theme/useLayout";
import { Row, T, Tap } from "@/components/ui";
import { AppIcon, AppIconName } from "@/components/app-icon";
import { Brand } from "@/components/Brand";
import { DiamondCount } from "@/components/Diamonds";
import { GlassSurface } from "@/components/glass-surface";
import { Streak } from "@/components/streak";
import { useTranslate } from "@/i18n";

const tabs = [
  { name: "home", href: "/", icon: "home", label: "Home" },
  { name: "discover", href: "/discover", icon: "recipes", label: "Recipes" },
  { name: "diary", href: "/diary", icon: "diary", label: "Diary" },
  { name: "pantry", href: "/pantry", icon: "pantry", label: "Pantry" },
  { name: "profile", href: "/profile", icon: "profile", label: "Profile" },
] as const;
const BAR = 64;

const openScanner = () => {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  router.push("/capture");
};

function TabIcon({
  icon,
  focused,
}: {
  icon: AppIconName | "diary";
  focused: boolean;
}) {
  const c = useTheme();
  const color = focused ? c.text : c.muted;
  return icon === "diary" ? (
    <NotebookText size={23} color={color} strokeWidth={focused ? 2.4 : 1.9} />
  ) : (
    <AppIcon name={icon} filled={focused} size={23} color={color} />
  );
}

function Tab({
  icon,
  label,
  desktop,
  isFocused = false,
  onPress,
  ...props
}: TabTriggerSlotProps & {
  icon: AppIconName | "diary";
  label: string;
  desktop: boolean;
}) {
  const c = useTheme();
  const t = useTranslate();
  const shared = {
    ...props,
    accessibilityRole: "tab" as const,
    accessibilityLabel: t(label),
    accessibilityState: { selected: isFocused },
    onPress: (e: Parameters<NonNullable<typeof onPress>>[0]) => {
      if (!isFocused) void Haptics.selectionAsync().catch(() => {});
      onPress?.(e);
    },
  };
  if (desktop)
    return (
      <Pressable
        {...shared}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          minHeight: 48,
          paddingHorizontal: 14,
          borderRadius: 16,
          backgroundColor: isFocused ? c.soft : "transparent",
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <TabIcon icon={icon} focused={isFocused} />
        <T
          size={16}
          style={{
            color: isFocused ? c.text : c.muted,
            fontWeight: isFocused ? "700" : "500",
          }}
        >
          {label}
        </T>
      </Pressable>
    );
  return (
    <Pressable
      {...shared}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        height: BAR,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <TabIcon icon={icon} focused={isFocused} />
      <T
        size={10.5}
        numberOfLines={1}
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

function SideLink({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        minHeight: 44,
        paddingHorizontal: 14,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon size={20} color={c.muted} strokeWidth={1.9} />
      <T size={15} style={{ color: c.muted, fontWeight: "500" }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Soft pill that slides to the selected tab. */
function Indicator({ width }: { width: number }) {
  const c = useTheme();
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const index = Math.max(
    0,
    tabs.findIndex((tab) => tab.href === pathname),
  );
  const x = useSharedValue(index);
  useEffect(() => {
    x.set(
      reduce
        ? index
        : withSpring(index, { damping: 20, stiffness: 240, mass: 0.8 }),
    );
  }, [index, reduce, x]);
  const tab = width / tabs.length;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() * tab }],
  }));
  if (!width) return null;
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          pointerEvents: "none",
          top: 6,
          bottom: 6,
          left: 8,
          width: tab,
          borderRadius: 26,
          backgroundColor: c.dark
            ? "rgba(255,255,255,0.10)"
            : "rgba(17,17,19,0.06)",
        },
        style,
      ]}
    />
  );
}

export default function Layout() {
  const onboarded = useCook((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <TabsShell />;
}

function TabsShell() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const desktop = isDesktopWidth(useWindowDimensions().width);
  const [barWidth, setBarWidth] = useState(0);
  const bottom = Math.max(insets.bottom, 12);
  const triggers = tabs.map((tab) => (
    <TabTrigger key={tab.name} name={tab.name} asChild>
      <Tab icon={tab.icon} label={tab.label} desktop={desktop} />
    </TabTrigger>
  ));
  return (
    <TabBarInset value={desktop ? 0 : BAR + bottom}>
      <SidebarInset value={desktop ? tokens.layout.sidebar : 0}>
        <Tabs
          style={{
            flex: 1,
            backgroundColor: c.bg,
            flexDirection: desktop ? "row-reverse" : "column",
          }}
        >
          <TabSlot style={{ flex: 1 }} />
          {/* The router reads its tabs from this list; the visible bars below use them by name. */}
          <TabList style={{ display: "none" }}>
            {tabs.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
            ))}
          </TabList>
          {desktop ? (
            <View
              style={{
                flexDirection: "column",
                justifyContent: "flex-start",
                width: tokens.layout.sidebar,
                paddingHorizontal: 16,
                paddingTop: 28,
                paddingBottom: 20,
                gap: 6,
                backgroundColor: c.surface,
                borderRightWidth: 1,
                borderColor: c.border,
              }}
            >
              <View style={{ paddingHorizontal: 10, paddingBottom: 22 }}>
                <Brand width={150} />
              </View>
              {triggers}
              <Tap
                onPress={openScanner}
                containerStyle={{ marginTop: 16 }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  minHeight: 50,
                  borderRadius: 25,
                  backgroundColor: c.primary,
                }}
              >
                <ScanLine size={20} color={c.onPrimary} strokeWidth={2.2} />
                <T bold size={16} style={{ color: c.onPrimary }}>
                  Scan food
                </T>
              </Tap>
              <View style={{ flex: 1 }} />
              <SideLink
                icon={ShoppingBasket}
                label="Shopping list"
                onPress={() => router.push("/shopping")}
              />
              <SideLink
                icon={Settings}
                label="Settings"
                onPress={() => router.push("/settings")}
              />
              <Row style={{ gap: 8, paddingHorizontal: 10, paddingTop: 8 }}>
                <DiamondCount />
                <Streak />
              </Row>
            </View>
          ) : (
            <View
              style={{
                position: "absolute",
                pointerEvents: "box-none",
                left: 0,
                right: 0,
                bottom,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                width: "100%",
                maxWidth: 560,
                marginHorizontal: "auto",
              }}
            >
              <GlassSurface
                onLayout={(e) => setBarWidth(e.nativeEvent.layout.width - 16)}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  paddingHorizontal: 8,
                  borderRadius: BAR / 2,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: c.border,
                  ...tokens.shadow.float,
                }}
              >
                <Indicator width={barWidth} />
                {triggers}
              </GlassSurface>
              <Tap
                accessibilityLabel="Scan food"
                scaleTo={0.9}
                onPress={openScanner}
                style={{
                  width: BAR,
                  height: BAR,
                  borderRadius: BAR / 2,
                  backgroundColor: c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  ...tokens.shadow.float,
                }}
              >
                <ScanLine size={26} color={c.onPrimary} strokeWidth={2.2} />
              </Tap>
            </View>
          )}
        </Tabs>
      </SidebarInset>
    </TabBarInset>
  );
}
