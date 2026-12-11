import { useEffect, useRef, useState } from "react";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import Svg, { Path, Circle } from "react-native-svg";
import { Confetti } from "@/components/Confetti";
import { BrandMark } from "@/components/Brand";
import Animated, {
  Easing,
  FadeIn,
  SlideInDown,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "@/services/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Apple,
  Carrot,
  Croissant,
  Fish,
  Egg,
  Gift,
  Cherry,
  Pizza,
  MapPin,
  X,
  Check,
  LucideIcon,
} from "lucide-react-native";
import { Screen, T, Row, Button } from "@/components/ui";
import { PlanCards, PreviewPricesTag, planTerms } from "@/components/paywall";
import { plans, welcomeDiscount, yearly, Plan } from "@/services/billing";
import { purchase, restorePurchases } from "@/services/purchases";
import { supportsTimerNotifications } from "@/services/timer-notifications";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

const SIZE = 300;
const R = SIZE / 2;
const segments: LucideIcon[] = [
  Apple,
  Carrot,
  Croissant,
  Gift,
  Fish,
  Egg,
  Cherry,
  Pizza,
];
const GIFT = 3;
const wheel = {
  rim: "#1E6B43",
  dark: "#2E9E62",
  light: "#D9F2E4",
  gift: "#F4C44E",
};
const SLICE = 360 / segments.length;
/** Clockwise rotation that brings the gift slice under the pointer. */
const LANDING = 360 * 6 - GIFT * SLICE;

const point = (deg: number, radius: number) => {
  const a = (deg * Math.PI) / 180;
  return [R + radius * Math.sin(a), R - radius * Math.cos(a)];
};
const slicePath = (i: number) => {
  const [x1, y1] = point(i * SLICE - SLICE / 2, R - 4);
  const [x2, y2] = point(i * SLICE + SLICE / 2, R - 4);
  return `M ${R} ${R} L ${x1} ${y1} A ${R - 4} ${R - 4} 0 0 1 ${x2} ${y2} Z`;
};

function leaveOnboarding() {
  useCook.getState().finishOnboarding();
  if (supportsTimerNotifications)
    router.replace({ pathname: "/notifications", params: { onboarding: "1" } });
  else router.replace({ pathname: "/auth", params: { mode: "register" } });
}

function Wheel({
  onDone,
  landed = false,
}: {
  onDone?: () => void;
  landed?: boolean;
}) {
  const reduced = useReducedMotion();
  const rotation = useSharedValue(landed ? LANDING : 0);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => {},
    );
    const duration = reduced ? 0 : 3600;
    rotation.value = withTiming(LANDING, {
      duration,
      easing: Easing.bezier(0.12, 0.7, 0.12, 1),
    });
    timer.current = setTimeout(() => {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
      onDone?.();
    }, duration + 250);
  };
  return (
    <View style={{ gap: 28 }}>
      <View style={{ width: SIZE, height: SIZE, alignSelf: "center" }}>
        <Animated.View style={[{ width: SIZE, height: SIZE }, style]}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={R} cy={R} r={R - 1} fill={wheel.rim} />
            {segments.map((_, i) => (
              <Path
                key={i}
                d={slicePath(i)}
                fill={
                  i === GIFT ? wheel.gift : i % 2 ? wheel.dark : wheel.light
                }
              />
            ))}
            {Array.from({ length: 16 }, (_, i) => {
              const [x, y] = point(i * 22.5 + 11.25, R - 6);
              return (
                <Circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={3}
                  fill={i % 2 ? "#FFFFFF" : wheel.gift}
                />
              );
            })}
            <Circle cx={R} cy={R} r={30} fill="#FFFFFF" />
            <Circle
              cx={R}
              cy={R}
              r={30}
              fill="none"
              stroke={wheel.rim}
              strokeWidth={4}
            />
          </Svg>
          {segments.map((Icon, i) => {
            const [x, y] = point(i * SLICE, R * 0.66);
            return (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: x - 16,
                  top: y - 16,
                  width: 32,
                  height: 32,
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ rotate: `${i * SLICE}deg` }],
                }}
              >
                <Icon
                  size={28}
                  color={i === GIFT ? "#111113" : i % 2 ? "#FFFFFF" : wheel.rim}
                  strokeWidth={1.9}
                />
              </View>
            );
          })}
        </Animated.View>
        <View
          style={{
            pointerEvents: "none",
            position: "absolute",
            top: -26,
            left: R - 22,
            width: 44,
            alignItems: "center",
          }}
        >
          <MapPin size={44} color="#FFFFFF" fill="#E0565B" strokeWidth={1.6} />
        </View>
        <View
          style={{
            pointerEvents: "none",
            position: "absolute",
            left: R - 18,
            top: R - 18,
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BrandMark size={30} />
        </View>
      </View>
      <View
        style={{
          opacity: landed ? 0 : 1,
          pointerEvents: landed ? "none" : "auto",
        }}
      >
        <Button
          label={spinning ? "Spinning…" : "Spin the wheel"}
          disabled={spinning || landed}
          onPress={spin}
        />
      </View>
    </View>
  );
}

