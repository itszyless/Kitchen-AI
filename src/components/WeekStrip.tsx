import { useFormat } from "@/i18n/format";
import { useEffect, useState } from "react";
import { View, Pressable, AppState } from "react-native";
import { Row, T } from "@/components/ui";
import { metricTints } from "@/components/metrics";
import { cookingWeek, dayKey } from "@/domain/activity";
import { activeDays } from "@/domain/rewards";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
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
  const { weekday } = useFormat();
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
            accessibilityLabel={`${weekday(day.key, "long", day.label)} ${Number(day.key.slice(8))}`}
            style={{
              maxWidth: 72,
              opacity: future ? 0.45 : 1,
              alignItems: "center",
              gap: 6,
              flex: 1,
              paddingVertical: 8,
              borderRadius: 16,
              backgroundColor: isSelected ? c.surface : "transparent",
            }}
          >
            <T
              size={12}
              original
              numberOfLines={1}
              style={{
                color: isSelected ? c.text : c.muted,
                fontWeight: isSelected ? "700" : "500",
              }}
            >
              {weekday(day.key, "short", day.label)}
            </T>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isSelected ? c.primary : "transparent",
                borderWidth: isSelected ? 0 : 1.5,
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
                backgroundColor: day.done ? metricTints.time : "transparent",
              }}
            />
          </Pressable>
        );
      })}
    </Row>
  );
}
