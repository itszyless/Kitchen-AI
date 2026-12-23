import { PropsWithChildren, useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { X } from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import { IconButton, Row, T } from "./ui";

/**
 * Bottom sheet: slides up with a spring over a fading backdrop and can be
 * dragged down to close. Stays mounted until the closing animation ends.
 */
export function CookSheet({
  visible,
  onClose,
  title,
  children,
}: PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title: string;
}>) {
  const c = useTheme();
  const t = useTranslate();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const { height, width } = useWindowDimensions();
  // Wide windows get a centered dialog instead of a sheet at the bottom edge.
  const dialog = width >= 760;
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      drag.set(0);
      progress.set(
        reduce
          ? withTiming(1, { duration: 120 })
          : withSpring(1, { damping: 26, stiffness: 260, mass: 0.9 }),
      );
    } else {
      progress.set(
        withTiming(
          0,
          { duration: reduce ? 100 : 220, easing: Easing.in(Easing.cubic) },
          (done) => {
            if (done) runOnJS(setMounted)(false);
          },
        ),
      );
    }
  }, [visible, mounted, reduce, progress, drag]);
  const pan = Gesture.Pan()
    .activeOffsetY(12)
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) runOnJS(onClose)();
      else drag.set(withSpring(0, { damping: 22, stiffness: 300 }));
    });
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheet = useAnimatedStyle(() =>
    dialog
      ? {
          opacity: progress.get(),
          transform: [
            { translateY: drag.get() },
            { scale: 0.96 + 0.04 * progress.get() },
          ],
        }
      : {
          transform: [
            { translateY: (1 - progress.get()) * height * 0.6 + drag.get() },
          ],
        },
  );
  if (!mounted) return null;
  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <GestureHandlerRootView
        style={{ flex: 1, justifyContent: dialog ? "center" : "flex-end" }}
      >
        <Animated.View
          style={[
            { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
            backdrop,
          ]}
        >
          <Pressable
            accessibilityLabel={t("Close") + " " + t(title)}
            accessibilityRole="button"
            onPress={onClose}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.38)" }}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              backgroundColor: c.bg,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderBottomLeftRadius: dialog ? 28 : 0,
              borderBottomRightRadius: dialog ? 28 : 0,
              paddingTop: dialog ? 20 : 10,
              paddingBottom: Math.max(insets.bottom, 20),
              maxHeight: dialog ? "84%" : "88%",
              width: "100%",
              maxWidth: dialog ? 560 : 600,
              alignSelf: "center",
              shadowColor: "#000",
              shadowOpacity: 0.12,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: -4 },
              elevation: 12,
            },
            sheet,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View collapsable={false}>
              {dialog ? null : (
                <View
                  style={{
                    width: 36,
                    height: 5,
                    backgroundColor: c.border,
                    borderRadius: 3,
                    alignSelf: "center",
                    marginBottom: 12,
                  }}
                />
              )}
              <Row style={{ paddingHorizontal: 24, paddingBottom: 16 }}>
                <T bold size={24} style={{ flex: 1 }}>
                  {title}
                </T>
                <IconButton
                  card
                  icon={X}
                  label={t("Close") + " " + t(title)}
                  onPress={onClose}
                />
              </Row>
            </View>
          </GestureDetector>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{
              paddingHorizontal: 24,
              gap: 20,
              paddingBottom: 8,
            }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
