import { PropsWithChildren } from "react";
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
        backgroundColor: c.bg,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: c.border,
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
