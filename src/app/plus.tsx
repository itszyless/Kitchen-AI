import { useState } from "react";
import { View, Pressable } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ScanLine, Repeat, ChefHat, LucideIcon } from "lucide-react-native";
import { Screen, T, Row, Button } from "@/components/ui";
import { recipes } from "@/data/catalog";
import { plans, plusBenefits, Plan } from "@/services/billing";
import { purchase } from "@/services/purchases";
import { PlanCards, PreviewPricesTag, planTerms } from "@/components/paywall";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useTheme } from "@/theme/useTheme";
import { goBack } from "@/lib/nav";

const benefitIcons: LucideIcon[] = [ScanLine, Repeat, ChefHat];

export default function Plus() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [selected, setSelected] = useState<Plan["id"]>("yearly");
  const [notice, setNotice] = useState("");
  const photos = recipes.slice(0, 3).map((r) => r.image);
  const plan = plans.find((p) => p.id === selected)!;
  const cta = "Continue";
  return (
    <Screen
      style={{ paddingTop: Math.max(insets.top, 16), gap: 22 }}
      footer={
        <>
          <Button
            label={cta}
            onPress={async () => {
              const result = await purchase(plan);
              if (result.status === "purchased") return goBack();
              if (result.status !== "unavailable") return;
              setNotice(result.message);
              if (!session)
                router.push({
                  pathname: "/auth",
                  params: { mode: "register" },
                });
            }}
          />
          <T muted size={13} style={{ textAlign: "center" }}>
            {notice || planTerms(plan, false)}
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
      <PlanCards selected={selected} onSelect={setSelected} />
      <PreviewPricesTag />
      <T muted size={13} style={{ textAlign: "center" }}>
        Allergy settings, pantry, recipes and your diary stay free. Cancel
        anytime in your store account once billing launches.
      </T>
    </Screen>
  );
}
