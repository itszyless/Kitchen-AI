import { SkeletonImage } from "@/components/Skeleton";
import { useLanguage } from "@/i18n";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState } from "react";
import { View, Pressable, Share } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Bookmark,
  Share2,
  Check,
  Plus,
  Minus,
  ArrowLeft,
  Flame,
  Beef,
  Clock,
  Users,
  Wheat,
  Droplet,
  LucideIcon,
} from "lucide-react-native";
import { StatCard } from "@/components/metrics";
import { macroColors } from "@/components/diary";
import { goBack } from "@/lib/nav";
import {
  Back,
  Screen,
  T,
  Row,
  IconButton,
  Panel,
  Button,
  Empty,
  Progress,
} from "@/components/ui";
import { recipes, ingredientById } from "@/data/catalog";
import { eligible, match, available, substitutes } from "@/domain/matching";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { AISubstitutions } from "@/components/AISubstitutions";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = recipes.find((r) => r.id === id);
  const p = useCook((s) => s.preferences);
  const pantry = useCook((s) => s.pantry);
  const saved = useCook((s) => s.saved);
  const toggle = useCook((s) => s.toggleSaved);
  const addShopping = useCook((s) => s.addShopping);
  const [servings, setServings] = useState(
    Math.min(p.household || r?.servings || 2, 8),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const c = useTheme();
  const language = useLanguage((s) => s.language);
  const [original, setOriginal] = useState(false);
  const insets = useSafeAreaInsets();
  if (!r)
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          title="Recipe not found"
          body="Return to Discover to choose another recipe."
        />
      </Screen>
    );
  if (!eligible(r, p))
    return (
      <Screen>
        <Back title="Recipe" />
        <Empty
          title="This recipe doesn’t fit your preferences"
          body="It has been excluded based on your allergy or food preferences."
        />
      </Screen>
    );
  const m = match(r, pantry, servings);
  const start = () =>
    router.push({
      pathname: "/cook/[id]",
      params: { id: r.id, servings: String(servings) },
    });
  return (
    <Screen
      style={{ paddingTop: 0, gap: 18 }}
      footer={<Button label="Start cooking" onPress={start} />}
    >
      <View style={{ marginHorizontal: -20 }}>
        <SkeletonImage
          source={r.image}
          contentFit="cover"
          style={{ width: "100%", height: 340 }}
        />
        <Row
          style={{
            position: "absolute",
            top: Math.max(insets.top, 16),
            left: 16,
            right: 16,
            justifyContent: "space-between",
          }}
        >
          <PhotoButton icon={ArrowLeft} label="Go back" onPress={goBack} />
          <Row style={{ gap: 10 }}>
            <PhotoButton
              icon={Share2}
              label="Share recipe"
              onPress={() =>
                void Share.share({
                  message: r.title + ": " + r.subtitle + " From Kitchen AI.",
                }).catch(() => {})
              }
            />
            <PhotoButton
              icon={Bookmark}
              active={saved.includes(r.id)}
              label={saved.includes(r.id) ? "Unsave recipe" : "Save recipe"}
              onPress={() => toggle(r.id)}
            />
          </Row>
        </Row>
      </View>
      <View
        style={{
          marginHorizontal: -20,
          marginTop: -50,
          paddingHorizontal: 20,
          paddingTop: 24,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          backgroundColor: c.bg,
          gap: 16,
        }}
      >
        <Row style={{ justifyContent: "space-between" }}>
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
            }}
          >
            <T size={13} style={{ fontWeight: "600" }}>
              {r.source === "Kitchen AI" ? "Kitchen AI recipe" : "Community"}
            </T>
          </View>
          <T muted size={14}>
            {r.cuisine}
          </T>
        </Row>
        <View style={{ gap: 6 }}>
          <T bold size={30} original={original}>
            {r.title}
          </T>
          <T muted size={16} original={original}>
            {r.subtitle}
          </T>
        </View>
        {language === "de" ? (
          <Button
            secondary
            label={original ? "Show translation" : "Show original"}
            onPress={() => setOriginal(!original)}
          />
        ) : null}
        <Row
          style={{
            borderRadius: 24,
            borderWidth: 1.5,
            borderColor: c.border,
            padding: 18,
            gap: 14,
          }}
        >
          {r.calories > 0 ? (
            <>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: c.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Flame size={24} color={c.text} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <T muted size={14}>
                  Calories per serving
                </T>
                <T bold size={30} original style={{ letterSpacing: -0.8 }}>
                  {String(r.calories)}
                </T>
              </View>
            </>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <View style={{ gap: 8 }}>
            <Row style={{ gap: 6 }}>
              <Clock size={16} color={c.muted} />
              <T muted size={14} original>
                {r.minutes ? r.minutes + " min" : "–"}
              </T>
            </Row>
            <Row style={{ gap: 6 }}>
              <Users size={16} color={c.muted} />
              <T muted size={14}>
                {r.servings === 1 ? "1 serving" : r.servings + " servings"}
              </T>
            </Row>
          </View>
        </Row>
        {r.calories > 0 ? (
          <Row style={{ gap: 10 }}>
            <StatCard
              value={r.protein + " g"}
              label="Protein"
              icon={Beef}
              tint={macroColors.protein}
            />
            {r.carbs !== undefined ? (
              <StatCard
                value={r.carbs + " g"}
                label="Carbs"
                icon={Wheat}
                tint={macroColors.carbs}
              />
            ) : null}
            {r.fat !== undefined ? (
              <StatCard
                value={r.fat + " g"}
                label="Fat"
                icon={Droplet}
                tint={macroColors.fat}
              />
            ) : null}
          </Row>
        ) : null}
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 20,
            padding: 16,
            gap: 10,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <T bold size={15}>
              {m.score}% in your pantry
            </T>
            <T muted size={14}>
              {m.missing.length} missing
            </T>
          </Row>
          <Progress value={m.score} />
        </View>
      </View>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T bold size={22}>
          Ingredients
        </T>
        <Row style={{ gap: 8 }}>
          <IconButton
            icon={Minus}
            label="Fewer servings"
            onPress={() => {
              setServings((s) => Math.max(1, s - 1));
              setAdded(false);
            }}
          />
          <T bold>{servings} servings</T>
          <IconButton
            icon={Plus}
            label="More servings"
            onPress={() => {
              setServings((s) => Math.min(12, s + 1));
              setAdded(false);
            }}
          />
        </Row>
      </Row>
      {r.ingredients.map((i) => {
        const amount =
          Math.round(((i.quantity * servings) / r.servings) * 10) / 10;
        const owned = available(i, pantry) >= amount;
        const swaps = substitutes(i.ingredientId, p.allergies, pantry, p.diet);
        return (
          <View
            key={i.ingredientId}
            style={{
              gap: 12,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                "Ingredient details for " + ingredientById[i.ingredientId].name
              }
              onPress={() =>
                setSelected(selected === i.ingredientId ? null : i.ingredientId)
              }
            >
              <Row>
                {owned ? (
                  <Check size={20} color={c.primary} />
                ) : (
                  <Plus size={20} color={c.muted} />
                )}
                <View style={{ flex: 1 }}>
                  <T bold>{ingredientById[i.ingredientId].name}</T>
                  <T muted size={12}>
                    {owned
                      ? "You have it"
                      : i.optional
                        ? "Optional"
                        : "Missing"}
                    {swaps.some((s) => s.owned)
                      ? " · Substitute in pantry"
                      : ""}
                  </T>
                </View>
                <T>
                  {amount} {i.unit}
                </T>
              </Row>
            </Pressable>
            {selected === i.ingredientId ? (
              <Panel>
                <T bold>Substitution ideas</T>
                <AISubstitutions
                  ingredient={`${amount} ${i.unit} ${ingredientById[i.ingredientId].name}`}
                  recipe={
                    r.title +
                    "\nIngredients:\n" +
                    r.ingredients
                      .map(
                        (item) =>
                          `${item.quantity} ${item.unit} ${ingredientById[item.ingredientId].name}`,
                      )
                      .join("\n") +
                    "\nMethod:\n" +
                    r.steps.map((step) => step.body).join("\n")
                  }
                />
              </Panel>
            ) : null}
          </View>
        );
      })}
      <Button
        secondary
        disabled={!m.missing.length || added}
        label={
          added
            ? "Added to shopping list"
            : m.missing.length
              ? "Add missing ingredients to list"
              : "Pantry is ready"
        }
        onPress={() => {
          addShopping(m.missing);
          setAdded(true);
        }}
      />
      <T bold size={22}>
        A peek at the steps
      </T>
      {r.steps.map((s, n) => (
        <Row key={s.title} style={{ gap: 14 }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: c.surface,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <T bold size={14} original>
              {String(n + 1)}
            </T>
          </View>
          <T original={original} style={{ flex: 1 }}>
            {s.title}
          </T>
        </Row>
      ))}
      <T size={12} muted>
        Always check ingredient labels and allergy cross-contact risks.
      </T>
    </Screen>
  );
}

function PhotoButton({
  icon: Icon,
  label,
  onPress,
  active = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(0,0,0,0.42)",
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon
        size={21}
        color="#FFFFFF"
        fill={active ? "#FFFFFF" : "none"}
        strokeWidth={2}
      />
    </Pressable>
  );
}
