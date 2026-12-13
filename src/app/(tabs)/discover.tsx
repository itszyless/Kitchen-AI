import { SkeletonImage } from "@/components/Skeleton";
import {
  filterGroups,
  matchesFilters,
  recipeCategories,
} from "@/domain/recipe-categories";
import { router, useLocalSearchParams } from "expo-router";
import {
  recipeLibrary,
  libraryEligible,
  libraryThumb,
} from "@/data/recipeLibrary";
import { SlidersHorizontal } from "lucide-react-native";
import { CookSheet } from "@/components/CookSheet";
import { useDeferredValue, useMemo, useState } from "react";
import { foodMatches, pantryCoverage } from "@/domain/foods";
import { libraryKcal } from "@/components/recipe/LibraryCard";
import { View, ScrollView, Pressable } from "react-native";
import {
  Screen,
  T,
  SearchBar,
  Chip,
  Row,
  Empty,
  IconButton,
  Button,
  Card,
} from "@/components/ui";
import { useTheme } from "@/theme/useTheme";
import { RecipeCard } from "@/components/RecipeCard";
import { recipes, ingredientById } from "@/data/catalog";
import { eligible, normalize, match } from "@/domain/matching";
import { useCook } from "@/state/store";
const catalogCategories = new Map(
  recipes.map((r) => [
    r.id,
    recipeCategories({
      ...r,
      ingredients: r.ingredients.map((i) => ({
        name: ingredientById[i.ingredientId]?.name ?? i.ingredientId,
      })),
    }),
  ]),
);
const quickFilters = [
  "Quick & easy",
  "Main course",
  "Vegetarian",
  "Protein-rich",
  "Chicken",
  "Beef",
  "Seafood",
  "Pasta",
  "Italian",
  "Dessert",
  "Breakfast",
  "Soup",
  "Salad",
  "Saved",
];

