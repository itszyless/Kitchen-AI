import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { View, Pressable, ScrollView } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import * as Haptics from "@/services/haptics";
import { Plus, Check, X } from "lucide-react-native";
import {
  Screen,
  Back,
  T,
  Row,
  Chip,
  SearchBar,
  Field,
  Button,
  SectionHeader,
} from "@/components/ui";
import { recipes } from "@/data/catalog";
import { CookSheet } from "@/components/CookSheet";
import { ProductRow } from "@/components/ProductRow";
import { PortionPicker } from "@/components/PortionPicker";
import { SkeletonList } from "@/components/Skeleton";
import { useProductSearch } from "@/services/products/useProductSearch";
import type { SearchProduct } from "@/services/products/search";
import { dayKey } from "@/domain/activity";
import {
  DiaryEntry,
  Meal,
  meals,
  mealForTime,
  mealTotals,
  parseEntry,
} from "@/domain/diary";
import { eligible, normalize } from "@/domain/matching";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

export default function LogFood() {
  const params = useLocalSearchParams<{ meal?: string; day?: string }>();
  const c = useTheme();
  const today = dayKey();
  const day =
    params.day && /^\d{4}-\d{2}-\d{2}$/.test(params.day) && params.day <= today
      ? params.day
      : today;
  const [meal, setMeal] = useState<Meal>(
    meals.includes(params.meal as Meal) ? (params.meal as Meal) : mealForTime(),
  );
  const diary = useCook((s) => s.diary);
  const p = useCook((s) => s.preferences);
  const logFood = useCook((s) => s.logFood);
  const removeFood = useCook((s) => s.removeFood);
  const restoreFood = useCook((s) => s.restoreFood);
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [removed, setRemoved] = useState<DiaryEntry | null>(null);
  const [manual, setManual] = useState(false);
  const [portionOf, setPortionOf] = useState<SearchProduct | null>(null);
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(t);
  }, [removed]);
  useEffect(() => {
    if (!justAdded) return;
    const t = setTimeout(() => setJustAdded(null), 1600);
    return () => clearTimeout(t);
  }, [justAdded]);
  const entry = parseEntry(name, kcal, protein, carbs, fat);
  const logged = mealTotals(diary, day, meal);
  const [search, setSearch] = useState("");
  const deferred = useDeferredValue(search);
  const q = normalize(deferred);
  const { products, searching, searchError } = useProductSearch(
    search,
    p.country,
  );
  const options = useMemo(
    () =>
      recipes.filter(
        (r) =>
          r.calories > 0 &&
          eligible(r, p) &&
          (!q || normalize(r.title).includes(q)),
      ),
    [p, q],
  );
  const recent = useMemo(() => {
    const seen = new Set<string>();
    const list: DiaryEntry[] = [];
    for (let i = diary.length - 1; i >= 0 && list.length < 8; i--) {
      const e = diary[i];
      const key = e.name.toLowerCase();
      if (seen.has(key) || e.recipeId) continue;
      seen.add(key);
      if (!q || normalize(e.name).includes(q)) list.push(e);
    }
    return list;
  }, [diary, q]);
  const add = (e: {
    name: string;
    kcal: number;
    protein: number;
    carbs?: number;
    fat?: number;
    recipeId?: string;
  }) => {
    logFood({ ...e, day, meal });
    setJustAdded(e.recipeId ?? e.name);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
  };
  return (
    <Screen style={{ gap: 20 }}>
      <Back title={day === today ? "Log food · Today" : "Log food · " + day} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {meals.map((m) => (
          <Chip
            key={m}
            label={m}
            selected={m === meal}
            onPress={() => setMeal(m)}
          />
        ))}
      </ScrollView>
      {logged.items.length ? (
        <View style={{ gap: 8 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T bold size={20}>
              {meal}
            </T>
            <T muted size={15} original>{`${logged.kcal} kcal`}</T>
          </Row>
          {logged.items.map((item) => (
            <Row
              key={item.id}
              style={{
                backgroundColor: c.surface,
                borderRadius: 18,
                paddingLeft: 16,
                paddingRight: 6,
                paddingVertical: 6,
              }}
            >
              <View style={{ flex: 1, paddingVertical: 6 }}>
                <T bold size={16} original>
                  {item.name}
                </T>
                <T muted size={13} original>
                  {macroLine(item)}
                </T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove " + item.name}
                onPress={() => {
                  removeFood(item.id);
                  setRemoved(item);
                }}
                style={{
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} color={c.muted} />
              </Pressable>
            </Row>
          ))}
        </View>
      ) : null}
      {removed ? (
        <Row
          style={{
            backgroundColor: c.primary,
            borderRadius: 18,
            paddingLeft: 18,
            paddingRight: 6,
            paddingVertical: 6,
          }}
        >
          <T style={{ color: c.onPrimary, flex: 1 }} numberOfLines={1} original>
            {removed.name + " removed"}
          </T>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              restoreFood(removed);
              setRemoved(null);
            }}
            style={{ paddingHorizontal: 14, paddingVertical: 10 }}
          >
            <T bold style={{ color: c.onPrimary }}>
              Undo
            </T>
          </Pressable>
        </Row>
      ) : null}
      <SearchBar
        accessibilityLabel="Search foods"
        placeholder="Search foods, brands and recipes"
        value={search}
        onChangeText={setSearch}
        returnKeyType="search"
        autoCorrect={false}
      />
      {recent.length ? (
        <>
          <SectionHeader title="Recent" />
          <View style={{ gap: 8 }}>
            {recent.map((e) => {
              const done = justAdded === e.name;
              return (
                <Row
                  key={e.id}
                  style={{
                    gap: 12,
                    backgroundColor: c.surface,
                    borderRadius: 18,
                    paddingLeft: 16,
                    paddingRight: 8,
                    paddingVertical: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <T bold size={16} original numberOfLines={1}>
                      {e.name}
                    </T>
                    <T muted size={13} original>
                      {macroLine(e)}
                    </T>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Log " + e.name + " again"}
                    onPress={() =>
                      add({
                        name: e.name,
                        kcal: e.kcal,
                        protein: e.protein,
                        carbs: e.carbs,
                        fat: e.fat,
                      })
                    }
                    style={({ pressed }) => ({
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: done ? c.success : c.primary,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.8 : 1,
                    })}
                  >
                    {done ? (
                      <Check size={20} color="#FFFFFF" />
                    ) : (
                      <Plus size={20} color={c.onPrimary} strokeWidth={2.4} />
                    )}
                  </Pressable>
                </Row>
              );
            })}
          </View>
        </>
      ) : null}
      {options.length ? <SectionHeader title="From your recipes" /> : null}
      <View style={{ gap: 10 }}>
        {options.map((r) => {
          const done = justAdded === r.id;
          return (
            <Row key={r.id} style={{ gap: 14 }}>
              <Image
                source={r.image}
                style={{ width: 56, height: 56, borderRadius: 16 }}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <T bold size={16} numberOfLines={1}>
                  {r.title}
                </T>
                <T muted size={13} original>
                  {"1 serving · " +
                    macroLine({
                      kcal: r.calories,
                      protein: r.protein,
                      carbs: r.carbs,
                      fat: r.fat,
                    })}
                </T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Log one serving of " + r.title}
                onPress={() =>
                  add({
                    name: r.title,
                    kcal: r.calories,
                    protein: r.protein,
                    carbs: r.carbs,
                    fat: r.fat,
                    recipeId: r.id,
                  })
                }
                style={({ pressed }) => ({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: done ? c.success : c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                {done ? (
                  <Check size={20} color="#FFFFFF" />
                ) : (
                  <Plus size={20} color={c.onPrimary} strokeWidth={2.4} />
                )}
              </Pressable>
            </Row>
          );
        })}
      </View>
      {products.length || searching ? (
        <SectionHeader title="Foods and products" />
      ) : null}
      {searching && !products.length ? <SkeletonList rows={4} thumb={60} /> : null}
      <View>
        {products.map((item) => (
          <ProductRow
            key={item.code}
            item={item}
            onPress={() => setPortionOf(item)}
            right={
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: justAdded === item.code ? c.success : c.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {justAdded === item.code ? (
                  <Check size={20} color="#FFFFFF" />
                ) : (
                  <Plus size={20} color={c.onPrimary} strokeWidth={2.4} />
                )}
              </View>
            }
          />
        ))}
      </View>
      {searchError ? <T muted>{searchError}</T> : null}
      {q.length >= 2 &&
      !searching &&
      !searchError &&
      !products.length &&
      !options.length &&
      !recent.length ? (
        <View style={{ gap: 6, paddingVertical: 12 }}>
          <T bold size={18}>
            Nothing found
          </T>
          <T muted>Try another spelling or a brand name.</T>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => setManual(true)}
        style={{ minHeight: 44, justifyContent: "center", alignItems: "center" }}
      >
        <T muted size={14}>
          Can’t find it? <T bold size={14}>Enter it yourself</T>
        </T>
      </Pressable>
      {products.length ? (
        <T muted size={12}>
          Product data by Open Food Facts · ODbL. Values per 100 g from the
          package.
        </T>
      ) : null}
      <CookSheet
        visible={Boolean(portionOf)}
        onClose={() => setPortionOf(null)}
        title={portionOf?.product_name ?? "Portion"}
      >
        {portionOf ? (
          <PortionPicker
            key={portionOf.code}
            item={portionOf}
            meal={meal}
            onAdd={(e) => {
              add({ ...e });
              setJustAdded(portionOf.code);
              setPortionOf(null);
            }}
          />
        ) : null}
      </CookSheet>
      <CookSheet
        visible={manual}
        onClose={() => setManual(false)}
        title="Enter food"
      >
        <View style={{ gap: 12 }}>
          <Field
            accessibilityLabel="Food name"
            placeholder="Food name, e.g. Greek yogurt"
            value={name}
            onChangeText={setName}
            maxLength={60}
          />
          <Row style={{ gap: 10 }}>
            <Field
              accessibilityLabel="Calories"
              placeholder="kcal"
              keyboardType="numeric"
              value={kcal}
              onChangeText={setKcal}
              style={{ flex: 1 }}
            />
            <Field
              accessibilityLabel="Protein in grams"
              placeholder="Protein (g)"
              keyboardType="numeric"
              value={protein}
              onChangeText={setProtein}
              style={{ flex: 1 }}
            />
          </Row>
          <Row style={{ gap: 10 }}>
            <Field
              accessibilityLabel="Carbs in grams (optional)"
              placeholder="Carbs (g)"
              keyboardType="numeric"
              value={carbs}
              onChangeText={setCarbs}
              style={{ flex: 1 }}
            />
            <Field
              accessibilityLabel="Fat in grams (optional)"
              placeholder="Fat (g)"
              keyboardType="numeric"
              value={fat}
              onChangeText={setFat}
              style={{ flex: 1 }}
            />
          </Row>
          <Button
            label={"Add to " + meal}
            disabled={!entry}
            onPress={() => {
              if (!entry) return;
              add(entry);
              setName("");
              setKcal("");
              setProtein("");
              setCarbs("");
              setFat("");
              setManual(false);
            }}
          />
        </View>
      </CookSheet>
    </Screen>
  );
}

function macroLine(e: {
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
}) {
  const parts = [`${e.kcal} kcal`];
  if (e.protein) parts.push(`P ${e.protein}g`);
  if (e.carbs) parts.push(`C ${e.carbs}g`);
  if (e.fat) parts.push(`F ${e.fat}g`);
  return parts.join(" · ");
}