export default function Offer() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const goals = useCook((s) => s.goals);
  const [phase, setPhase] = useState<"spin" | "reveal" | "paywall">("spin");
  const [selected, setSelected] = useState<Plan["id"]>("yearly");
  const [notice, setNotice] = useState("");
  const plan = plans.find((p) => p.id === selected)!;
  const close = (
    <Row style={{ justifyContent: "flex-end" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip offer"
        hitSlop={10}
        onPress={leaveOnboarding}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <X size={18} color={c.text} strokeWidth={2.4} />
      </Pressable>
    </Row>
  );

  if (phase === "spin" || phase === "reveal")
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Screen
          style={{
            flexGrow: 1,
            paddingTop: Math.max(insets.top, 16),
            gap: 20,
          }}
        >
          {close}
          <View style={{ gap: 8 }}>
            <T bold size={32} style={{ textAlign: "center" }}>
              Spin to reveal your welcome offer
            </T>
            <T muted size={16} style={{ textAlign: "center" }}>
              A thank-you for setting up your plan. Everyone who finishes setup
              gets the same offer.
            </T>
          </View>
          <View style={{ flexGrow: 1, justifyContent: "center" }}>
            <Wheel
              landed={phase === "reveal"}
              onDone={() => setPhase("reveal")}
            />
          </View>
        </Screen>
        {phase === "reveal" ? (
          <Reveal onClaim={() => setPhase("paywall")} />
        ) : null}
      </View>
    );

  return (
    <Screen
      style={{ paddingTop: Math.max(insets.top, 16), gap: 20 }}
      footer={
        <>
          <Button
            label={
              notice
                ? "Continue for free"
                : selected === "yearly"
                  ? "Start my plan"
                  : "Continue"
            }
            onPress={async () => {
              if (notice) return leaveOnboarding();
              const result = await purchase(plan);
              if (result.status === "purchased") return leaveOnboarding();
              if (result.status === "unavailable") setNotice(result.message);
            }}
          />
          <T muted size={12} style={{ textAlign: "center" }}>
            {notice || planTerms(plan, selected === "yearly")}
          </T>
        </>
      }
    >
      {close}
      <Animated.View entering={FadeIn.duration(250)} style={{ gap: 18 }}>
        <View style={{ gap: 6 }}>
          <T bold size={32}>
            Your plan is ready
          </T>
          <Row style={{ gap: 8, flexWrap: "wrap" }}>
            {[
              `${goals.kcal.toLocaleString("en-US")} kcal a day`,
              `${goals.protein} g protein`,
            ].map((chip) => (
              <View
                key={chip}
                style={{
                  backgroundColor: c.surface,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <T size={14} original style={{ fontWeight: "600" }}>
                  {chip}
                </T>
              </View>
            ))}
          </Row>
        </View>
        <View style={{ gap: 12 }}>
          {[
            "Recipes matched to your goal and your pantry",
            "Scan your fridge and get smarter swaps",
            "Track calories and macros with one tap",
          ].map((line) => (
            <Row key={line} style={{ gap: 12 }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={15} color={c.onPrimary} strokeWidth={3} />
              </View>
              <T size={16} style={{ flex: 1 }}>
                {line}
              </T>
            </Row>
          ))}
        </View>
        <PlanCards intro selected={selected} onSelect={setSelected} />
        <Row style={{ justifyContent: "center", gap: 18 }}>
          <Pressable
            accessibilityRole="button"
            onPress={async () => {
              const r = await restorePurchases();
              if (r.status === "unavailable") setNotice(r.message);
            }}
          >
            <T muted size={13} style={{ textDecorationLine: "underline" }}>
              Restore purchases
            </T>
          </Pressable>
          <PreviewPricesTag />
        </Row>
      </Animated.View>
    </Screen>
  );
}

function Reveal({ onClaim }: { onClaim: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: "flex-end",
      }}
    >
      <Animated.View
        entering={reduced ? undefined : FadeIn.duration(250)}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(17,17,19,0.45)",
        }}
      />
      <Animated.View
        entering={reduced ? undefined : SlideInDown.springify().damping(18)}
        accessibilityViewIsModal
        style={{
          backgroundColor: c.bg,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingHorizontal: 24,
          paddingTop: 28,
          paddingBottom: Math.max(insets.bottom, 20) + 8,
          gap: 14,
          alignItems: "center",
          width: "100%",
          maxWidth: 600,
          alignSelf: "center",
        }}
      >
        <Animated.View
          entering={reduced ? undefined : ZoomIn.delay(250).springify()}
          style={{ marginTop: -70 }}
        >
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: 26,
              backgroundColor: "#F4C44E",
              alignItems: "center",
              justifyContent: "center",
              transform: [{ rotate: "-8deg" }],
              borderWidth: 5,
              borderColor: c.bg,
            }}
          >
            <Gift size={40} color="#111113" strokeWidth={2} />
          </View>
        </Animated.View>
        <T
          bold
          size={76}
          original
          style={{ letterSpacing: -3, color: "#E0565B" }}
        >
          {`-${welcomeDiscount}%`}
        </T>
        <T bold size={24} style={{ textAlign: "center" }}>
          Welcome offer unlocked
        </T>
        <T muted size={16} original style={{ textAlign: "center" }}>
          {`Your first year of Kitchen AI Plus for ${yearly.introPrice} instead of ${yearly.price}.`}
        </T>
        <PreviewPricesTag />
        <View style={{ alignSelf: "stretch", marginTop: 6 }}>
          <Button label="Claim my offer" onPress={onClaim} />
        </View>
      </Animated.View>
      <Confetti />
    </View>
  );
}
