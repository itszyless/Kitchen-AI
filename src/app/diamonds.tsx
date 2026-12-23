import { useState } from "react";
import { View } from "react-native";
import Animated, { ZoomIn, useReducedMotion } from "react-native-reanimated";
import * as Haptics from "@/services/haptics";
import {
  Check,
  Gem,
  Gift,
  Lock,
  Moon,
  Shield,
  Sun,
  CalendarHeart,
} from "lucide-react-native";
import { Screen, Back, T, Row, Button } from "@/components/ui";
import { DIAMOND } from "@/components/Diamonds";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import {
  chestState,
  chests,
  MAX_SHIELDS,
  SHIELD_PRICE,
  type ChestId,
} from "@/domain/rewards";

const chestLook: Record<ChestId, { Icon: typeof Gift; color: string }> = {
  daily: { Icon: Gift, color: "#2FA4E7" },
  morning: { Icon: Sun, color: "#E5A23A" },
  evening: { Icon: Moon, color: "#6B5BD6" },
  weekend: { Icon: CalendarHeart, color: "#E0565B" },
};

export default function Diamonds() {
  const c = useTheme();
  const reduced = useReducedMotion();
  const diamonds = useCook((s) => s.diamonds);
  const claims = useCook((s) => s.chestClaims);
  const diary = useCook((s) => s.diary);
  const cooked = useCook((s) => s.cookedDays);
  const shields = useCook((s) => s.shields);
  const claim = useCook((s) => s.claimChest);
  const buyShield = useCook((s) => s.buyShield);
  const [justClaimed, setJustClaimed] = useState<{
    id: ChestId;
    reward: number;
  } | null>(null);
  return (
    <Screen style={{ gap: 20 }}>
      <Back title="Diamonds" />
      <View
        style={{
          alignItems: "center",
          gap: 6,
          paddingVertical: 22,
          borderRadius: 28,
          backgroundColor: c.surface,
        }}
      >
        <Gem
          size={52}
          color={DIAMOND}
          fill={DIAMOND + "33"}
          strokeWidth={1.8}
        />
        <T bold size={40} original accessibilityLabel={`${diamonds} diamonds`}>
          {diamonds}
        </T>
        <T
          muted
          size={14}
          style={{ textAlign: "center", paddingHorizontal: 20 }}
        >
          Collect diamonds for showing up, tracking and cooking. Spend them on
          streak shields.
        </T>
      </View>

      <T bold size={20}>
        Daily chests
      </T>
      {chests.map((chest) => {
        const state = chestState(chest.id, claims, diary, cooked);
        const { Icon, color } = chestLook[chest.id];
        const fresh = justClaimed?.id === chest.id;
        return (
          <View
            key={chest.id}
            style={{
              borderRadius: 22,
              backgroundColor: c.surface,
              borderWidth: 2,
              borderColor: state === "claimable" ? color : "transparent",
              padding: 14,
            }}
          >
            <Row style={{ gap: 14 }}>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  backgroundColor: color + (state === "locked" ? "22" : "33"),
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: state === "claimed" ? 0.55 : 1,
                }}
              >
                <Icon size={26} color={color} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T bold size={16}>
                  {chest.title}
                </T>
                <T muted size={13}>
                  {chest.task}
                </T>
                <Row style={{ gap: 4 }}>
                  <Gem size={13} color={DIAMOND} strokeWidth={2.4} />
                  <T bold size={13} original style={{ color: DIAMOND }}>
                    {chest.reward}
                  </T>
                </Row>
              </View>
              {state === "claimable" ? (
                <View style={{ width: 92 }}>
                  <Button
                    small
                    label="Claim"
                    onPress={() => {
                      claim(chest.id);
                      setJustClaimed({ id: chest.id, reward: chest.reward });
                      void Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success,
                      ).catch(() => {});
                    }}
                  />
                </View>
              ) : state === "claimed" ? (
                fresh ? (
                  <Animated.View
                    entering={reduced ? undefined : ZoomIn.springify()}
                  >
                    <T bold size={16} original style={{ color: DIAMOND }}>
                      +{justClaimed.reward}
                    </T>
                  </Animated.View>
                ) : (
                  <View
                    accessible
                    accessibilityLabel="Claimed"
                    style={{ padding: 8 }}
                  >
                    <Check size={22} color={c.muted} strokeWidth={2.6} />
                  </View>
                )
              ) : (
                <View
                  accessible
                  accessibilityLabel="Locked"
                  style={{ padding: 8 }}
                >
                  <Lock size={20} color={c.muted} strokeWidth={2.2} />
                </View>
              )}
            </Row>
          </View>
        );
      })}

      <T bold size={20}>
        Boosters
      </T>
      <View
        style={{
          borderRadius: 22,
          backgroundColor: c.surface,
          padding: 16,
          gap: 12,
        }}
      >
        <Row style={{ gap: 14 }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: "#D8792833",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Shield size={26} color="#D87928" strokeWidth={2} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T bold size={16}>
              Streak shield
            </T>
            <T muted size={13}>
              {`Covers one missed day so your streak keeps going. You can hold ${MAX_SHIELDS}. You have ${shields}.`}
            </T>
          </View>
        </Row>
        <Button
          secondary
          icon={Gem}
          label={
            shields >= MAX_SHIELDS
              ? "Shields full"
              : `Get for ${SHIELD_PRICE} diamonds`
          }
          disabled={diamonds < SHIELD_PRICE || shields >= MAX_SHIELDS}
          onPress={buyShield}
        />
      </View>
      <T muted size={12} style={{ textAlign: "center" }}>
        Diamonds have no cash value and cannot be bought or exchanged.
      </T>
    </Screen>
  );
}
