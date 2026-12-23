import { Pressable } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutDown,
  useReducedMotion,
} from "react-native-reanimated";
import { tokens } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";
import { T } from "./ui";

/** Short message with an undo action. Pass it to `Screen` as `overlay`. */
export function UndoBar({
  message,
  onUndo,
}: {
  message: string;
  onUndo: () => void;
}) {
  const c = useTheme();
  const reduce = useReducedMotion();
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={reduce ? undefined : FadeInDown.duration(220)}
      exiting={reduce ? undefined : FadeOutDown.duration(160)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        maxWidth: 420,
        backgroundColor: c.primary,
        borderRadius: 18,
        paddingLeft: 18,
        paddingRight: 6,
        minHeight: 54,
        ...tokens.shadow.float,
      }}
    >
      <T
        style={{ color: c.onPrimary, flex: 1, fontWeight: "500" }}
        size={15}
        numberOfLines={1}
      >
        {message}
      </T>
      <Pressable
        accessibilityRole="button"
        onPress={onUndo}
        style={({ pressed }) => ({
          paddingHorizontal: 14,
          paddingVertical: 12,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <T bold size={15} style={{ color: c.onPrimary }}>
          Undo
        </T>
      </Pressable>
    </Animated.View>
  );
}
