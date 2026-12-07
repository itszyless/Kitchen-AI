import { useEffect, useMemo } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

const colors = [
  "#3FA36B",
  "#E5A23A",
  "#3E8BE0",
  "#E0565B",
  "#F4C44E",
  "#8C6FE0",
];

type PieceSpec = {
  x: number;
  drift: number;
  delay: number;
  duration: number;
  color: string;
  w: number;
  h: number;
  round: boolean;
  spin: number;
};

/** Deterministic pseudo-random so the layout is stable between renders. */
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

function Piece({ p, height }: { p: PieceSpec; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      p.delay,
      withTiming(1, { duration: p.duration, easing: Easing.in(Easing.quad) }),
    );
  }, [t, p.delay, p.duration]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value > 0.85 ? (1 - t.value) / 0.15 : 1,
    transform: [
      { translateY: -40 + (height + 80) * t.value },
      { translateX: Math.sin(t.value * Math.PI * 3) * p.drift },
      { rotate: `${p.spin * t.value}deg` },
      { rotateX: `${t.value * 720}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: 0,
          left: p.x,
          width: p.w,
          height: p.h,
          borderRadius: p.round ? p.w / 2 : 2,
          backgroundColor: p.color,
        },
        style,
      ]}
    />
  );
}

/**
 * A one-time shower of colored pieces across the whole screen, about two
 * seconds long. Renders nothing when the user prefers reduced motion.
 */
export function Confetti({ count = 70 }: { count?: number }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const pieces = useMemo<PieceSpec[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const round = rand(i + 7) < 0.3;
        const w = 6 + Math.round(rand(i + 3) * 5);
        return {
          x: rand(i + 1) * width,
          drift: 10 + rand(i + 2) * 26,
          delay: rand(i + 4) * 450,
          duration: 1500 + rand(i + 5) * 900,
          color: colors[i % colors.length],
          w,
          h: round ? w : w * 1.9,
          round,
          spin: (rand(i + 6) - 0.5) * 900,
        };
      }),
    [count, width],
  );
  if (reduced) return null;
  return (
    <View
      style={{
        pointerEvents: "none",
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        overflow: "hidden",
      }}
    >
      {pieces.map((p, i) => (
        <Piece key={i} p={p} height={height} />
      ))}
    </View>
  );
}
