import { useEffect, useId, useState } from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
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
import { CookingPot } from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";

/**
 * A placeholder block with a light band sweeping across it, the loading
 * look social apps use. With reduced motion it stays still.
 */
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
  const [w, setW] = useState(0);
  const sweep = useSharedValue(0);
  const id = "shimmer" + useId().replace(/[^a-zA-Z0-9]/g, "");
  useEffect(() => {
    if (reduced || !w) return;
    sweep.set(0);
    sweep.set(
      withRepeat(
        withTiming(1, { duration: 1250, easing: Easing.inOut(Easing.ease) }),
        -1,
        false,
      ),
    );
  }, [sweep, reduced, w]);
  const band = Math.max(80, w * 0.6);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: -band + sweep.get() * (w + band) }],
  }));
  const highlight = c.dark ? "#3A3D44" : "#F7F7F9";
  return (
    <View
      accessible={false}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          overflow: "hidden",
          backgroundColor: c.dark ? "#2C2E34" : "#E9E9EC",
        },
        style,
      ]}
    >
      {!reduced && w ? (
        <Animated.View
          style={[
            { position: "absolute", top: 0, bottom: 0, width: band },
            animated,
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={highlight} stopOpacity={0} />
                <Stop offset="0.5" stopColor={highlight} stopOpacity={0.9} />
                <Stop offset="1" stopColor={highlight} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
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
          {thumb ? <Skeleton width={thumb} height={thumb} radius={14} /> : null}
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width={`${78 - (i % 3) * 14}%`} height={15} />
            <Skeleton width={`${44 + (i % 2) * 16}%`} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Shown when a photo is missing or cannot be downloaded, for example offline. */
function PhotoFallback() {
  const c = useTheme();
  return (
    <View
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: c.soft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CookingPot size={30} color={c.muted} strokeWidth={1.6} />
    </View>
  );
}

/** An image that shows a skeleton until it has loaded. */
export function SkeletonImage({
  style,
  radius = 0,
  ...props
}: ImageProps & { radius?: number }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">(
    props.source ? "loading" : "failed",
  );
  return (
    <View
      style={[{ overflow: "hidden", borderRadius: radius }, style as ViewStyle]}
    >
      {state === "failed" ? <PhotoFallback /> : null}
      {state === "loading" ? (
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
          setState("shown");
          props.onLoad?.(e);
        }}
        onError={(e) => {
          setState("failed");
          props.onError?.(e);
        }}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
