import { useState } from "react";
import { View } from "react-native";
import { Button, Field, Row, T } from "./ui";
import { useCook } from "@/state/store";

/** Manual override for the daily calorie and protein goal. */
export function GoalEditor() {
  const goals = useCook((s) => s.goals);
  const setGoals = useCook((s) => s.setGoals);
  const [goalKcal, setGoalKcal] = useState(String(goals.kcal));
  const [goalProtein, setGoalProtein] = useState(String(goals.protein));
  const goalK = Number(goalKcal);
  const goalP = Number(goalProtein);
  const valid =
    Number.isFinite(goalK) &&
    goalK >= 1200 &&
    goalK <= 6000 &&
    Number.isFinite(goalP) &&
    goalP >= 0 &&
    goalP <= 400;
  const changed = goalK !== goals.kcal || goalP !== goals.protein;
  return (
    <View style={{ gap: 12 }}>
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <T muted size={13}>
            Calories (kcal)
          </T>
          <Field
            accessibilityLabel="Daily calorie goal"
            placeholder="kcal"
            keyboardType="numeric"
            value={goalKcal}
            onChangeText={setGoalKcal}
          />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <T muted size={13}>
            Protein (g)
          </T>
          <Field
            accessibilityLabel="Daily protein goal in grams"
            placeholder="Protein (g)"
            keyboardType="numeric"
            value={goalProtein}
            onChangeText={setGoalProtein}
          />
        </View>
      </Row>
      {changed && !valid ? (
        <T muted size={13}>
          Enter 1,200 to 6,000 kcal and up to 400 g protein.
        </T>
      ) : null}
      {changed ? (
        <Button
          secondary
          label="Save goal"
          disabled={!valid}
          onPress={() =>
            setGoals({
              kcal: Math.round(goalK),
              protein: Math.round(goalP),
              carbs: undefined,
              fat: undefined,
            })
          }
        />
      ) : null}
    </View>
  );
}
