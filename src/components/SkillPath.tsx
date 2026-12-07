import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import {
  Timer,
  Flame,
  Refrigerator,
  Sparkles,
  LucideIcon,
} from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { T } from "./ui";

type Stage = { label: string; icon: LucideIcon; color: string; level: number };

const stages: Stage[] = [
  { label: "Quick wins", icon: Timer, color: "#3FA36B", level: 0.34 },
  { label: "One-pan meals", icon: Flame, color: "#E5A23A", level: 0.54 },
  {
    label: "Cook from your fridge",
    icon: Refrigerator,
    color: "#3E8BE0",
    level: 0.76,
  },
  { label: "Your own twist", icon: Sparkles, color: "#E0565B", level: 1 },
];

const startFor = (skill: string) =>
  skill === "Confident" ? 2 : skill === "Comfortable" ? 1 : 0;

function Bar({
  stage,
  index,
  active,
  ahead,
  height,
}: {
  stage: Stage;
  index: number;
  active: boolean;
  ahead: boolean;
  height: number;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const grow = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    grow.value = withDelay(
      reduced ? 0 : 250 + index * 160,
      withTiming(1, {
        duration: reduced ? 0 : 650,
        easing: Easing.out(Easing.back(1.4)),
      }),
    );
  }, [grow, index, reduced]);
  const barStyle = useAnimatedStyle(() => ({
    height: Math.max(0, grow.value) * stage.level * height,
  }));
  const Icon = stage.icon;
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 8 }}>
      <View style={{ height, width: "100%", justifyContent: "flex-end" }}>
        <Animated.View
          style={[
            {
              width: "100%",
              borderRadius: 16,
              backgroundColor: active
                ? stage.color
                : stage.color + (ahead ? "2E" : "14"),
              alignItems: "center",
              paddingTop: 10,
              overflow: "hidden",
            },
            barStyle,
          ]}
        >
          <Icon
            size={20}
            color={active ? "#FFFFFF" : stage.color}
            strokeWidth={2.2}
          />
        </Animated.View>
      </View>
      <T
        size={12}
        bold={active || ahead}
        muted={!active && !ahead}
        numberOfLines={2}
        style={{
          textAlign: "center",
          minHeight: 32,
          color: active || ahead ? c.text : undefined,
        }}
      >
        {stage.label}
      </T>
    </View>
  );
}

/** A friendly, growing path of cooking stages that starts at the user's level. */
export function SkillPath({ skill }: { skill: string }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const start = startFor(skill);
  return (
    <View
      accessible
      accessibilityLabel={`Your cooking path starts with ${stages[start].label} and grows toward ${stages[3].label}.`}
      style={{
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: c.border,
        padding: 18,
        gap: 14,
      }}
    >
      <View style={{ gap: 2 }}>
        <T muted size={13}>
          Your cooking path
        </T>
        <T bold size={18}>
          {"Starting with " + stages[start].label.toLowerCase()}
        </T>
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
        {stages.map((s, i) => (
          <Bar
            key={s.label}
            stage={s}
            index={i}
            active={i === start}
            ahead={i > start}
            height={130}
          />
        ))}
      </View>
      <Animated.View
        entering={reduced ? undefined : FadeIn.delay(1100).duration(300)}
      >
        <T muted size={13}>
          {start === 0
            ? "Tonight’s picks favor your time and simpler recipes while you get started. Change your level anytime in settings."
            : "Tonight’s picks favor your time and what is already in your pantry. Change your level anytime in settings."}
        </T>
      </Animated.View>
    </View>
  );
}