export default function Discover() {
  const c = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [query, setQuery] = useState("");
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filters, setFilters] = useState<string[]>(() =>
    params.filter === "pantry" ? ["From my pantry"] : [],
  );
  // Home can open this tab with the pantry filter while it is already mounted.
  const [lastParam, setLastParam] = useState(params.filter);
  if (params.filter !== lastParam) {
    setLastParam(params.filter);
    if (params.filter === "pantry") setFilters(["From my pantry"]);
  }
  const selectFilter = (filter: string) => {
    setVisibleCount(20);
    setFilters((current) =>
      filter === "All recipes"
        ? []
        : current.includes(filter)
          ? current.filter((f) => f !== filter)
          : [...current, filter],
    );
  };
  const deferredQuery = useDeferredValue(query);
  const q = normalize(deferredQuery);
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const saved = useCook((s) => s.saved);
  const fromPantry = filters.includes("From my pantry");
  const categoryFilters = filters.filter((f) => f !== "From my pantry");
  const result = recipes
    .filter((r) => eligible(r, p))
    .filter((r) =>
      matchesFilters(
        { categories: catalogCategories.get(r.id) ?? [], cuisine: r.cuisine },
        categoryFilters,
        saved.includes(r.id),
      ),
    )
    .filter((r) =>
      q
        .split(" ")
        .every((t) =>
          normalize(
            [
              r.title,
              r.cuisine,
              ...r.tags,
              ...r.ingredients.map((i) => ingredientById[i.ingredientId].name),
            ].join(" "),
          ).includes(t),
        ),
    );
  const pantryNames = useMemo(() => pantry.map((i) => i.name), [pantry]);
  const coverage = useMemo(() => {
    const map = new Map<string, { have: number; total: number }>();
    if (!pantryNames.length) return map;
    for (const r of recipeLibrary) {
      const have = r.foods.filter((f) =>
        pantryNames.some((n) => foodMatches(n, f)),
      ).length;
      map.set(r.id, { have, total: r.foods.length });
    }
    return map;
  }, [pantryNames]);
  const shown = result
    .map((r) => ({
      recipe: r,
      score: Math.max(
        match(r, pantry).score,
        pantryCoverage(
          r.ingredients.map((i) => ingredientById[i.ingredientId]?.name ?? ""),
          pantryNames,
        ).score,
      ),
    }))
    .filter((x) => !fromPantry || x.score > 0)
    .sort((a, b) => (fromPantry ? b.score - a.score : 0));
  const libraryAll = useMemo(
    () =>
      recipeLibrary.filter(
        (r) =>
          libraryEligible(r, p) &&
          matchesFilters(r, categoryFilters, saved.includes(r.id)) &&
          (!q || q.split(" ").every((t) => r.searchText.includes(t))),
      ),
    // categoryFilters is derived from filters
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p, filters, saved, q],
  );
  const library = (() => {
    if (!fromPantry) {
      if (!q) return libraryAll;
      // Title matches first, then recipes that only mention it in ingredients.
      const rank = (title: string) => {
        const t = normalize(title);
        return t.includes(q)
          ? 0
          : q.split(" ").every((w) => t.includes(w))
            ? 1
            : 2;
      };
      return libraryAll
        .map((r, i) => ({ r, i, k: rank(r.title) }))
        .sort((a, b) => a.k - b.k || a.i - b.i)
        .map(({ r }) => r);
    }
    const ratio = (id: string) => {
      const c = coverage.get(id);
      return c && c.total ? c.have / c.total : 0;
    };
    return libraryAll
      .filter((r) => (coverage.get(r.id)?.have ?? 0) > 0)
      .sort((a, b) => ratio(b.id) - ratio(a.id));
  })();
  return (
    <Screen
      tab
      style={{ gap: 18 }}
      title="Recipes"
      subtitle={
        fromPantry ? "Cook with what you have" : "What are you hungry for?"
      }
      right={
        <View>
          <IconButton
            icon={SlidersHorizontal}
            label={
              categoryFilters.length
                ? `Recipe filters, ${categoryFilters.length} on`
                : "Recipe filters"
            }
            onPress={() => setSheetOpen(true)}
          />
          {categoryFilters.length ? (
            <View
              style={{
                pointerEvents: "none",
                position: "absolute",
                top: -2,
                right: -2,
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: "#E0565B",
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 5,
              }}
            >
              <T bold size={11} original style={{ color: "#FFFFFF" }}>
                {String(categoryFilters.length)}
              </T>
            </View>
          ) : null}
        </View>
      }
    >
      <SearchBar
        accessibilityLabel="Search recipes"
        placeholder="Recipes, ingredients, cuisines…"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {[
          "All recipes",
          ...(pantry.length ? ["From my pantry"] : []),
          // Selected filters from the sheet stay visible at the front.
          ...filters.filter(
            (f) => f !== "From my pantry" && !quickFilters.includes(f),
          ),
          ...quickFilters,
        ].map((f) => (
          <Chip
            key={f}
            label={f}
            selected={
              f === "All recipes" ? filters.length === 0 : filters.includes(f)
            }
            onPress={() => selectFilter(f)}
          />
        ))}
      </ScrollView>

      {filters.includes("Under 20 min") ? (
        <T muted size={13}>
          Only recipes with a confirmed total time are shown.
        </T>
      ) : null}
      <Row style={{ justifyContent: "space-between" }}>
        <T muted size={13} original>
          {`${shown.length + library.length} recipes`}
        </T>
        {filters.length ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => selectFilter("All recipes")}
            hitSlop={10}
          >
            <T bold size={13}>
              Clear filters
            </T>
          </Pressable>
        ) : (
          <T muted size={13}>
            Tailored to your food preferences
          </T>
        )}
      </Row>
      <View style={{ gap: 10 }}>
        {shown.map(({ recipe: r, score }) => (
          <RecipeCard
            key={r.id}
            recipe={r}
            score={pantry.length ? score : undefined}
            compact
          />
        ))}
        {library.slice(0, visibleCount).map((r) => (
          <Card
            key={r.id}
            label={r.title}
            padding={10}
            onPress={() =>
              router.push({ pathname: "/library/[id]", params: { id: r.id } })
            }
          >
            <Row style={{ gap: 14 }}>
              <SkeletonImage
                source={libraryThumb(r.image)}
                recyclingKey={r.id}
                cachePolicy="memory-disk"
                style={{ width: 92, height: 92, borderRadius: 16 }}
                contentFit="cover"
              />
              <View style={{ flex: 1, gap: 5 }}>
                <T size={16} style={{ fontWeight: "700" }} numberOfLines={2}>
                  {r.title}
                </T>
                <T muted size={13}>
                  {[
                    r.cuisine,
                    ...r.categories
                      .filter(
                        (k) => k !== "Main course" && k !== "Miscellaneous",
                      )
                      .slice(0, 2),
                    r.minutes ? r.minutes + " min" : "",
                    libraryKcal(r) ? libraryKcal(r) + " kcal" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </T>
                {coverage.get(r.id)?.have ? (
                  <T
                    size={12}
                    style={{ fontWeight: "700", color: c.success }}
                    original
                  >
                    {`${coverage.get(r.id)!.have} of ${coverage.get(r.id)!.total} in your pantry`}
                  </T>
                ) : null}
              </View>
            </Row>
          </Card>
        ))}
      </View>
      {library.length ? (
        <T muted size={12}>
          {p.allergies.length || p.customAllergies?.length
            ? "Library recipes from TheMealDB are screened for your allergies by ingredient name. This is not a guarantee, so always check the ingredient list."
            : "Library recipes from TheMealDB. Pantry matches compare ingredient names and skip basics like salt and oil."}
        </T>
      ) : null}
      {library.length > visibleCount ? (
        <Button
          label="Load more recipes"
          secondary
          onPress={() => setVisibleCount((n) => n + 20)}
        />
      ) : null}
      {!shown.length && !library.length ? (
        <Empty
          title="A fresh search?"
          body="Try an ingredient or a cuisine, or change the filters. Allergy exclusions are always applied."
        />
      ) : null}
      <CookSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Your kind of cooking"
      >
        <T muted size={14}>
          Pick as many as you like. Choices in the same group are combined with
          “or”, different groups narrow it down. Allergy exclusions always stay
          on.
        </T>
        {filterGroups.map((g) => (
          <View key={g.id} style={{ gap: 10 }}>
            <T bold size={16}>
              {g.title}
            </T>
            <Row style={{ flexWrap: "wrap", gap: 8 }}>
              {g.options.map((f) => (
                <Chip
                  key={f}
                  label={f}
                  selected={filters.includes(f)}
                  onPress={() => selectFilter(f)}
                />
              ))}
            </Row>
          </View>
        ))}
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Button
              secondary
              label="Clear all"
              disabled={!filters.length}
              onPress={() => selectFilter("All recipes")}
            />
          </View>
          <View style={{ flex: 1.4 }}>
            <Button
              label={`Show ${shown.length + library.length} recipes`}
              onPress={() => setSheetOpen(false)}
            />
          </View>
        </Row>
      </CookSheet>
    </Screen>
  );
}
