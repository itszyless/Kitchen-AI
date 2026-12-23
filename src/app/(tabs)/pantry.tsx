import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Animated, {
  FadeIn,
  LinearTransition,
  useReducedMotion,
} from "react-native-reanimated";
import {
  Carrot,
  ChevronDown,
  Milk,
  Minus,
  Package,
  Plus,
  Refrigerator,
  ScanLine,
  Sparkles,
  Trash2,
} from "lucide-react-native";
import {
  Button,
  Card,
  Chip,
  Empty,
  Grid,
  IconButton,
  IconTile,
  Row,
  Screen,
  SearchBar,
  T,
} from "@/components/ui";
import { UndoBar } from "@/components/UndoBar";
import { ingredientById } from "@/data/catalog";
import { normalize } from "@/domain/matching";
import type { PantryItem } from "@/domain/types";
import { amountStep, amountText } from "@/domain/units";
import { useTranslate } from "@/i18n";
import { useCook } from "@/state/store";
import { useLayout } from "@/theme/useLayout";
import { useTheme } from "@/theme/useTheme";

const icons = { Produce: Carrot, Fridge: Milk } as Record<
  string,
  typeof Package
>;

export default function Pantry() {
  const c = useTheme();
  const t = useTranslate();
  const { wide } = useLayout();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [removed, setRemoved] = useState<PantryItem | null>(null);
  const pantry = useCook((s) => s.pantry);
  const update = useCook((s) => s.updatePantry);
  const remove = useCook((s) => s.removePantry);
  const restore = useCook((s) => s.restorePantry);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(timer);
  }, [removed]);
  const dated = pantry.some((i) => i.expires);
  const result = useMemo(
    () =>
      pantry
        .filter(
          (i) =>
            normalize(i.name + " " + t(i.name)).includes(normalize(query)) &&
            (category === "All" ||
              ingredientById[i.ingredientId]?.category === category),
        )
        .sort((a, b) =>
          (a.expires || "9999").localeCompare(b.expires || "9999"),
        ),
    [pantry, query, category, t],
  );
  const take = (item: PantryItem) => {
    remove(item.id);
    setRemoved(item);
    setExpanded(null);
  };
  return (
    <Screen
      width={wide ? "wide" : "phone"}
      style={{ gap: 18 }}
      overlay={
        removed ? (
          <UndoBar
            message={t(removed.name + " removed")}
            onUndo={() => {
              restore(removed);
              setRemoved(null);
            }}
          />
        ) : null
      }
    >
      <Row style={{ justifyContent: "space-between" }}>
        <T bold size={32} accessibilityRole="header">
          Pantry
        </T>
        <IconButton
          card
          icon={Plus}
          label="Add ingredients"
          onPress={() => router.push("/add")}
        />
      </Row>
      {pantry.length ? (
        <>
          <SearchBar
            accessibilityLabel="Search pantry"
            placeholder="Search your kitchen"
            value={query}
            onChangeText={setQuery}
          />
          <Row style={{ gap: 8, flexWrap: "wrap" }}>
            {["All", "Produce", "Fridge", "Cupboard"].map((x) => (
              <Chip
                key={x}
                label={x}
                selected={x === category}
                onPress={() => setCategory(x)}
              />
            ))}
          </Row>
          <View style={{ width: "100%", maxWidth: 420 }}>
            <Button
              icon={Sparkles}
              label="Cook something with these"
              onPress={() => router.push("/create")}
            />
          </View>
          <T muted size={14}>
            {(result.length === 1
              ? "1 ingredient"
              : `${result.length} ingredients`) +
              (dated ? " · Soonest expiry first" : "")}
          </T>
          <Grid columns={wide ? 2 : 1} gap={10}>
            {result.map((item) => {
              const cat = ingredientById[item.ingredientId]?.category;
              const open = expanded === item.id;
              return (
                <Animated.View
                  key={item.id}
                  layout={reduce ? undefined : LinearTransition.duration(200)}
                >
                  <Card
                    style={{
                      borderRadius: 20,
                      padding: 0,
                      gap: 0,
                      overflow: "hidden",
                    }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("Edit") + " " + t(item.name)}
                      accessibilityState={{ expanded: open }}
                      onPress={() => setExpanded(open ? null : item.id)}
                      style={({ pressed }) => ({
                        padding: 14,
                        backgroundColor: pressed ? c.soft : "transparent",
                      })}
                    >
                      <Row style={{ gap: 14 }}>
                        <IconTile icon={(cat && icons[cat]) || Package} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <T bold size={16}>
                            {item.name}
                          </T>
                          <T muted size={13}>
                            {item.expires
                              ? "Use by " + item.expires
                              : cat || "Added by you"}
                          </T>
                        </View>
                        <T bold size={15}>
                          {amountText(item.quantity, item.unit)}
                        </T>
                        <ChevronDown
                          size={16}
                          color={c.muted}
                          style={{
                            transform: [{ rotate: open ? "180deg" : "0deg" }],
                          }}
                        />
                      </Row>
                    </Pressable>
                    {open ? (
                      <Animated.View
                        entering={reduce ? undefined : FadeIn.duration(180)}
                      >
                        <Row
                          style={{
                            padding: 14,
                            paddingTop: 0,
                            justifyContent: "space-between",
                          }}
                        >
                          <Row style={{ gap: 12 }}>
                            <IconButton
                              icon={Minus}
                              label={"Decrease " + item.name}
                              onPress={() => {
                                const next =
                                  item.quantity -
                                  amountStep(item.quantity, item.unit);
                                if (next <= 0) take(item);
                                else update(item.id, { quantity: next });
                              }}
                            />
                            <T size={14} muted>
                              Adjust amount
                            </T>
                            <IconButton
                              icon={Plus}
                              label={"Increase " + item.name}
                              onPress={() =>
                                update(item.id, {
                                  quantity:
                                    item.quantity +
                                    amountStep(item.quantity + 1, item.unit),
                                })
                              }
                            />
                          </Row>
                          <IconButton
                            icon={Trash2}
                            label={"Remove " + item.name}
                            onPress={() => take(item)}
                          />
                        </Row>
                      </Animated.View>
                    ) : null}
                  </Card>
                </Animated.View>
              );
            })}
          </Grid>
          {!result.length ? (
            <Empty
              icon={Refrigerator}
              title="No matching ingredients"
              body="Try another spelling or a brand name."
            />
          ) : null}
        </>
      ) : (
        <Card style={{ paddingVertical: 8, paddingBottom: 24 }}>
          <Empty
            icon={Refrigerator}
            title="What’s in your kitchen?"
            body="Add a few ingredients to find out what you can make."
          />
          <View
            style={{
              gap: 10,
              width: "100%",
              maxWidth: 360,
              alignSelf: "center",
            }}
          >
            <Button
              icon={ScanLine}
              label="Scan your fridge"
              onPress={() =>
                router.push({
                  pathname: "/capture",
                  params: { mode: "fridge" },
                })
              }
            />
            <Button
              secondary
              icon={Plus}
              label="Add ingredients"
              onPress={() => router.push("/add")}
            />
          </View>
        </Card>
      )}
    </Screen>
  );
}
