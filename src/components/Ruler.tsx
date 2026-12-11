import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from "react-native";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";

const STEP = 12;

const Ticks = memo(function Ticks({
  min,
  max,
  color,
  strong,
}: {
  min: number;
  max: number;
  color: string;
  strong: string;
}) {
  const items = [];
  for (let v = min; v <= max; v++) {
    const major = v % 10 === 0;
    const mid = v % 5 === 0;
    items.push(
      <View key={v} style={{ width: STEP, alignItems: "center" }}>
        <View
          style={{
            width: major ? 2 : 1.5,
            height: major ? 40 : mid ? 28 : 18,
            borderRadius: 1,
            backgroundColor: major ? strong : color,
          }}
        />
      </View>,
    );
  }
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
      {items}
    </View>
  );
});

/** Horizontal snapping ruler for whole-number values (cm, kg, lb, inches). */
export function Ruler({
  min,
  max,
  value,
  onChange,
  label,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const c = useTheme();
  const ref = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const current = useRef(value);
  const placed = useRef(false);
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);
  useEffect(() => {
    if (!width || placed.current) return;
    placed.current = true;
    ref.current?.scrollTo({ x: (value - min) * STEP, animated: false });
  }, [width, value, min]);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.max(
        min,
        Math.min(max, min + Math.round(e.nativeEvent.contentOffset.x / STEP)),
      );
      if (next !== current.current) {
        current.current = next;
        onChange(next);
        void Haptics.selectionAsync().catch(() => {});
      }
    },
    [min, max, onChange],
  );
  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const next =
          e.nativeEvent.actionName === "increment"
            ? Math.min(max, value + 1)
            : Math.max(min, value - 1);
        current.current = next;
        onChange(next);
        ref.current?.scrollTo({ x: (next - min) * STEP, animated: true });
      }}
      style={{ height: 64, justifyContent: "flex-start" }}
    >
      {width ? (
        <ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={STEP}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={onScroll}
          contentContainerStyle={{
            paddingHorizontal: width / 2 - STEP / 2,
          }}
        >
          <Ticks min={min} max={max} color={c.border} strong={c.muted} />
        </ScrollView>
      ) : null}
      <View
        style={{
          pointerEvents: "none",
          position: "absolute",
          left: width / 2 - 1.5,
          top: -6,
          width: 3,
          height: 56,
          borderRadius: 2,
          backgroundColor: c.primary,
        }}
      />
    </View>
  );
}
