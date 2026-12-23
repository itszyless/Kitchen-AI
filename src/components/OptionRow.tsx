import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { Check } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";
import { T } from "./ui";

/** One answer in a list. The chosen answer is filled. */
export function OptionRow({
  label,
  selected,
  onPress,
  icon,
  many = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: ReactNode;
  /** Several answers can be chosen at once. */
  many?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole={many ? "checkbox" : "radio"}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => ({
        minHeight: 64,
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 20,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: selected ? c.primary : c.surface,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      {icon}
      <T
        size={17}
        style={{
          flex: 1,
          fontWeight: "600",
          color: selected ? c.onPrimary : c.text,
        }}
      >
        {label}
      </T>
      {selected ? (
        <Check size={20} color={c.onPrimary} strokeWidth={2.6} />
      ) : null}
    </Pressable>
  );
}
