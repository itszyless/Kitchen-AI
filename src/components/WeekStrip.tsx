import { useEffect, useState } from "react";
import { View, Pressable, AppState } from "react-native";
import { Row, T } from "@/components/ui";
import { cookingWeek, dayKey } from "@/domain/activity";
import { activeDays } from "@/domain/rewards";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
const STREAK_TINT = "#FF6A2B";
export function useToday() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => sub.remove();
  }, []);
  return now;
}
export function WeekStrip({
  now,
  selected,
  onSelect,
}: {
  now: Date;
  selected: string;
  onSelect: (day: string) => void;
}) {
  const c = useTheme();
  const cooked = useCook((s) => s.cookedDays);
  const diary = useCook((s) => s.diary);
  const shieldDays = useCook((s) => s.shieldDays);
  const days = activeDays(cooked, diary, shieldDays);
  const today = dayKey(now);
  return (
    <Row style={{ justifyContent: "space-between", gap: 4 }}>
      {cookingWeek(days, now).map((day) => {
        const isToday = day.key === today;
        const isSelected = day.key === selected;
        const future = day.key > today;
        return (
          <Pressable
            key={day.key}
            disabled={future}
            onPress={() => onSelect(day.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected, disabled: future }}
            accessibilityLabel={`${day.label}${day.done ? ", done" : ""}`}
            style={{
              opacity: future ? 0.45 : 1,
              alignItems: "center",
              gap: 6,
              flex: 1,
              paddingVertical: 2,
              borderRadius: 16,
              backgroundColor: "transparent",
            }}
          >
            <T
              size={12}
              style={{
                color: isSelected ? c.text : c.muted,
                fontWeight: isSelected ? "700" : "500",
              }}
            >
              {day.label}
            </T>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isSelected
                  ? c.primary
                  : day.done
                    ? STREAK_TINT + "22"
                    : "transparent",
                borderWidth: isSelected || day.done ? 0 : 1.5,
                borderColor: isToday ? c.text : c.border,
                borderStyle: isToday ? "solid" : "dashed",
              }}
            >
              <T
                bold
                size={13}
                original
                style={{ color: isSelected ? c.onPrimary : c.text }}
              >
                {String(Number(day.key.slice(8)))}
              </T>
            </View>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: day.done ? STREAK_TINT : "transparent",
              }}
            />
          </Pressable>
        );
      })}
    </Row>
  );
}
