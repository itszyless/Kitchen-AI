import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Check, ShoppingBasket, Trash2 } from "lucide-react-native";
import * as Haptics from "@/services/haptics";
import { ShoppingSwipe } from "@/components/ShoppingSwipe";
import {
  Back,
  Button,
  Card,
  Empty,
  Progress,
  Row,
  Screen,
  T,
} from "@/components/ui";
import { UndoBar } from "@/components/UndoBar";
import { ingredientById } from "@/data/catalog";
import type { ShoppingItem } from "@/domain/types";
import { amountText } from "@/domain/units";
import { useTranslate } from "@/i18n";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";

export default function Shopping() {
  const c = useTheme();
  const t = useTranslate();
  const [deleted, setDeleted] = useState<{
    item: ShoppingItem;
    index: number;
  } | null>(null);
  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 6000);
    return () => clearTimeout(timer);
  }, [deleted]);
  const items = useCook((s) => s.shopping);
  const restore = useCook((s) => s.restoreShopping);
  const remove = useCook((s) => s.removeShopping);
  const toggle = useCook((s) => s.toggleShopping);
  const stock = useCook((s) => s.stockShopping);
  const checked = items.filter((i) => i.checked).length;
  const left = items.length - checked;
  const take = (item: ShoppingItem, index: number) => {
    setDeleted({ item, index });
    remove(index);
  };
  return (
    <Screen
      footer={
        checked ? (
          <Button
            icon={ShoppingBasket}
            label={`Put ${checked} bought ${checked === 1 ? "item" : "items"} in pantry`}
            onPress={() => {
              stock();
              void Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success,
              ).catch(() => {});
            }}
          />
        ) : undefined
      }
      overlay={
        deleted ? (
          <View
            style={{
              width: "100%",
              maxWidth: 420,
              marginBottom: checked ? 78 : 0,
            }}
          >
            <UndoBar
              message="Item removed"
              onUndo={() => {
                restore(deleted.item, deleted.index);
                setDeleted(null);
              }}
            />
          </View>
        ) : null
      }
    >
      <Back title="Shopping list" />
      {items.length ? (
        <>
          <View style={{ gap: 12 }}>
            <T bold size={28} accessibilityRole="header">
              {left === 0 ? "All picked up" : `${left} left to pick up.`}
            </T>
            <Row>
              <Progress value={(checked / items.length) * 100} />
              <T muted size={13} original>
                {`${checked}/${items.length}`}
              </T>
            </Row>
          </View>
          <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
            {items.map((i, n) => {
              const name =
                ingredientById[i.ingredientId]?.name || i.ingredientId;
              const row = (
                <Row style={{ backgroundColor: c.surface, gap: 0 }}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: i.checked }}
                    aria-checked={i.checked}
                    accessibilityLabel={t(name)}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      toggle(n);
                    }}
                    style={({ pressed }) => ({
                      flex: 1,
                      paddingLeft: 18,
                      paddingRight: Platform.OS === "web" ? 6 : 18,
                      minHeight: 62,
                      justifyContent: "center",
                      backgroundColor: pressed ? c.soft : "transparent",
                    })}
                  >
                    <Row style={{ gap: 14 }}>
                      <View
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          borderWidth: 1.5,
                          borderColor: i.checked ? c.primary : c.border,
                          backgroundColor: i.checked
                            ? c.primary
                            : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {i.checked ? (
                          <Check
                            color={c.onPrimary}
                            size={16}
                            strokeWidth={3}
                          />
                        ) : null}
                      </View>
                      <T
                        muted={i.checked}
                        style={{
                          flex: 1,
                          fontWeight: "500",
                          textDecorationLine: i.checked
                            ? "line-through"
                            : "none",
                        }}
                      >
                        {name}
                      </T>
                      <T muted size={15}>
                        {amountText(i.quantity, i.unit)}
                      </T>
                    </Row>
                  </Pressable>
                  {Platform.OS === "web" ? (
                    // Swiping needs a touch screen; a mouse gets a visible button.
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("Delete") + ": " + t(name)}
                      onPress={() => take(i, n)}
                      style={({ pressed }) => ({
                        width: 52,
                        height: 62,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: pressed ? 0.5 : 1,
                      })}
                    >
                      <Trash2 size={18} color={c.muted} strokeWidth={1.9} />
                    </Pressable>
                  ) : null}
                </Row>
              );
              return (
                <View key={i.ingredientId + i.unit + i.checked}>
                  {n ? (
                    <View
                      style={{
                        height: 1,
                        marginLeft: 58,
                        backgroundColor: c.border,
                      }}
                    />
                  ) : null}
                  {Platform.OS === "web" ? (
                    row
                  ) : (
                    <ShoppingSwipe first={n === 0} onDelete={() => take(i, n)}>
                      {row}
                    </ShoppingSwipe>
                  )}
                </View>
              );
            })}
          </Card>
        </>
      ) : (
        <Empty
          icon={ShoppingBasket}
          title="Nothing to pick up yet"
          body="Open a recipe and add its missing ingredients here."
        >
          <Button
            label="Explore recipes"
            onPress={() => router.navigate("/discover")}
          />
        </Empty>
      )}
    </Screen>
  );
}
