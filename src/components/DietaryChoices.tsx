import { resolveAllergy } from "@/lib/food-terms";
import { AllergyNote } from "./AllergyNote";
import { useState } from "react";
import { View } from "react-native";
import {
  Leaf,
  ShieldCheck,
  Fish,
  Egg,
  Milk,
  Wheat,
  Nut,
  Sprout,
  Utensils,
} from "lucide-react-native";
import { OptionRow } from "./OptionRow";
import { T, SearchBar, Button } from "./ui";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import { useCook } from "@/state/store";
import { allergens, Allergen } from "@/domain/types";
import {
  otherAllergies,
  allergySearchTerms,
  foodPreferences,
} from "@/data/foodPreferences";
import { normalize } from "@/domain/matching";
const icons = {
  Milk,
  Eggs: Egg,
  Gluten: Wheat,
  Peanuts: Nut,
  "Tree nuts": Nut,
  Fish,
  Shellfish: Fish,
  Soy: Sprout,
  Vegetarian: Leaf,
  Vegan: Sprout,
  Pescatarian: Fish,
};
export function DietaryChoices({
  allergy = false,
  confirmed = false,
  selectionEnabled = true,
  onConfirm,
}: {
  allergy?: boolean;
  confirmed?: boolean;
  selectionEnabled?: boolean;
  onConfirm?: (selected: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const p = useCook((s) => s.preferences);
  const update = useCook((s) => s.updatePreferences);
  const c = useTheme();
  const t = useTranslate();
  const none =
    confirmed && !p.allergies.length && !(p.customAllergies ?? []).length;
  const all = [
    ...new Set(
      allergy
        ? [...allergens, ...otherAllergies, ...(p.customAllergies ?? [])]
        : [
            "Anything",
            "Vegetarian",
            "Vegan",
            ...foodPreferences,
            ...(p.foodPreferences ?? []),
          ],
    ),
  ];
  const selected = (name: string) =>
    selectionEnabled &&
    (allergy
      ? p.allergies.includes(name as Allergen) ||
        (p.customAllergies ?? []).includes(name)
      : (p.diet === name &&
          (name !== "Anything" || !(p.foodPreferences ?? []).length)) ||
        (p.foodPreferences ?? []).includes(name));
  const toggle = (name: string) => {
    if (!allergy && ["Anything", "Vegetarian", "Vegan"].includes(name)) {
      update({
        diet: name as typeof p.diet,
        foodPreferences:
          name === "Anything" || !selectionEnabled ? [] : p.foodPreferences,
      });
      onConfirm?.(true);
      return;
    }
    if (allergy) {
      let core = selectionEnabled ? p.allergies : [];
      let custom = selectionEnabled ? (p.customAllergies ?? []) : [];
      if (allergens.includes(name as Allergen))
        core = selected(name)
          ? core.filter((a) => a !== name)
          : [...core, name as Allergen];
      else
        custom = selected(name)
          ? custom.filter((a) => a !== name)
          : [...custom, name];
      update({ allergies: core, customAllergies: custom });
      onConfirm?.(core.length + custom.length > 0);
      return;
    }
    const current = selectionEnabled ? (p.foodPreferences ?? []) : [];
    const next = selected(name)
      ? current.filter((a) => a !== name)
      : [...current, name];
    const diet = selectionEnabled ? p.diet : "Anything";
    update({ foodPreferences: next, diet });
    onConfirm?.(next.length > 0 || diet !== "Anything");
  };
  const found = all.filter((name) =>
    normalize(
      name +
        " " +
        t(name) +
        " " +
        (allergySearchTerms[name] ?? "") +
        " " +
        t(allergySearchTerms[name] ?? ""),
    ).includes(normalize(query)),
  );
  return (
    <View style={{ gap: 10, paddingTop: 8 }}>
      <SearchBar
        accessibilityLabel={
          allergy ? "Search allergies" : "Search food preferences"
        }
        placeholder={
          allergy ? "Search allergies or foods…" : "Search eating styles…"
        }
        value={query}
        onChangeText={setQuery}
      />
      {allergy ? (
        <OptionRow
          many
          label="No food allergies"
          selected={none}
          icon={<ShieldCheck color={none ? c.onPrimary : c.text} size={22} />}
          onPress={() => {
            onConfirm?.(true);
            update({ allergies: [], customAllergies: [] });
          }}
        />
      ) : null}
      {found.map((name) => {
        const Icon =
          icons[name as keyof typeof icons] ??
          (allergy ? ShieldCheck : Utensils);
        const active = selected(name);
        return (
          <OptionRow
            key={name}
            many={
              allergy || !["Anything", "Vegetarian", "Vegan"].includes(name)
            }
            label={name}
            selected={active}
            icon={<Icon size={22} color={active ? c.onPrimary : c.text} />}
            onPress={() => toggle(name)}
          />
        );
      })}
      {query.trim().length >= 2 &&
      !all.some(
        (name) =>
          normalize(name) === normalize(query) ||
          normalize(t(name)) === normalize(query),
      ) ? (
        <Button
          secondary
          label="Add custom preference"
          onPress={() => {
            const name = allergy
              ? resolveAllergy(query, t)
              : query.trim().slice(0, 80);
            if (!selected(name)) toggle(name);
            setQuery("");
          }}
        />
      ) : null}
      {allergy ? <AllergyNote names={p.customAllergies} /> : null}
      {allergy ? (
        <T muted size={12}>
          Always check labels and cross-contact risks. Kitchen AI cannot
          guarantee an allergen-free meal.
        </T>
      ) : null}
    </View>
  );
}
