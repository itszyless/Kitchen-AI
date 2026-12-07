import { useEffect, useState } from "react";
import { View, type DimensionValue, type ViewStyle } from "react-native";
import { Image, type ImageProps } from "expo-image";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "@/theme/useTheme";

/** A softly pulsing placeholder block, like social apps show while loading. */
export function Skeleton({
  width = "100%",
  height = 16,
  radius = 10,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: ViewStyle;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 850, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse, reduced]);
  const animated = useAnimatedStyle(() => ({ opacity: 1 - pulse.value * 0.5 }));
  return (
    <Animated.View
      accessible={false}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: c.dark ? "#2C2E34" : "#ECECEF",
        },
        animated,
        style,
      ]}
    />
  );
}

/** Rows of placeholder list items with a thumbnail and two text lines. */
export function SkeletonList({
  rows = 5,
  thumb = 64,
}: {
  rows?: number;
  thumb?: number;
}) {
  return (
    <View
      style={{ gap: 18 }}
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
    >
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={{ flexDirection: "row", gap: 14, alignItems: "center" }}
        >
          <Skeleton width={thumb} height={thumb} radius={14} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width={`${78 - (i % 3) * 14}%`} height={15} />
            <Skeleton width={`${44 + (i % 2) * 16}%`} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** An image that shows a skeleton until it has loaded. */
export function SkeletonImage({
  style,
  radius = 0,
  ...props
}: ImageProps & { radius?: number }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <View
      style={[{ overflow: "hidden", borderRadius: radius }, style as ViewStyle]}
    >
      {!loaded ? (
        <Skeleton
          width="100%"
          height="100%"
          radius={radius}
          style={{ position: "absolute" }}
        />
      ) : null}
      <Image
        {...props}
        transition={200}
        onLoad={(e) => {
          setLoaded(true);
          props.onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          props.onError?.(e);
        }}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
