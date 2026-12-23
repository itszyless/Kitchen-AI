import { PropsWithChildren, useEffect, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "@/theme/useTheme";
import { Brand } from "./Brand";

/** Native apps let the mark settle for a moment. The web page is already visible. */
const minimum = Platform.OS === "web" ? 0 : 600;

/**
 * One launch reveal per app mount. Waits for real storage and auth readiness,
 * then fades out and fully unmounts so it can never sit over the app or catch taps.
 */
export function LaunchScreen({
  ready,
  children,
}: PropsWithChildren<{ ready: boolean }>) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [gone, setGone] = useState(false);
  const opacity = useSharedValue(1);
  useEffect(() => {
    const reveal = setTimeout(() => setMinimumElapsed(true), minimum);
    const loading = setTimeout(() => setSlow(true), 2500);
    return () => {
      clearTimeout(reveal);
      clearTimeout(loading);
    };
  }, []);
  const leaving = ready && minimumElapsed;
  useEffect(() => {
    if (!leaving || gone) return;
    opacity.value = withTiming(0, { duration: reduced ? 0 : 260 });
    const unmount = setTimeout(() => setGone(true), reduced ? 0 : 300);
    return () => clearTimeout(unmount);
  }, [leaving, gone, reduced, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {ready ? children : null}
      {gone ? null : (
        <Animated.View
          accessibilityLabel="Kitchen AI"
          accessibilityState={{ busy: !ready }}
          style={[
            { pointerEvents: leaving ? "none" : "auto" },
            {
              position: "absolute",
              inset: 0,
              zIndex: 100,
              backgroundColor: c.bg,
              alignItems: "center",
              justifyContent: "center",
            },
            fade,
          ]}
        >
          <Brand width={220} />
          {slow && !ready ? (
            <ActivityIndicator
              color={c.muted}
              style={{ position: "absolute", bottom: "20%" }}
            />
          ) : null}
        </Animated.View>
      )}
    </View>
  );
}
