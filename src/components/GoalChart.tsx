import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  ZoomIn,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { Flag } from "lucide-react-native";
import { crashProjection, projection } from "@/domain/goals";
import { useTheme } from "@/theme/useTheme";
import { T } from "./ui";

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const goalColors = {
  lose: "#3FA36B",
  gain: "#3E8BE0",
  maintain: "#E5A23A",
};

type Props = {
  fromKg: number;
  /** Target weight, or null for a maintenance goal. */
  toKg: number | null;
  /** Weeks until the target. Used for the date labels. */
  weeks: number | null;
  startedAt: number;
  color: string;
  label: (kg: number) => string;
  height?: number;
  /** Changing this key replays the drawing animation. */
  replayKey?: string | number;
  /** Adds a dashed crash-diet line for comparison (illustration only). */
  compare?: boolean;
};

const fmtDate = (ms: number, withDay = true) =>
  new Date(ms).toLocaleDateString(
    "en-US",
    withDay ? { month: "short", day: "numeric" } : { month: "short" },
  );

/** Smooth, hand-drawn feeling projection of the user's weight journey. */
export function GoalChart({
  fromKg,
  toKg,
  weeks,
  startedAt,
  color,
  label,
  height = 168,
  replayKey,
  compare = false,
}: Props) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const pad = { top: 34, bottom: 8, left: 8, right: 8 };
  const plotW = Math.max(1, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  const { line, area, length, start, end, crash } = useMemo(() => {
    const pts = projection(fromKg, toKg);
    const crashPts =
      compare && toKg !== null ? crashProjection(fromKg, toKg) : [];
    const values = [...pts, ...crashPts].map((p) => p.kg);
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const span = Math.max(hi - lo, 1.5);
    const mid = (hi + lo) / 2;
    const y = (kg: number) =>
      pad.top + plotH * (0.08 + 0.84 * (1 - (kg - (mid - span / 2)) / span));
    const toPath = (list: { t: number; kg: number }[]) => {
      const xy = list.map((p) => [pad.left + p.t * plotW, y(p.kg)] as const);
      let d = `M${xy[0][0]},${xy[0][1]}`;
      let len = 0;
      for (let i = 1; i < xy.length; i++) {
        const [x0, y0] = xy[i - 1];
        const [x1, y1] = xy[i];
        d += ` Q${x0},${y0} ${(x0 + x1) / 2},${(y0 + y1) / 2}`;
        len += Math.hypot(x1 - x0, y1 - y0);
      }
      const last = xy[xy.length - 1];
      d += ` T${last[0]},${last[1]}`;
      return { d, len, xy, last };
    };
    const main = toPath(pts);
    const a = `${main.d} L${main.last[0]},${height} L${main.xy[0][0]},${height} Z`;
    return {
      line: main.d,
      area: a,
      length: main.len + 4,
      start: main.xy[0],
      end: main.last,
      crash: crashPts.length ? toPath(crashPts) : null,
    };
  }, [fromKg, toKg, compare, plotW, plotH, height, pad.left, pad.top]);

  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!width) return;
    progress.value = 0;
    progress.value = withDelay(
      reduced ? 0 : 150,
      withTiming(1, {
        duration: reduced ? 0 : 1300,
        easing: Easing.inOut(Easing.cubic),
      }),
    );
  }, [width, replayKey, reduced, progress]);
  const lineProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.value),
  }));
  const crashProps = useAnimatedProps(() => ({
    strokeOpacity: Math.max(0, (progress.value - 0.2) / 0.8) * 0.9,
  }));
  const areaStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, (progress.value - 0.35) / 0.65),
  }));

  const endMs = weeks ? startedAt + weeks * 7 * 86400000 : null;
  const midMs = endMs ? (startedAt + endMs) / 2 : null;
  const endLabel = toKg === null ? label(fromKg) : label(toKg);

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: height + 26 }}
      accessible
      accessibilityLabel={
        toKg === null
          ? `Projection: keep your weight around ${label(fromKg)}`
          : `Projection: from ${label(fromKg)} today to ${endLabel}${
              endMs ? " around " + fmtDate(endMs) : ""
            }`
      }
    >
      {width ? (
        <>
          <Animated.View
            style={[{ position: "absolute", left: 0, top: 0 }, areaStyle]}
          >
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id="goalFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.28} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Path d={area} fill="url(#goalFill)" />
            </Svg>
          </Animated.View>
          <Svg
            width={width}
            height={height}
            style={{ position: "absolute", left: 0, top: 0 }}
          >
            {[0.33, 0.66].map((f) => (
              <Line
                key={f}
                x1={pad.left + plotW * f}
                x2={pad.left + plotW * f}
                y1={pad.top - 6}
                y2={height}
                stroke={c.border}
                strokeWidth={1}
                strokeDasharray="3 5"
              />
            ))}
            {crash ? (
              <AnimatedPath
                d={crash.d}
                stroke={c.muted}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray="2 7"
                fill="none"
                animatedProps={crashProps}
              />
            ) : null}
            <AnimatedPath
              d={line}
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={[length, length]}
              animatedProps={lineProps}
            />
          </Svg>
          <View
            style={{
              position: "absolute",
              left: start[0] - 7,
              top: start[1] - 7,
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: c.bg,
              borderWidth: 3,
              borderColor: color,
            }}
          />
          <Animated.View
            entering={reduced ? undefined : ZoomIn.delay(1350).duration(260)}
            style={{
              position: "absolute",
              left: end[0] - 9,
              top: end[1] - 9,
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: color,
              borderWidth: 3,
              borderColor: c.bg,
            }}
          />
          <Animated.View
            entering={reduced ? undefined : FadeIn.delay(1400).duration(300)}
            style={{
              position: "absolute",
              right: 0,
              top: Math.max(0, Math.min(end[1] - 44, height - 60)),
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              backgroundColor: color,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Flag size={13} color="#FFFFFF" strokeWidth={2.6} />
            <T bold size={13} original style={{ color: "#FFFFFF" }}>
              {endLabel}
            </T>
          </Animated.View>
          <Animated.View
            entering={reduced ? undefined : FadeIn.delay(200).duration(300)}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              backgroundColor: c.bg,
              borderWidth: 1.5,
              borderColor: c.border,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <T bold size={13} original>
              {label(fromKg)}
            </T>
          </Animated.View>
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: height + 8,
              flexDirection: "row",
              justifyContent: "space-between",
            }}
          >
            <T muted size={12}>
              Today
            </T>
            {midMs ? (
              <T muted size={12} original>
                {fmtDate(midMs, false)}
              </T>
            ) : (
              <T muted size={12}>
                Every week
              </T>
            )}
            <T muted size={12} original>
              {endMs ? fmtDate(endMs) : "Ongoing"}
            </T>
          </View>
        </>
      ) : null}
    </View>
  );
}
