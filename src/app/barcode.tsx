import { useEffect, useState } from "react";
import { View } from "react-native";
import { Skeleton, SkeletonList } from "@/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { Barcode as BarcodeIcon } from "lucide-react-native";
import {
  Screen,
  Back,
  T,
  Button,
  Card,
  Field,
  IconTile,
  ListRow,
  Group,
} from "@/components/ui";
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
            <Card style={{ backgroundColor: "#FFFFFF" }}>
              <Image
                source={product.image}
                style={{ height: 180, width: "100%" }}
                contentFit="contain"
                transition={200}
              />
            </Card>
          ) : null}
          <View style={{ gap: 2 }}>
            <T bold size={26} original accessibilityRole="header">
              {product.name}
            </T>
            {product.brand ? (
              <T muted original>
                {product.brand}
              </T>
            ) : null}
          </View>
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
                  <Group title="Per 100 g / 100 ml, as listed on the package">
                    {Object.entries(product.nutrition).map(([name, value]) => (
                      <ListRow key={name} title={name} value={String(value)} />
                    ))}
                  </Group>
                </>
              ) : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          {!scannedCode ? (
            <Card
              style={{
                borderRadius: 28,
                padding: 24,
                gap: 16,
                alignItems: "center",
              }}
            >
              <IconTile icon={BarcodeIcon} size={72} />
              <View style={{ gap: 4, alignItems: "center" }}>
                <T
                  bold
                  size={24}
                  accessibilityRole="header"
                  style={{ textAlign: "center" }}
                >
                  Enter barcode
                </T>
                <T muted style={{ textAlign: "center" }}>
                  Please enter a valid food barcode (8, 12, 13 or 14 digits).
                </T>
              </View>
              <View style={{ width: "100%", gap: 12 }}>
                <Field
                  accessibilityLabel="Barcode digits"
                  placeholder="4006381333931"
                  value={code}
                  onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={14}
                  returnKeyType="search"
                  onSubmitEditing={() => {
                    if (code.length >= 8 && !busy) void lookup(code);
                  }}
                  style={{
                    textAlign: "center",
                    fontSize: 20,
                    letterSpacing: 1,
                  }}
                />
                <Button
                  label={busy ? "Searching…" : "Look up barcode"}
                  disabled={busy || code.length < 8}
                  onPress={() => void lookup(code)}
                />
              </View>
            </Card>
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
          {busy ? null : (
            <Button
              secondary
              label="Search"
              onPress={() =>
                router.replace(target === "pantry" ? "/products" : "/log")
              }
            />
          )}
        </>
      )}
      <T muted size={12} style={{ textAlign: "center" }}>
        Product data: Open Food Facts (ODbL).
      </T>
    </Screen>
  );
}
