import { searchAlternatives } from "@/lib/food-terms";
import { useTranslate } from "@/i18n";
import { useCallback, useContext, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, router } from "expo-router";
import { SearchX, SlidersHorizontal, WifiOff } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CookSheet } from "@/components/CookSheet";
import { FoodCard } from "@/components/recipe/FoodCard";
import { Skeleton } from "@/components/Skeleton";
import {
  Button,
  Chip,
  Empty,
  IconButton,
  Row,
  SearchBar,
  T,
} from "@/components/ui";
import { recipes, ingredientById } from "@/data/catalog";
import { eligible, match, normalize } from "@/domain/matching";
import {
  filterGroups,
  matchesFilters,
  recipeCategories,
} from "@/domain/recipe-categories";
import {
  catalogMeta,
  libraryMeta,
  openCatalog,
  openLibrary,
} from "@/lib/recipe-meta";
import { useDebounced } from "@/lib/use-debounced";
import {
  eligibleLibrary,
  libraryCoverage,
  retryLibrary,
  useLibrary,
} from "@/state/library";
import { useCook } from "@/state/store";
import { TabBarInset, useLayout } from "@/theme/useLayout";
import { useTheme } from "@/theme/useTheme";

const catalog = recipes.map((recipe) => {
  const names = recipe.ingredients.map(
    (i) => ingredientById[i.ingredientId]?.name ?? i.ingredientId,
  );
  return {
    recipe,
    names,
    categories: recipeCategories({
      ...recipe,
      ingredients: names.map((name) => ({ name })),
    }),
    searchText: normalize(
      [recipe.title, recipe.cuisine, ...recipe.tags, ...names].join(" "),
    ),
  };
});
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
const PANTRY = "From my pantry";
const GAP = 14;

type Item = {
  id: string;
  title: string;
  image: string;
  meta: string;
  note?: string;
  library: boolean;
};

