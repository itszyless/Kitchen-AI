import { useState } from "react";
import { Pressable } from "react-native";
import { Plus, SearchX } from "lucide-react-native";
import {
  Back,
  Button,
  Card,
  Empty,
  Group,
  ListRow,
  Screen,
  SearchBar,
  Segmented,
  T,
} from "@/components/ui";
import { CookSheet } from "@/components/CookSheet";
import { FoodAmount } from "@/components/FoodAmount";
import { useCook } from "@/state/store";
import { searchIngredients, normalize } from "@/domain/matching";
import { PantryItem } from "@/domain/types";
import { createId } from "@/domain/id";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import * as Haptics from "@/services/haptics";
import { AddCircle } from "@/components/AddCircle";
import { amountText } from "@/domain/units";
import { searchProducts } from "@/services/products/search";
import { ProductRow } from "@/components/ProductRow";
import { SkeletonList } from "@/components/Skeleton";
import { router } from "expo-router";
export default function Add() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PantryItem | null>(null);
  const [mode, setMode] = useState<"Ingredients" | "Products">("Ingredients");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<
    Awaited<ReturnType<typeof searchProducts>>
  >([]);
  const history = useCook((s) => s.foodHistory);
  const add = useCook((s) => s.addPantry);
  const country = useCook((s) => s.preferences.country);
  const c = useTheme();
  const t = useTranslate();
  const items = query.trim()
    ? searchIngredients("").filter((i) =>
        normalize([i.name, ...i.aliases, t(i.name)].join(" ")).includes(
          normalize(query),
        ),
      )
    : searchIngredients("");
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [cutoff] = useState(() => Date.now() - 60 * 86400000);
  // The latest entry per food is enough to add it again.
  const seen = new Set<string>();
  const recent = history.filter(
    (i) =>
      Date.parse(i.addedAt) > cutoff &&
      !seen.has(i.ingredientId) &&
      seen.add(i.ingredientId),
  );
  const save = (item: PantryItem) => {
    add([{ ...item, id: createId(item.ingredientId), expires: undefined }]);
    setSelected(null);
    setJustAdded(item.ingredientId);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
  };
  return (
    <Screen>
      <Back title="Add to your pantry" />
      <SearchBar
        accessibilityLabel="Search ingredients"
        placeholder="Food, brand or product…"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        onSubmitEditing={() => {
          if (mode === "Products") void search();
        }}
      />
      <Segmented
        label="Search"
        options={[
          { value: "Ingredients", label: "Ingredients" },
          { value: "Products", label: "Products" },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === "Ingredients" ? (
        items.length ? (
          <Group>
            {items.map((i) => (
              <ListRow
                key={i.id}
                title={i.name}
                body={i.category}
                onPress={() =>
                  setSelected({
                    id: i.id,
                    ingredientId: i.id,
                    name: i.name,
                    quantity: 100,
                    unit: "g",
                  })
                }
                right={<Plus size={20} color={c.text} />}
              />
            ))}
          </Group>
        ) : query.trim() ? (
          <Empty
            icon={SearchX}
            title="No matching ingredients"
            body="Try another spelling or a brand name."
          />
        ) : null
      ) : null}
      {!query.trim() && recent.length ? (
        <Group title="Recently added">
          {recent.slice(0, 20).map((item, n) => (
            <ListRow
              key={item.addedAt + item.id + n}
              title={item.name}
              body={amountText(item.quantity, item.unit)}
              onPress={() => setSelected(item)}
              action={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("Add to pantry") + ": " + t(item.name)}
                  hitSlop={8}
                  onPress={() => save(item)}
                >
                  <AddCircle size={34} done={justAdded === item.ingredientId} />
                </Pressable>
              }
            />
          ))}
        </Group>
      ) : null}
      {mode === "Ingredients" ? null : (
        <>
          <Button
            label={busy ? "Searching…" : "Search"}
            disabled={busy || query.trim().length < 2}
            onPress={() => void search()}
          />
          {busy ? <SkeletonList rows={6} thumb={60} /> : null}
          {results.length ? (
            <Card style={{ paddingVertical: 4, gap: 0 }}>
              {results.map((p) => (
                <ProductRow
                  key={p.code}
                  item={p}
                  onPress={() =>
                    router.push({
                      pathname: "/barcode",
                      params: { code: p.code, to: "pantry" },
                    })
                  }
                />
              ))}
            </Card>
          ) : null}
          {error ? <T accessibilityRole="alert">{error}</T> : null}
        </>
      )}
      <CookSheet
        title="Add to pantry"
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <FoodAmount key={selected.id} item={selected} onAdd={save} />
        ) : null}
      </CookSheet>
    </Screen>
  );
  async function search() {
    setBusy(true);
    setError("");
    try {
      setResults(await searchProducts(query, country));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
}
