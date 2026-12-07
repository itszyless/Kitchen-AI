import { useState } from "react";
import { View } from "react-native";
import { portionEntry, type Meal } from "@/domain/diary";
import type { SearchProduct } from "@/services/products/search";
import { useTheme } from "@/theme/useTheme";
import { SkeletonImage } from "./Skeleton";
import { Button, Chip, Field, Row, T } from "./ui";

/** Choose how much of a product was eaten; shows the resulting nutrition. */
export function PortionPicker({
  item,
  meal,
  onAdd,
}: {
  item: SearchProduct;
  meal: Meal;
  onAdd: (entry: NonNullable<ReturnType<typeof portionEntry>>) => void;
}) {
  const c = useTheme();
  const serving =
    item.serving_quantity &&
    item.serving_quantity > 0 &&
    item.serving_quantity <= 1000
      ? Math.round(item.serving_quantity)
      : null;
  const [grams, setGrams] = useState(String(serving ?? 100));
  const amount = Number(grams.replace(",", "."));
  const entry = portionEntry(item.product_name, item.nutriments ?? {}, amount);
  const presets = [
    ...new Set([serving, 50, 100, 200].filter((g): g is number => Boolean(g))),
  ];
  return (
    <View style={{ gap: 14 }}>
      <Row style={{ gap: 14 }}>
        {item.image_front_small_url ? (
          <SkeletonImage
            source={item.image_front_small_url}
            contentFit="contain"
            radius={12}
            style={{ width: 64, height: 64, backgroundColor: "#FFFFFF" }}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <T muted size={13} original>
            {[item.brands, item.quantity].filter(Boolean).join(" · ")}
          </T>
        </View>
      </Row>
      <Row style={{ flexWrap: "wrap", gap: 8 }}>
        {presets.map((g) => (
          <Chip
            key={g}
            label={g === serving ? `1 serving (${g} g)` : `${g} g`}
            selected={amount === g}
            onPress={() => setGrams(String(g))}
          />
        ))}
      </Row>
      <Field
        accessibilityLabel="Amount in grams"
        placeholder="Amount (g)"
        keyboardType="numeric"
        value={grams}
        onChangeText={setGrams}
      />
      <Row
        style={{
          justifyContent: "space-between",
          backgroundColor: c.surface,
          borderRadius: 16,
          padding: 14,
        }}
      >
        {(
          [
            ["kcal", entry?.kcal],
            ["Protein", entry?.protein],
            ["Carbs", entry?.carbs],
            ["Fat", entry?.fat],
          ] as const
        ).map(([label, value]) => (
          <View key={label} style={{ alignItems: "center", flex: 1 }}>
            <T bold size={18} original>
              {value === undefined
                ? "-"
                : label === "kcal"
                  ? `${value}`
                  : `${value}g`}
            </T>
            <T muted size={12}>
              {label}
            </T>
          </View>
        ))}
      </Row>
      <Button
        label={"Add to " + meal}
        disabled={!entry}
        onPress={() => entry && onAdd(entry)}
      />
    </View>
  );
}
