import { View } from "react-native";
import Animated, { ZoomIn, useReducedMotion } from "react-native-reanimated";
import { Check, Plus } from "lucide-react-native";
import { useTheme } from "@/theme/useTheme";

/** Round plus that turns into a check for a moment after adding. */
export function AddCircle({
  done = false,
  size = 38,
}: {
  done?: boolean;
  size?: number;
}) {
  const c = useTheme();
  const reduce = useReducedMotion();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: done ? "#2F8F5B" : c.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {done ? (
        <Animated.View entering={reduce ? undefined : ZoomIn.duration(180)}>
          <Check size={20} color="#FFFFFF" strokeWidth={2.6} />
        </Animated.View>
      ) : (
        <Plus size={20} color={c.onPrimary} strokeWidth={2.4} />
      )}
    </View>
  );
}
