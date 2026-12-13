import { useEffect, useState } from "react";
import { View, ScrollView, Pressable } from "react-native";
import { router } from "expo-router";
import {
  Plus,
  Minus,
  Trash2,
  Carrot,
  Milk,
  Package,
  ChevronDown,
  ChevronRight,
  ShoppingCart,
  Sparkles,
} from "lucide-react-native";
import { StyleSheet } from "react-native";
import { tokens } from "@/theme/tokens";
import {
  Screen,
  T,
  SearchBar,
  Row,
  Button,
  Chip,
  IconButton,
  Empty,
  Card,
} from "@/components/ui";
import { useCook } from "@/state/store";
import { ingredientById } from "@/data/catalog";
import { useTheme } from "@/theme/useTheme";
export default function Pantry() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [removed, setRemoved] = useState<
    ReturnType<typeof useCook.getState>["pantry"][number] | null
  >(null);
  const pantry = useCook((s) => s.pantry);
  const update = useCook((s) => s.updatePantry);
  const remove = useCook((s) => s.removePantry);
  const restore = useCook((s) => s.restorePantry);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(timer);
  }, [removed]);
  const c = useTheme();
  const result = pantry
    .filter(
      (i) =>
        i.name.toLowerCase().includes(query.toLowerCase()) &&
        (category === "All" ||
          ingredientById[i.ingredientId]?.category === category),
    )
    .sort((a, b) => (a.expires || "9999").localeCompare(b.expires || "9999"));
  return (
    <Screen
      tab
      style={{ gap: 18 }}
      title="Pantry"
      subtitle={
        pantry.length === 1
          ? "1 ingredient at home"
          : `${pantry.length} ingredients at home`
      }
      right={
        <>
          <IconButton
            icon={ShoppingCart}
            label="Shopping list"
            onPress={() => router.push("/shopping")}
          />
          <IconButton
            icon={Plus}
            label="Add ingredients"
            active
            onPress={() => router.push("/add")}
          />
        </>
      }
    >
      <SearchBar
        accessibilityLabel="Search pantry"
        placeholder="Search your kitchen"
        value={query}
        onChangeText={setQuery}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {["All", "Produce", "Fridge", "Cupboard"].map((x) => (
          <Chip
            key={x}
            label={x}
            selected={x === category}
            onPress={() => setCategory(x)}
          />
        ))}
      </ScrollView>
      {pantry.length ? (
        <Card
          onPress={() => router.push("/create")}
          label="Cook something with these"
          style={{ backgroundColor: c.ink }}
        >
          <Row style={{ gap: 14 }}>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: "rgba(255,255,255,0.14)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Sparkles size={22} color="#FFFFFF" strokeWidth={2} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T size={17} style={{ fontWeight: "700", color: "#FFFFFF" }}>
                Cook something with these
              </T>
              <T size={13} style={{ color: "rgba(255,255,255,0.7)" }}>
                The AI chef builds a recipe from your pantry
              </T>
            </View>
            <ChevronRight size={20} color="rgba(255,255,255,0.7)" />
          </Row>
        </Card>
      ) : null}
      {result.length ? (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: tokens.radius.lg,
            paddingHorizontal: 14,
            ...(c.dark ? { borderWidth: 1, borderColor: c.border } : null),
            ...tokens.shadow.card,
          }}
        >
          {result.map((item, index) => {
            const cat = ingredientById[item.ingredientId]?.category;
            const Icon =
              cat === "Produce" ? Carrot : cat === "Fridge" ? Milk : Package;
            return (
              <View
                key={item.id}
                style={{
                  borderTopWidth: index ? StyleSheet.hairlineWidth : 0,
                  borderColor: c.border,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Edit " + item.name}
                  accessibilityState={{ expanded: expanded === item.id }}
                  onPress={() =>
                    setExpanded(expanded === item.id ? null : item.id)
                  }
                  style={{ paddingVertical: 12 }}
                >
                  <Row>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: c.fill,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon color={c.text} size={22} strokeWidth={1.8} />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T size={16} style={{ fontWeight: "600" }}>
                        {item.name}
                      </T>
                      <T muted size={13}>
                        {item.expires
                          ? "Use by " + item.expires
                          : cat || "Added by you"}
                      </T>
                    </View>
                    <View
                      style={{
                        backgroundColor: c.fill,
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                      }}
                    >
                      <T size={13} style={{ fontWeight: "700" }} original>
                        {`${item.quantity} ${item.unit}`}
                      </T>
                    </View>
                    <ChevronDown
                      size={16}
                      color={c.muted}
                      style={{
                        transform: [
                          { rotate: expanded === item.id ? "180deg" : "0deg" },
                        ],
                      }}
                    />
                  </Row>
                </Pressable>
                {expanded === item.id ? (
                  <Row
                    style={{
                      paddingBottom: 14,
                      justifyContent: "space-between",
                    }}
                  >
                    <Row>
                      <IconButton
                        icon={Minus}
                        label={"Decrease " + item.name}
                        onPress={() => {
                          const next =
                            item.quantity - (item.unit === "piece" ? 1 : 25);
                          if (next <= 0) {
                            remove(item.id);
                            setRemoved(item);
                            setExpanded(null);
                          } else update(item.id, { quantity: next });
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
                              item.quantity + (item.unit === "piece" ? 1 : 25),
                          })
                        }
                      />
                    </Row>
                    <IconButton
                      icon={Trash2}
                      label={"Remove " + item.name}
                      onPress={() => {
                        remove(item.id);
                        setRemoved(item);
                        setExpanded(null);
                      }}
                    />
                  </Row>
                ) : null}
              </View>
            );
          })}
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
          <T style={{ color: c.onPrimary, flex: 1 }} numberOfLines={1}>
            {removed.name + " removed"}
          </T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Undo removing " + removed.name}
            onPress={() => {
              restore(removed);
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
      {!result.length ? (
        <>
          <Empty
            title={
              pantry.length
                ? "No matching ingredients"
                : "What’s in your kitchen?"
            }
            body="Add a few ingredients to find out what you can make."
          />
          <Button label="Add ingredients" onPress={() => router.push("/add")} />
        </>
      ) : null}
    </Screen>
  );
}