export default function Discover() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const tabBar = useContext(TabBarInset);
  const { page } = useLayout();
  const columns = page >= 1000 ? 4 : page >= 700 ? 3 : 2;
  const cardWidth = Math.floor((page - 40 - GAP * (columns - 1)) / columns);
  const list = useRef<FlatList<Item>>(null);
  const params = useLocalSearchParams<{ pantry?: string }>();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const q = normalize(useDebounced(query));
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const saved = useCook((s) => s.saved);
  const t = useTranslate();
  const { recipes: libraryRecipes, failed } = useLibrary();

  // Home links here with the pantry filter on; the parameter is used once.
  useFocusEffect(
    useCallback(() => {
      if (params.pantry !== "1") return;
      setFilters([PANTRY]);
      setQuery("");
      router.setParams({ pantry: undefined });
    }, [params.pantry]),
  );
  const selectFilter = (filter: string) => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    setFilters((current) =>
      filter === "All recipes"
        ? []
        : current.includes(filter)
          ? current.filter((f) => f !== filter)
          : [...current, filter],
    );
  };

  // Saving a recipe only changes the list while the "Saved" filter is on.
  const savedFilter = filters.includes("Saved") ? saved : null;
  const items = useMemo(() => {
    const fromPantry = filters.includes(PANTRY);
    const wanted = filters.filter((f) => f !== PANTRY);
    const words = q ? searchAlternatives(q.split(" "), t) : [];
    const has = (text: string) =>
      words.every((options) => options.some((w) => text.includes(w)));
    const own = catalog
      .filter(
        (x) =>
          eligible(x.recipe, p) &&
          matchesFilters(
            { categories: x.categories, cuisine: x.recipe.cuisine },
            wanted,
            savedFilter?.includes(x.recipe.id) ?? false,
          ) &&
          (has(x.searchText) || normalize(t(x.recipe.title)).includes(q)),
      )
      .map((x) => ({
        ...x,
        score: pantry.length ? match(x.recipe, pantry).score : 0,
      }))
      .filter((x) => !fromPantry || x.score > 0);
    if (fromPantry) own.sort((a, b) => b.score - a.score);
    const result: Item[] = own.map(({ recipe, score }) => ({
      id: recipe.id,
      title: recipe.title,
      image: recipe.image,
      meta: catalogMeta(recipe),
      note: score ? `${score}% pantry match` : undefined,
      library: false,
    }));
    if (!libraryRecipes) return result;
    const coverage = libraryCoverage(libraryRecipes, pantry);
    let found = eligibleLibrary(libraryRecipes, p).filter(
      (r) =>
        (!fromPantry || (coverage.get(r.id) ?? 0) > 0) &&
        (!wanted.length ||
          matchesFilters(r, wanted, savedFilter?.includes(r.id) ?? false)) &&
        has(r.searchText),
    );
    if (fromPantry) {
      const ratio = (r: (typeof found)[number]) =>
        (coverage.get(r.id) ?? 0) / Math.max(1, r.foods.length);
      found = [...found].sort((a, b) => ratio(b) - ratio(a));
    } else if (words.length) {
      // Title matches first, then recipes that only mention it in ingredients.
      const rank = new Map(
        found.map((r) => {
          const title = normalize(r.title);
          return [r.id, title.includes(q) ? 0 : has(title) ? 1 : 2];
        }),
      );
      found = [...found].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
    }
    for (const r of found) {
      const have = coverage.get(r.id) ?? 0;
      result.push({
        id: r.id,
        title: r.title,
        image: r.image,
        meta: libraryMeta(r),
        note: have ? `${have} of ${r.foods.length} ingredients` : undefined,
        library: true,
      });
    }
    return result;
  }, [filters, q, p, pantry, savedFilter, libraryRecipes, t]);

  const sheetFilters = filters.filter((f) => f !== PANTRY);
  const loading = !libraryRecipes && !failed;
  const chips = [
    "All recipes",
    ...(pantry.length ? [PANTRY] : []),
    // Selected filters from the sheet stay visible at the front.
    ...sheetFilters.filter((f) => !quickFilters.includes(f)),
    ...quickFilters,
  ];
  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T size={32} bold accessibilityRole="header">
          Recipes
        </T>
        <View>
          <IconButton
            card
            icon={SlidersHorizontal}
            label={
              sheetFilters.length
                ? `Recipe filters, ${sheetFilters.length} on`
                : "Recipe filters"
            }
            onPress={() => setSheetOpen(true)}
          />
          {sheetFilters.length ? (
            <View
              style={{
                pointerEvents: "none",
                position: "absolute",
                top: -3,
                right: -3,
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: c.primary,
                borderWidth: 2,
                borderColor: c.bg,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 4,
              }}
            >
              <T
                bold
                size={10}
                original
                style={{ color: c.onPrimary, lineHeight: 13 }}
              >
                {String(sheetFilters.length)}
              </T>
            </View>
          ) : null}
        </View>
      </Row>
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
        style={{ marginHorizontal: -20, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {chips.map((f) => (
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
      <Row style={{ justifyContent: "space-between" }}>
        <T muted size={14}>
          {items.length === 1 ? "1 recipe" : `${items.length} recipes`}
        </T>
        {filters.length ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => selectFilter("All recipes")}
            hitSlop={12}
          >
            <T size={14} style={{ fontWeight: "600" }}>
              Clear filters
            </T>
          </Pressable>
        ) : null}
      </Row>
      {filters.includes("Under 20 min") ? (
        <T muted size={13}>
          Only recipes with a confirmed total time are shown.
        </T>
      ) : null}
    </View>
  );
  const footer = loading ? (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: GAP,
        paddingTop: GAP,
      }}
    >
      {Array.from({ length: columns * 2 }, (_, n) => (
        <Skeleton
          key={n}
          width={cardWidth}
          height={Math.round(cardWidth * 0.78) + 86}
          radius={22}
        />
      ))}
    </View>
  ) : failed ? (
    <Empty
      icon={WifiOff}
      title="Something went wrong"
      body="Could not load your recipes. Please check your connection."
    >
      <Button secondary label="Try again" onPress={retryLibrary} />
    </Empty>
  ) : items.length ? (
    <T muted size={12} style={{ paddingTop: 24, textAlign: "center" }}>
      {p.allergies.length || p.customAllergies?.length
        ? "Library recipes from TheMealDB are screened for your allergies by ingredient name. This is not a guarantee, so always check the ingredient list."
        : "Library recipes from TheMealDB. Pantry matches compare ingredient names and skip basics like salt and oil."}
    </T>
  ) : (
    <Empty
      icon={SearchX}
      title="Nothing found"
      body="Try an ingredient or a cuisine, or change the filters. Allergy exclusions are always applied."
    />
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        ref={list}
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: GAP }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => (
          <FoodCard
            id={item.id}
            title={item.title}
            image={item.image}
            meta={item.meta}
            note={item.note}
            original={item.library}
            width={cardWidth}
            onOpen={item.library ? openLibrary : openCatalog}
          />
        )}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={7}
        style={{ flex: 1 }}
        contentContainerStyle={{
          width: "100%",
          maxWidth: page,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: 40 + tabBar,
          rowGap: GAP,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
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
              label={
                items.length === 1
                  ? "Show recipes"
                  : `Show ${items.length} recipes`
              }
              onPress={() => setSheetOpen(false)}
            />
          </View>
        </Row>
      </CookSheet>
    </View>
  );
}
