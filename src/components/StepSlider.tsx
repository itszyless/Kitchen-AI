import { useEffect, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";

const THUMB = 34;

/**
 * A slider that snaps to `steps` positions. Drag or tap the track; screen
 * readers can adjust it with increment and decrement actions.
 */
export function StepSlider({
  steps,
  value,
  onChange,
  color,
  label,
  valueText,
}: {
  steps: number;
  value: number | null;
  onChange: (index: number) => void;
  color?: string;
  label: string;
  valueText: string;
}) {
  const c = useTheme();
  const tint = color ?? c.primary;
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const track = Math.max(1, width - THUMB);
  const x = useSharedValue(0);
  const index = value ?? Math.floor((steps - 1) / 2);
  useEffect(() => {
    const target = (index / (steps - 1)) * track;
    x.set(
      reduced ? target : withSpring(target, { damping: 18, stiffness: 220 }),
    );
  }, [index, steps, track, x, reduced]);
  const pick = (i: number) => {
    if (i === value) return;
    void Haptics.selectionAsync().catch(() => {});
    onChange(i);
  };
  const toIndex = (px: number) => {
    "worklet";
    const clamped = Math.min(Math.max(px - THUMB / 2, 0), track);
    return Math.round((clamped / track) * (steps - 1));
  };
  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      runOnJS(pick)(toIndex(e.x));
    })
    .onUpdate((e) => {
      x.set(Math.min(Math.max(e.x - THUMB / 2, 0), track));
      runOnJS(pick)(toIndex(e.x));
    })
    .onFinalize((e) => {
      const i = toIndex(e.x);
      x.set(
        withSpring((i / (steps - 1)) * track, { damping: 18, stiffness: 220 }),
      );
    });
  const fill = useAnimatedStyle(() => ({ width: x.get() + THUMB / 2 }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === "increment")
            pick(Math.min(steps - 1, index + 1));
          if (e.nativeEvent.actionName === "decrement")
            pick(Math.max(0, index - 1));
        }}
        style={{ height: 48, justifyContent: "center" }}
      >
        <View
          style={{
            height: 10,
            borderRadius: 5,
            backgroundColor: c.soft,
            marginHorizontal: THUMB / 2 - 5,
          }}
        />
        <View
          style={{
            position: "absolute",
            left: THUMB / 2,
            right: THUMB / 2,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          {Array.from({ length: steps }, (_, i) => (
            <View
              key={i}
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                marginLeft: -2,
                marginRight: -2,
                backgroundColor: i <= index ? "#FFFFFF" : c.border,
              }}
            />
          ))}
        </View>
        <Animated.View
          style={[
            {
              position: "absolute",
              left: THUMB / 2 - 5,
              height: 10,
              borderRadius: 5,
              backgroundColor: tint,
            },
            fill,
          ]}
        />
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              backgroundColor: "#FFFFFF",
              borderWidth: 3,
              borderColor: tint,
              boxShadow: "0px 3px 10px rgba(0,0,0,0.15)",
            },
            thumb,
          ]}
        />
      </View>
    </GestureDetector>
  );
}
