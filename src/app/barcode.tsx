import { useEffect, useState } from "react";
import { View } from "react-native";
import { Skeleton, SkeletonList } from "@/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { Screen, Back, T, Button, Field } from "@/components/ui";
import { FoodAmount } from "@/components/FoodAmount";
import { products, ProductResult } from "@/services/products/provider";
import { useCook } from "@/state/store";
import { PortionPicker } from "@/components/PortionPicker";
import { Chip, Row } from "@/components/ui";
import { mealForTime, meals, type Meal } from "@/domain/diary";
import { dayKey } from "@/domain/activity";
export default function Barcode() {
  const { code: scannedCode, to } = useLocalSearchParams<{
    code?: string;
    to?: string;
  }>();
  const [target, setTarget] = useState<"diary" | "pantry">(
    to === "pantry" ? "pantry" : "diary",
  );
  const [meal, setMeal] = useState<Meal>(() => mealForTime());
  const logFood = useCook((s) => s.logFood);
  const [code, setCode] = useState(scannedCode ?? "");
  const [product, setProduct] = useState<ProductResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [macros, setMacros] = useState(false);
  const add = useCook((s) => s.addPantry);
  useEffect(() => {
    if (scannedCode) void lookup(scannedCode);
  }, [scannedCode]);
  async function lookup(value: string) {
    setBusy(true);
    setMessage("");
    try {
      const found = await products.lookup(value);
      setProduct(found);
      if (!found) setMessage("No product found. Try another search.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Back title={target === "diary" ? "Track food" : "Add to pantry"} />
      {product ? (
        <>
          {product.image ? (
            <Image
              source={product.image}
              style={{ height: 180, width: "100%" }}
              contentFit="contain"
            />
          ) : null}
          <Row>
            <Chip
              label="Track it"
              selected={target === "diary"}
              onPress={() => setTarget("diary")}
            />
            <Chip
              label="Add to pantry"
              selected={target === "pantry"}
              onPress={() => setTarget("pantry")}
            />
          </Row>
          {target === "diary" &&
          typeof product.nutrition?.["Energy (kcal)"] === "number" ? (
            <>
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
              <PortionPicker
                meal={meal}
                item={{
                  code: product.barcode,
                  product_name: product.name,
                  brands: product.brand,
                  quantity: "",
                  image_front_small_url: product.image,
                  nutriments: {
                    "energy-kcal_100g": product.nutrition["Energy (kcal)"],
                    proteins_100g: product.nutrition["Protein (g)"],
                    carbohydrates_100g: product.nutrition["Carbohydrates (g)"],
                    fat_100g: product.nutrition["Fat (g)"],
                  },
                }}
                onAdd={(entry) => {
                  logFood({ ...entry, meal, day: dayKey() });
                  router.replace("/diary");
                }}
              />
            </>
          ) : target === "diary" ? (
            <T muted>
              This product has no calorie information. You can add it to your
              pantry or enter it yourself in the diary.
            </T>
          ) : (
            <>
              <T muted>{product.brand}</T>
              <FoodAmount
                item={{
                  id: product.id,
                  ingredientId: product.id,
                  name: product.name,
                  quantity: 100,
                  unit: "g",
                }}
                onAdd={(item) => {
                  add([item]);
                  if (router.canGoBack()) router.back();
                  else router.replace("/add");
                }}
              />
            </>
          )}
          {product.nutrition && Object.keys(product.nutrition).length ? (
            <>
              <Button
                secondary
                label={macros ? "Hide nutrition" : "See nutrition"}
                onPress={() => setMacros(!macros)}
              />
              {macros ? (
                <>
                  <T muted>Per 100 g / 100 ml, as listed on the package</T>
                  {Object.entries(product.nutrition).map(([name, value]) => (
                    <T key={name}>
                      {name}: {value}
                    </T>
                  ))}
                </>
              ) : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          {!scannedCode ? (
            <>
              <Field
                accessibilityLabel="Barcode digits"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
              />
              <Button
                label="Look up barcode"
                disabled={busy}
                onPress={() => void lookup(code)}
              />
            </>
          ) : null}
          {busy ? (
            <View style={{ gap: 14 }}>
              <Skeleton height={180} radius={20} />
              <Skeleton width="45%" height={14} />
              <Skeleton width="80%" height={22} />
              <SkeletonList rows={2} thumb={0} />
            </View>
          ) : null}
          {message ? <T accessibilityRole="alert">{message}</T> : null}
          <Button
            secondary
            label="Search"
            onPress={() => router.replace("/add")}
          />
        </>
      )}
      <T muted size={12}>
        Product data: Open Food Facts (ODbL).
      </T>
    </Screen>
  );
}
