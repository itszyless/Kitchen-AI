import { tokens } from "@/theme/tokens";
import { PropsWithChildren, useEffect, useRef, useState } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { T } from "./ui";

/** Thin circular progress used for Cal AI style summary cards. */
export function Ring({
  value,
  size = 96,
  stroke = 8,
  color,
  children,
}: PropsWithChildren<{
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
}>) {
  const c = useTheme();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.soft}
          strokeWidth={stroke}
          fill="none"
        />
        {clamped > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? c.primary}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - clamped)}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

/** Small light-gray card with a value, a label and a colored icon badge. */
export function StatCard({
  value,
  label,
  icon: Icon,
  tint,
}: {
  value: string | number;
  label: string;
  icon: LucideIcon;
  tint: string;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: 20,
        backgroundColor: c.surface,
        ...(c.dark ? { borderWidth: 1, borderColor: c.border } : null),
        ...tokens.shadow.card,
        padding: 14,
        gap: 10,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: tint + "22",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={17} color={tint} strokeWidth={2.2} />
      </View>
      <View style={{ gap: 0 }}>
        <T bold size={20} original>
          {String(value)}
        </T>
        <T muted size={13} numberOfLines={1}>
          {label}
        </T>
      </View>
    </View>
  );
}

export const metricTints = {
  calories: "#111113",
  protein: "#E0565B",
  time: "#E5A23A",
  pantry: "#3E8BE0",
  saved: "#E5A23A",
  cooked: "#4AA56C",
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Ring that animates from empty to its value once mounted. */
export function AnimatedRing({
  value,
  size = 180,
  stroke = 14,
  duration = 900,
  color,
  children,
}: PropsWithChildren<{
  value: number;
  size?: number;
  stroke?: number;
  duration?: number;
  color?: string;
}>) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, value)), {
      duration: reduced ? 0 : duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, duration, reduced, progress]);
  const props = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
    strokeOpacity: progress.value > 0.004 ? 1 : 0,
  }));
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.soft}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? c.primary}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={props}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Number that eases from its previous value to the new one. */
export function CountUp({
  value,
  duration = 700,
  format = (n: number) => Math.round(n).toLocaleString("en-US"),
  ...props
}: { value: number; duration?: number; format?: (n: number) => string } & Omit<
  Parameters<typeof T>[0],
  "children"
>) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(reduced ? value : 0);
  useEffect(() => {
    const start = Date.now();
    const origin = from.current;
    let frame = 0;
    const tick = () => {
      const t = reduced ? 1 : Math.min(1, (Date.now() - start) / duration);
      const next = origin + (value - origin) * (1 - Math.pow(1 - t, 3));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduced]);
  return (
    <T {...props} original>
      {format(shown)}
    </T>
  );
}
