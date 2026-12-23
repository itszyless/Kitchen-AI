import { useTranslate } from "@/i18n";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ChevronDown, SearchX } from "lucide-react-native";
import { ProductRow } from "@/components/ProductRow";
import { SkeletonList } from "@/components/Skeleton";
import {
  Back,
  Button,
  Card,
  Empty,
  Screen,
  SearchBar,
  T,
} from "@/components/ui";
import { CookSheet } from "@/components/CookSheet";
import {
  productCountries,
  searchProducts,
  SearchProduct,
} from "@/services/products/search";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

export default function Products() {
  const c = useTheme();
  const t = useTranslate();
  const preferred = useCook((s) => s.preferences.country);
  const [country, setCountry] = useState(
    productCountries.some(([code]) => code === preferred) ? preferred : "WORLD",
  );
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [countryOpen, setCountryOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const search = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setSearched(false);
    setResults([]);
    try {
      const items = await searchProducts(query, country, controller.signal);
      if (!controller.signal.aborted) {
        setResults(items);
        setSearched(true);
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error ? e.message : "Please try searching again.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  return (
    <Screen>
      <Back title="Search food products" />
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Food, brand or product…"
        accessibilityLabel="Search food products"
        returnKeyType="search"
        onSubmitEditing={() => {
          if (query.trim().length > 1) void search();
        }}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Choose product country")}
          onPress={() => setCountryOpen(true)}
          style={{
            flex: 1,
            minHeight: 48,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <T style={{ fontWeight: "500" }}>
            {productCountries.find(([code]) => code === country)?.[1]}
          </T>
          <ChevronDown size={18} color={c.text} />
        </Pressable>
        <Button
          small
          label={busy ? "Searching…" : "Search"}
          disabled={busy || query.trim().length < 2}
          onPress={() => void search()}
        />
      </View>
      {error ? <T accessibilityRole="alert">{error}</T> : null}
      {searched && !results.length ? (
        <View style={{ gap: 12 }}>
          <Empty
            title="No matches yet"
            body="Try a different spelling, brand, or search worldwide."
            icon={SearchX}
          />
          <Button
            secondary
            label="Scan a barcode"
            onPress={() =>
              router.push({
                pathname: "/capture",
                params: { mode: "barcode", to: "pantry" },
              })
            }
          />
          <Button
            secondary
            label="Add food manually"
            onPress={() =>
              router.push({ pathname: "/barcode", params: { to: "pantry" } })
            }
          />
        </View>
      ) : null}
      {busy ? <SkeletonList rows={6} thumb={60} /> : null}
      {results.length ? (
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {results.map((item) => (
            <ProductRow
              key={item.code}
              item={item}
              onPress={() =>
                router.push({
                  pathname: "/barcode",
                  params: { code: item.code, to: "pantry" },
                })
              }
            />
          ))}
        </Card>
      ) : null}
      <T muted size={12} style={{ textAlign: "center" }}>
        Product information by Open Food Facts · ODbL. Always check the package
        for allergens.
      </T>
      <CookSheet
        visible={countryOpen}
        onClose={() => setCountryOpen(false)}
        title="Search in"
      >
        {productCountries.map(([code, name]) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityState={{ selected: code === country }}
            onPress={() => {
              request.current?.abort();
              setBusy(false);
              setCountry(code);
              setSearched(false);
              setResults([]);
              setCountryOpen(false);
            }}
            style={{
              minHeight: 52,
              justifyContent: "center",
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <T bold={country === code}>{name}</T>
          </Pressable>
        ))}
      </CookSheet>
    </Screen>
  );
}
