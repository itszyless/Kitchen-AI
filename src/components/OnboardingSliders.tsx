import { View } from "react-native";
import { ChefHat, CookingPot, Flame, User } from "lucide-react-native";
import { StepSlider } from "@/components/StepSlider";
import { T, Row } from "@/components/ui";
import { useTheme } from "@/theme/useTheme";
import type { Preferences } from "@/domain/types";

type Skill = Preferences["skill"];
const skills: { value: Skill; Icon: typeof ChefHat; text: string }[] = [
  {
    value: "Getting started",
    Icon: CookingPot,
    text: "Simple steps, few tools and clear timings.",
  },
  {
    value: "Comfortable",
    Icon: Flame,
    text: "Everyday recipes with a little technique.",
  },
  {
    value: "Confident",
    Icon: ChefHat,
    text: "Bring on the knife work and bolder dishes.",
  },
];

export const householdLabel = (n: number) =>
  n >= 8 ? "8+ people" : n === 1 ? "Just me" : `${n} people`;

export function SkillSlider({
  value,
  onChange,
}: {
  value: Skill;
  onChange: (v: Skill) => void;
}) {
  const c = useTheme();
  const index = Math.max(
    0,
    skills.findIndex((s) => s.value === value),
  );
  const { Icon, text, value: name } = skills[index];
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        gap: 28,
        paddingVertical: 24,
      }}
    >
      <View style={{ alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: c.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={42} color={c.text} strokeWidth={1.75} />
        </View>
        <T bold size={24}>
          {name}
        </T>
        <T muted size={15} style={{ textAlign: "center" }}>
          {text}
        </T>
      </View>
      <View style={{ gap: 6 }}>
        <StepSlider
          steps={skills.length}
          value={index}
          onChange={(i) => onChange(skills[i].value)}
          label="Cooking experience"
          valueText={name}
        />
        <Row style={{ justifyContent: "space-between" }}>
          <T muted size={13}>
            Beginner
          </T>
          <T muted size={13}>
            Pro
          </T>
        </Row>
      </View>
    </View>
  );
}

export function HouseholdSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const c = useTheme();
  const n = Math.min(Math.max(Math.round(value) || 2, 1), 8);
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        gap: 28,
        paddingVertical: 24,
      }}
    >
      <View style={{ alignItems: "center", gap: 14 }}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 4,
            maxWidth: 240,
            minHeight: 84,
            alignItems: "center",
          }}
        >
          {Array.from({ length: n }, (_, i) => (
            <User
              key={i}
              size={n > 4 ? 34 : 42}
              color={c.text}
              fill={c.text}
              strokeWidth={1.5}
            />
          ))}
        </View>
        <T bold size={24}>
          {householdLabel(n)}
        </T>
        <T muted size={15} style={{ textAlign: "center" }}>
          Recipes start at {n >= 8 ? "8" : n} {n === 1 ? "serving" : "servings"}
          . You can change it on every recipe.
        </T>
      </View>
      <View style={{ gap: 6 }}>
        <StepSlider
          steps={8}
          value={n - 1}
          onChange={(i) => onChange(i + 1)}
          label="People you cook for"
          valueText={householdLabel(n)}
        />
        <Row style={{ justifyContent: "space-between" }}>
          <T muted size={13}>
            1
          </T>
          <T muted size={13}>
            8+
          </T>
        </Row>
      </View>
    </View>
  );
}
