import { useState } from "react";
import { View, Pressable } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { X, ScanLine, Repeat, ChefHat, LucideIcon } from "lucide-react-native";
import { Screen, T, Row, Button } from "@/components/ui";
import { recipes } from "@/data/catalog";
import { plans, plusBenefits, billingEnabled, Plan } from "@/services/billing";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTheme } from "@/theme/useTheme";
import { goBack } from "@/lib/nav";

const benefitIcons: LucideIcon[] = [ScanLine, Repeat, ChefHat];

export default function Plus() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [selected, setSelected] = useState<Plan["id"]>("yearly");
  const photos = recipes.slice(0, 3).map((r) => r.image);
  const plan = plans.find((p) => p.id === selected)!;
  const cta = !billingEnabled
    ? session
      ? "Continue with Plus"
      : "Create a free account"
    : plan.trialDays
      ? `Start ${plan.trialDays}-day free trial`
      : "Continue";
  return (
    <Screen
      style={{ paddingTop: Math.max(insets.top, 16), gap: 22 }}
      footer={
        <>
          <Button
            label={cta}
            onPress={() => {
              if (!billingEnabled && !session) {
                router.replace({
                  pathname: "/auth",
                  params: { mode: "register" },
                });
                return;
              }
              goBack();
            }}
          />
          <T muted size={13} style={{ textAlign: "center" }}>
            {billingEnabled
              ? plan.price
                ? `${plan.price} per ${plan.period}. Renews automatically until cancelled in your store account settings.`
                : "Price is confirmed by the store before you pay."
              : "Plus is free for accounts during the beta. No payment is taken."}
          </T>
        </>
      }
    >
      <Row style={{ justifyContent: "flex-end" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={goBack}
          hitSlop={8}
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
      <View
        style={{ height: 190, alignItems: "center", justifyContent: "center" }}
      >
        {photos.map((uri, i) => (
          <Image
            key={uri}
            source={uri}
            contentFit="cover"
            style={{
              position: "absolute",
              width: i === 1 ? 150 : 118,
              height: i === 1 ? 180 : 142,
              borderRadius: 28,
              borderWidth: 4,
              borderColor: c.bg,
              zIndex: i === 1 ? 2 : 1,
              transform: [
                { translateX: i === 0 ? -98 : i === 2 ? 98 : 0 },
                { rotate: i === 0 ? "-8deg" : i === 2 ? "8deg" : "0deg" },
              ],
            }}
          />
        ))}
      </View>
      <View style={{ gap: 8, alignItems: "center" }}>
        <View
          style={{
            backgroundColor: c.primary,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <T bold size={13} style={{ color: c.onPrimary }}>
            Kitchen AI Plus
          </T>
        </View>
        <T bold size={30} style={{ textAlign: "center" }}>
          More dinner ideas for your kitchen.
        </T>
      </View>
      <View style={{ gap: 14 }}>
        {plusBenefits.map((b, i) => {
          const Icon = benefitIcons[i];
          return (
            <Row key={b.title} style={{ gap: 14, alignItems: "flex-start" }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: c.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={19} color={c.text} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <T bold size={16}>
                  {b.title}
                </T>
                <T muted size={14}>
                  {b.body}
                </T>
              </View>
            </Row>
          );
        })}
      </View>
      <View style={{ gap: 10 }}>
        {plans.map((p) => {
          const active = p.id === selected;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setSelected(p.id);
              }}
              style={{
                borderRadius: 22,
                borderWidth: active ? 2 : 1.5,
                borderColor: active ? c.primary : c.border,
                paddingHorizontal: 18,
                paddingVertical: 16,
              }}
            >
              <Row style={{ gap: 14 }}>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: active ? 7 : 1.5,
                    borderColor: active ? c.primary : c.border,
                  }}
                />
                <View style={{ flex: 1 }}>
                  <T bold size={17}>
                    {p.title}
                  </T>
                  <T muted size={14}>
                    {p.price
                      ? `${p.price} per ${p.period}`
                      : p.period === "year"
                        ? "Billed once a year"
                        : "Billed every month"}
                  </T>
                </View>
                <T
                  size={14}
                  style={{ fontWeight: "600" }}
                  original={Boolean(p.perMonth || p.price)}
                >
                  {p.perMonth
                    ? `${p.perMonth}/mo`
                    : p.price
                      ? ""
                      : "Price at launch"}
                </T>
              </Row>
            </Pressable>
          );
        })}
      </View>
      <T muted size={13} style={{ textAlign: "center" }}>
        Allergy settings, pantry, recipes and your diary stay free. Cancel
        anytime in your store account once billing launches.
      </T>
    </Screen>
  );
}
