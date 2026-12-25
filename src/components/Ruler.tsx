import { memo, useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from "react-native";
import * as Haptics from "@/services/haptics";
import { formatDecimal } from "@/i18n/format";
import { useLanguage } from "@/i18n";
import { useTheme } from "@/theme/useTheme";

/** Marks are drawn in groups, and only the groups around the needle. */
const GROUP = 60;

const Ticks = memo(function Ticks({
  first,
  from,
  to,
  spacing,
  color,
  strong,
}: {
  /** The first mark's value, counted in marks. */
  first: number;
  from: number;
  to: number;
  spacing: number;
  color: string;
  strong: string;
}) {
  const items = [];
  for (let i = from; i <= to; i++) {
    const major = (first + i) % 10 === 0;
    const mid = (first + i) % 5 === 0;
    const width = major ? 2 : 1.5;
    items.push(
      <View
        key={i}
        style={{
          position: "absolute",
          left: i * spacing + (spacing - width) / 2,
          width,
          height: major ? 40 : mid ? 28 : 18,
          borderRadius: 1,
          backgroundColor: major ? strong : color,
        }}
      />,
    );
  }
  return <>{items}</>;
});

/**
 * Horizontal snapping ruler. One mark is a whole number (cm, inches), or a
 * tenth with `decimal` (kg, lb).
 */
export function Ruler({
  min,
  max,
  value,
  onChange,
  label,
  decimal = false,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
  decimal?: boolean;
}) {
  const c = useTheme();
  const language = useLanguage((s) => s.active);
  const ref = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const perUnit = decimal ? 10 : 1;
  const spacing = decimal ? 8 : 12;
  const last = (max - min) * perUnit;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const index = clamp(Math.round((value - min) * perUnit));
  const current = useRef(index);
  const placed = useRef(false);
  const group = Math.floor(index / GROUP);
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);
  useEffect(() => {
    if (!width || placed.current) return;
    placed.current = true;
    ref.current?.scrollTo({ x: index * spacing, animated: false });
  }, [width, index, spacing]);
  const select = (next: number) => {
    current.current = next;
    onChange((min * perUnit + next) / perUnit);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = clamp(Math.round(e.nativeEvent.contentOffset.x / spacing));
    if (next === current.current) return;
    select(next);
    void Haptics.selectionAsync().catch(() => {});
  };
  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={
        decimal
          ? { text: formatDecimal(value, language) }
          : { min, max, now: value }
      }
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        // Half a unit per swipe on decimal rulers, a whole one otherwise.
        const jump = decimal ? 5 : 1;
        const next = clamp(
          index + (e.nativeEvent.actionName === "increment" ? jump : -jump),
        );
        select(next);
        ref.current?.scrollTo({ x: next * spacing, animated: false });
      }}
      style={{ height: 64, justifyContent: "flex-start" }}
    >
      {width ? (
        <ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={spacing}
          decelerationRate={decimal ? "normal" : "fast"}
          scrollEventThrottle={16}
          onScroll={onScroll}
          contentContainerStyle={{
            paddingHorizontal: width / 2 - spacing / 2,
          }}
        >
          <View style={{ width: (last + 1) * spacing, height: 40 }}>
            <Ticks
              first={min * perUnit}
              from={clamp((group - 1) * GROUP)}
              to={clamp((group + 2) * GROUP - 1)}
              spacing={spacing}
              color={c.border}
              strong={c.muted}
            />
          </View>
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
