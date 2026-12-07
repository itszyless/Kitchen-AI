import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

const colors = ["#3FA36B", "#E5A23A", "#3E8BE0", "#E0565B", "#F4C44E"];
const pieces = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2 ? 0.12 : -0.08);
  return {
    angle,
    distance: 70 + ((i * 37) % 45),
    color: colors[i % colors.length],
    size: 6 + (i % 3) * 2,
    round: i % 3 === 0,
    spin: ((i * 53) % 180) - 90,
  };
});

function Piece({ p }: { p: (typeof pieces)[number] }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      120,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
    );
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [
      { translateX: Math.cos(p.angle) * p.distance * t.value },
      {
        translateY:
          Math.sin(p.angle) * p.distance * t.value + 24 * t.value * t.value,
      },
      { rotate: `${p.spin * t.value}deg` },
      { scale: 0.4 + 0.6 * Math.min(1, t.value * 3) },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: p.size,
          height: p.round ? p.size : p.size * 1.8,
          borderRadius: p.round ? p.size / 2 : 2,
          backgroundColor: p.color,
        },
        style,
      ]}
    />
  );
}

/** A short, one-time burst of colored pieces. Hidden with reduced motion. */
export function Confetti() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {pieces.map((p, i) => (
        <Piece key={i} p={p} />
      ))}
    </View>
  );
}
