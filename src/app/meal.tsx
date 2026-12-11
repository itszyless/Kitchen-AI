import { useState } from "react";
import { View, Pressable } from "react-native";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import * as Haptics from "@/services/haptics";
import { Check, Flame } from "lucide-react-native";
import { Screen, Back, T, Row, Chip, Button } from "@/components/ui";
import { macroColors } from "@/components/diary";
import { estimateTotals, useMealScan } from "@/services/ai/meal";
import { mealForTime, meals, type Meal } from "@/domain/diary";
import { dayKey } from "@/domain/activity";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

const portions = [0.5, 1, 1.5, 2] as const;

/** Review an AI meal photo estimate, adjust it and log it to the diary. */
export default function MealResult() {
  const c = useTheme();
  const estimate = useMealScan((s) => s.estimate);
  const photo = useMealScan((s) => s.photo);
  const clear = useMealScan((s) => s.clear);
  const logFood = useCook((s) => s.logFood);
  const [excluded, setExcluded] = useState<number[]>([]);
  const [portion, setPortion] = useState<number>(1);
  const [meal, setMeal] = useState<Meal>(() => mealForTime());
  if (!estimate) return <Redirect href="/capture" />;
  const included = estimate.items.filter((_, i) => !excluded.includes(i));
  const raw = estimateTotals(included);
  const total = {
    kcal: Math.round(raw.kcal * portion),
    protein: Math.round(raw.protein * portion),
    carbs: Math.round(raw.carbs * portion),
    fat: Math.round(raw.fat * portion),
  };
  const name = estimate.name || "Meal";
  const save = () => {
    logFood({
      day: dayKey(),
      meal,
      name: portion === 1 ? name : `${name} (${portion}x)`,
      ...total,
    });
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    clear();
    router.replace("/diary");
  };
  return (
    <Screen
      style={{ gap: 18 }}
      footer={
        <Button
          label={`Add to ${meal}`}
          disabled={!included.length}
          onPress={save}
        />
      }
    >
      <Back title="Meal estimate" />
      {photo ? (
        <Image
          source={{ uri: photo }}
          contentFit="cover"
          style={{ width: "100%", height: 220, borderRadius: 24 }}
        />
      ) : null}
      <View style={{ gap: 4 }}>
        <T bold size={26}>
          {name}
        </T>
        <T muted size={13}>
          AI estimate from your photo
          {estimate.confidence < 0.5 ? ", low confidence" : ""}. Check the
          portion before you add it.
        </T>
      </View>
      {estimate.items.length ? (
        <>
          <View
            style={{
              borderRadius: 24,
              borderWidth: 1.5,
              borderColor: c.border,
              padding: 18,
              gap: 16,
            }}
          >
            <Row style={{ gap: 10 }}>
              <Flame size={26} color={c.text} strokeWidth={2} />
              <T bold size={36} original style={{ letterSpacing: -1 }}>
                {total.kcal}
              </T>
              <T muted size={15}>
                kcal
              </T>
            </Row>
            <Row style={{ gap: 10 }}>
              {(
                [
                  ["Carbs", total.carbs, macroColors.carbs],
                  ["Protein", total.protein, macroColors.protein],
                  ["Fat", total.fat, macroColors.fat],
                ] as const
              ).map(([label, value, color]) => (
                <View
                  key={label}
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    backgroundColor: c.surface,
                    padding: 12,
                    gap: 2,
                  }}
                >
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: color,
                    }}
                  />
                  <T bold size={17} original>
                    {value} g
                  </T>
                  <T muted size={12}>
                    {label}
                  </T>
                </View>
              ))}
            </Row>
          </View>
          <T bold size={17}>
            Portion
          </T>
          <Row style={{ flexWrap: "wrap" }}>
            {portions.map((p) => (
              <Chip
                key={p}
                label={p === 1 ? "As shown" : `${p}x`}
                selected={portion === p}
                onPress={() => setPortion(p)}
              />
            ))}
          </Row>
          <T bold size={17}>
            What’s on the plate
          </T>
          <View
            style={{
              borderRadius: 22,
              borderWidth: 1.5,
              borderColor: c.border,
              overflow: "hidden",
            }}
          >
            {estimate.items.map((item, i) => {
              const on = !excluded.includes(i);
              return (
                <Pressable
                  key={item.name + i}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${item.name}, ${Math.round(item.kcal)} kcal`}
                  onPress={() =>
                    setExcluded((list) =>
                      on ? [...list, i] : list.filter((x) => x !== i),
                    )
                  }
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    padding: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderColor: c.border,
                    opacity: on ? 1 : 0.45,
                  }}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: on ? c.primary : "transparent",
                      borderWidth: on ? 0 : 1.5,
                      borderColor: c.border,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {on ? (
                      <Check size={15} color={c.onPrimary} strokeWidth={3} />
                    ) : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <T bold size={15}>
                      {item.name}
                    </T>
                    <T muted size={13} original>
                      about {Math.round(item.grams)} g
                    </T>
                  </View>
                  <T bold size={15} original>
                    {Math.round(item.kcal)} kcal
                  </T>
                </Pressable>
              );
            })}
          </View>
          <T bold size={17}>
            Meal
          </T>
          <Row style={{ flexWrap: "wrap" }}>
            {meals.map((m) => (
              <Chip
                key={m}
                label={m}
                selected={meal === m}
                onPress={() => setMeal(m)}
              />
            ))}
          </Row>
        </>
      ) : (
        <T>
          No food found in this photo. Try again closer and in good light, or
          search for the food instead.
        </T>
      )}
      <Button
        secondary
        label="Search food instead"
        onPress={() => router.replace({ pathname: "/log", params: { meal } })}
      />
    </Screen>
  );
}
