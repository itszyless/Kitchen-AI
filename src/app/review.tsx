import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { useScan } from "@/state/scan";
import { router } from "expo-router";
import { goHome } from "@/lib/nav";
import { Trash2, CheckCircle2, ScanLine } from "lucide-react-native";
import {
  Screen,
  T,
  Back,
  Row,
  Field,
  Button,
  Chip,
  IconButton,
  Card,
  Empty,
} from "@/components/ui";
import { ingredients, ingredientById } from "@/data/catalog";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { quantitySchema } from "@/features/pantry/validation";
export default function Review() {
  const candidates = useScan((s) => s.candidates);
  const photo = useScan((s) => s.photo);
  const clearScan = useScan((s) => s.clear);
  const [items, setItems] = useState(
    candidates.map((c) => ({
      ...c,
      item: { ...c.item },
      amount: String(c.item.quantity),
    })),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const add = useCook((s) => s.addPantry);
  const c = useTheme();
  const save = () => {
    if (items.some((i) => !quantitySchema.safeParse(i.amount).success)) {
      setError("Enter a positive amount for every item.");
      return;
    }
    add(
      items.map((i) => ({
        ...i.item,
        id: Date.now() + "-" + i.item.ingredientId,
        quantity: quantitySchema.parse(i.amount),
      })),
    );
    clearScan();
    goHome("/pantry");
  };
  return (
    <Screen
      footer={
        <Button label="Add to pantry" disabled={!items.length} onPress={save} />
      }
    >
      <Back title="Review ingredients" />
      <Row>
        <CheckCircle2 color={c.text} size={24} />
        <T muted size={13} style={{ flex: 1 }}>
          Recognition suggestions · Check every name and amount.
        </T>
      </Row>
      {photo ? (
        <Image
          source={photo}
          contentFit="cover"
          style={{ height: 200, borderRadius: 24 }}
        />
      ) : null}
      {!items.length ? (
        <Empty
          icon={ScanLine}
          title="Nothing to review"
          body="Take a photo of your ingredients"
        >
          <Button
            label="Scan a photo"
            onPress={() => router.replace("/capture")}
          />
        </Empty>
      ) : null}
      {items.map((entry) => (
        <Card key={entry.item.id}>
          <Row>
            <View style={{ flex: 1 }}>
              <T size={17} bold>
                {entry.item.name}
              </T>
              <T size={13} muted>
                {entry.confidence < 0.8
                  ? "Please check this match"
                  : "Suggested match"}
              </T>
            </View>
            <Chip
              label="Correct"
              selected={editing === entry.item.id}
              onPress={() =>
                setEditing(editing === entry.item.id ? null : entry.item.id)
              }
            />
            <IconButton
              icon={Trash2}
              label={"Remove " + entry.item.name}
              onPress={() =>
                setItems(items.filter((i) => i.item.id !== entry.item.id))
              }
            />
          </Row>
          <Row style={{ flexWrap: "wrap" }}>
            <Field
              accessibilityLabel={"Amount for " + entry.item.name}
              keyboardType="decimal-pad"
              value={entry.amount}
              onChangeText={(amount) =>
                setItems(
                  items.map((i) =>
                    i.item.id === entry.item.id ? { ...i, amount } : i,
                  ),
                )
              }
              style={{ flex: 1, minWidth: 90 }}
            />
            <Row style={{ gap: 6 }}>
              {(["g", "ml", "piece"] as const).map((unit) => (
                <Chip
                  key={unit}
                  label={unit === "piece" ? "pcs" : unit}
                  selected={entry.item.unit === unit}
                  onPress={() =>
                    setItems(
                      items.map((i) =>
                        i.item.id === entry.item.id
                          ? { ...i, item: { ...i.item, unit } }
                          : i,
                      ),
                    )
                  }
                />
              ))}
            </Row>
          </Row>
          {editing === entry.item.id ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {ingredients.map((i) => (
                <Chip
                  key={i.id}
                  label={i.name}
                  selected={entry.item.ingredientId === i.id}
                  onPress={() => {
                    setItems(
                      items.map((e) =>
                        e.item.id === entry.item.id
                          ? {
                              ...e,
                              item: {
                                ...e.item,
                                ingredientId: i.id,
                                name: ingredientById[i.id].name,
                              },
                              confidence: 1,
                            }
                          : e,
                      ),
                    );
                    setEditing(null);
                  }}
                />
              ))}
            </View>
          ) : null}
        </Card>
      ))}
      {error ? <T style={{ color: c.danger }}>{error}</T> : null}
    </Screen>
  );
}
