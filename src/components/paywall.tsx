import { Pressable, View } from "react-native";
import * as Haptics from "@/services/haptics";
import { useTheme } from "@/theme/useTheme";
import {
  Plan,
  plans,
  perMonth,
  pricingSource,
  savingsVsMonthly,
} from "@/services/billing";
import { Row, T } from "./ui";

export function PreviewPricesTag() {
  const c = useTheme();
  if (pricingSource !== "preview") return null;
  return (
    <View
      style={{
        alignSelf: "center",
        borderRadius: 999,
        borderWidth: 1,
        borderColor: c.border,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <T muted size={12} style={{ fontWeight: "600" }}>
        Preview prices
      </T>
    </View>
  );
}

/** Selectable plan cards. Full billed price first, monthly equivalent second. */
export function PlanCards({
  selected,
  onSelect,
  intro = false,
}: {
  selected: Plan["id"];
  onSelect: (id: Plan["id"]) => void;
  intro?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 12 }}>
      {plans.map((p) => {
        const active = p.id === selected;
        const showIntro = intro && Boolean(p.introPrice);
        const badge =
          p.id === "yearly"
            ? showIntro
              ? "Welcome offer"
              : `Save ${savingsVsMonthly}%`
            : null;
        const firstPeriod = showIntro ? p.introValue! : p.priceValue;
        return (
          <View key={p.id} style={{ paddingTop: badge ? 12 : 0 }}>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${p.title}, ${showIntro ? p.introPrice + " for the first year, then " : ""}${p.price} per ${p.period}`}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onSelect(p.id);
              }}
              style={({ pressed }) => ({
                borderRadius: 22,
                borderWidth: active ? 2.5 : 1.5,
                borderColor: active ? c.primary : c.border,
                backgroundColor: active ? c.surface : c.bg,
                paddingHorizontal: 18,
                paddingVertical: 16,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Row style={{ gap: 14 }}>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: active ? 7 : 1.5,
                    borderColor: active ? c.primary : c.border,
                    backgroundColor: c.bg,
                  }}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <T bold size={18}>
                    {p.title}
                  </T>
                  <Row style={{ gap: 6, flexWrap: "wrap" }}>
                    {showIntro ? (
                      <T
                        muted
                        size={15}
                        original
                        style={{ textDecorationLine: "line-through" }}
                      >
                        {p.price}
                      </T>
                    ) : null}
                    <T size={15} original style={{ fontWeight: "600" }}>
                      {showIntro ? p.introPrice! : p.price}
                    </T>
                    <T muted size={15}>
                      {showIntro ? "first year" : "per " + p.period}
                    </T>
                  </Row>
                </View>
                {p.period === "year" ? (
                  <T muted size={14} original>
                    {perMonth(firstPeriod) + "/mo"}
                  </T>
                ) : null}
              </Row>
            </Pressable>
            {badge ? (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  right: 18,
                  backgroundColor: c.primary,
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <T bold size={12} style={{ color: c.onPrimary }}>
                  {badge}
                </T>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Renewal terms shown next to the purchase button. */
export function planTerms(plan: Plan, intro: boolean) {
  if (intro && plan.introPrice)
    return `${plan.introPrice} for the first year, then ${plan.price} per year. Renews automatically. Cancel anytime in your store account settings at least 24 hours before renewal.`;
  return `${plan.price} per ${plan.period}. Renews automatically. Cancel anytime in your store account settings at least 24 hours before renewal.`;
}
