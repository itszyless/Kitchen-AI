import { Pressable } from "react-native";
import { router } from "expo-router";
import { Gem } from "lucide-react-native";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { chestState, chests } from "@/domain/rewards";
import { Row, T } from "./ui";

export const DIAMOND = "#2FA4E7";

/** Header pill with the diamond balance. A dot shows when a chest is ready. */
export function DiamondCount() {
  const c = useTheme();
  const diamonds = useCook((s) => s.diamonds);
  const claims = useCook((s) => s.chestClaims);
  const diary = useCook((s) => s.diary);
  const cooked = useCook((s) => s.cookedDays);
  const ready = chests.some(
    (chest) => chestState(chest.id, claims, diary, cooked) === "claimable",
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${diamonds} diamonds${ready ? ", a chest is ready" : ""}`}
      onPress={() => router.push("/diamonds")}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      <Row
        style={{
          gap: 5,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          paddingHorizontal: 11,
          paddingVertical: 7,
          borderRadius: 24,
        }}
      >
        <Gem
          size={18}
          color={DIAMOND}
          fill={DIAMOND + "33"}
          strokeWidth={2.2}
        />
        <T bold size={13} original>
          {diamonds}
        </T>
      </Row>
      {ready ? (
        <Row
          style={{
            position: "absolute",
            top: 2,
            right: 0,
            width: 11,
            height: 11,
            borderRadius: 6,
            backgroundColor: "#E0484E",
            borderWidth: 2,
            borderColor: c.surface,
          }}
        />
      ) : null}
    </Pressable>
  );
}
